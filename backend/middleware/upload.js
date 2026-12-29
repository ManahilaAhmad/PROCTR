import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { isSupabaseStorageConfigured, getStorageBuckets, uploadNewFile, signedStorageUrl, parseStorageUri, isEncryptedBucket } from '../service/supabaseStorage.js';
import { createFileLinkToken } from '../service/fileCrypto.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── CLOUDINARY CONFIG ────────────────────────────────────────────
let cloudinary = null;
let CloudinaryStorage = null;
let useCloudinary = false;

const hasCloudinaryEnv = !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

if (hasCloudinaryEnv) {
  try {
    const cloudinaryModule = await import('cloudinary');
    cloudinary = cloudinaryModule.v2 || cloudinaryModule.default?.v2;
    const storageModule = await import('multer-storage-cloudinary');
    CloudinaryStorage = storageModule.CloudinaryStorage || storageModule.default?.CloudinaryStorage;

    if (cloudinary && CloudinaryStorage) {
      cloudinary.config({
        cloud_name: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
        api_key: (process.env.CLOUDINARY_API_KEY || '').trim(),
        api_secret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
      });
      useCloudinary = true;
      console.log('[Upload] ✅ Cloudinary storage active');
    }
  } catch (err) {
    console.warn('[Upload] ⚠️ Cloudinary module not loaded — falling back to local disk storage.');
  }
} else if (!isSupabaseStorageConfigured) {
  console.warn('[Upload] ⚠️ Cloudinary env vars missing — falling back to local disk storage.');
}

// ─── LOCAL FALLBACK DIR ───────────────────────────────────────────
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// ─── STORAGE ENGINES ─────────────────────────────────────────────
let examPaperStorage;
let imageStorage;
let examAssetStorage;

if (isSupabaseStorageConfigured) {
  // Buffer uploads so the controller can place each file in its private bucket.
  examPaperStorage = multer.memoryStorage();
  imageStorage = multer.memoryStorage();
  examAssetStorage = multer.memoryStorage();
  console.log('[Upload] Supabase Storage active for new uploads');
} else if (useCloudinary && CloudinaryStorage && cloudinary) {
  examPaperStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
      const ext = path.extname(file.originalname).slice(1).toLowerCase() || 'pdf';
      return {
        folder: 'proctr/exam_papers',
        resource_type: 'raw',
        public_id: `exam_${Date.now()}.${ext}`,
      };
    },
  });

  imageStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
      folder: 'proctr/profile_pictures',
      resource_type: 'image',
      transformation: [{ width: 400, height: 400, crop: 'fill' }],
      public_id: `avatar_${Date.now()}`,
    }),
  });

  examAssetStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
      const ext = path.extname(file.originalname).slice(1).toLowerCase() || 'bin';
      const type = String(req.body?.file_type || 'attachment').replace(/[^a-z_]/gi, '');
      return {
        folder: `proctr/exam_assets/${type}`,
        resource_type: 'raw',
        public_id: `exam_${req.body?.exam_id || 'draft'}_${Date.now()}.${ext}`,
      };
    },
  });
} else {
  // Local disk storage fallback
  examPaperStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `paper_${Date.now()}_${Math.round(Math.random() * 1e4)}${ext}`);
    },
  });

  imageStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `avatar_${Date.now()}_${Math.round(Math.random() * 1e4)}${ext}`);
    },
  });
  examAssetStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `asset_${Date.now()}_${safeName}`);
    },
  });
}

// ─── FILE FILTERS ─────────────────────────────────────────────────
const pdfFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ];
  if (allowedTypes.includes(file.mimetype) || ['.pdf', '.docx', '.doc'].includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF and Word (.docx, .doc) files are allowed for exam papers.'), false);
  }
};

const imageFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.includes(file.mimetype) || ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, WEBP, or GIF image files are allowed.'), false);
  }
};

const examAssetFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const fileType = req.body?.file_type;
  const documentExtensions = ['.pdf', '.doc', '.docx'];
  const starterExtensions = [
    '.zip', '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.h',
    '.cs', '.php', '.rb', '.go', '.rs', '.html', '.css', '.json', '.xml',
    '.sql', '.txt', '.md', '.ipynb', '.xlsx', '.csv'
  ];
  const allowed = fileType === 'starter_file'
    ? starterExtensions.includes(ext)
    : documentExtensions.includes(ext);

  if (allowed) return cb(null, true);
  return cb(new Error(
    fileType === 'starter_file'
      ? 'Starter code must be a ZIP archive or a supported source-code file.'
      : 'Question papers and rubrics must be PDF or Word files.'
  ), false);
};

// ─── MULTER MIDDLEWARE EXPORTS ────────────────────────────────────
export const uploadExamPaper = multer({
  storage: examPaperStorage,
  fileFilter: pdfFilter,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
});

export const uploadProfilePicture = multer({
  storage: imageStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

export const uploadExamAsset = multer({
  storage: examAssetStorage,
  fileFilter: examAssetFilter,
  limits: { fileSize: 25 * 1024 * 1024 },
});

// Aliases for backwards compatibility across existing routes
export const upload = uploadExamPaper;
export const uploadImage = uploadProfilePicture;

// ─── HELPER TO GET ACCESSIBLE URL ─────────────────────────────────
export async function storeUploadedFile(req, file, kind, metadata = {}) {
  if (isSupabaseStorageConfigured && file?.buffer) {
    const buckets = getStorageBuckets();
    const examId = String(metadata.examId || req.body?.exam_id || 'unassigned').replace(/[^A-Za-z0-9_-]/g, '_');
    const prefix = kind === 'profile'
      ? `users/${String(metadata.userId || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_')}`
      : kind === 'submission'
        ? 'submissions'
        : `exams/${examId}/${kind}`;
    const bucket = kind === 'profile' ? buckets.profiles : kind === 'submission' ? buckets.submissions : buckets.exam;
    return uploadNewFile(file, { bucket, prefix });
  }
  return getFileUrl(req, file);
}

export async function getFileUrl(req, fileOrPath) {
  if (!fileOrPath) return null;

  if (typeof fileOrPath === 'string') {
    const location = parseStorageUri(fileOrPath);
    if (location && isEncryptedBucket(location.bucket)) {
      // Encrypted files are decrypted by this backend (routes/fileRoutes.js), never served by Supabase directly.
      const host = req ? `${req.protocol}://${req.get('host')}` : 'http://localhost:5000';
      const filename = `file${path.posix.extname(location.objectPath)}`;
      return `${host}/api/files/${createFileLinkToken(fileOrPath, filename)}`;
    }
    if (location) return signedStorageUrl(fileOrPath);
    if (fileOrPath.startsWith('http://') || fileOrPath.startsWith('https://')) {
      return fileOrPath;
    }
    const host = req ? `${req.protocol}://${req.get('host')}` : 'http://localhost:5000';
    const cleanPath = fileOrPath.startsWith('/') ? fileOrPath : `/${fileOrPath}`;
    return `${host}${cleanPath}`;
  }

  if (fileOrPath.path && (fileOrPath.path.startsWith('http://') || fileOrPath.path.startsWith('https://'))) {
    return fileOrPath.path;
  }
  if (fileOrPath.secure_url) return fileOrPath.secure_url;
  if (fileOrPath.url) return fileOrPath.url;
  if (fileOrPath.buffer && isSupabaseStorageConfigured) return storeUploadedFile(req, fileOrPath, 'exam-asset');

  const host = req ? `${req.protocol}://${req.get('host')}` : 'http://localhost:5000';
  const filename = fileOrPath.filename || path.basename(fileOrPath.path);
  return `${host}/uploads/${filename}`;
};
