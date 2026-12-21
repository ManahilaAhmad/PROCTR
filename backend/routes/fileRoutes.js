import express from 'express';
import path from 'node:path';
import { requireSession } from '../middleware/sessionAuth.js';
import { readStorageObject, parseStorageUri, isEncryptedBucket } from '../service/supabaseStorage.js';
import { readFileLinkToken, encryptForDesktop } from '../service/fileCrypto.js';
import { auditSecurityEvent } from '../middleware/security.js';

// Serves encrypted Supabase files through short-lived signed links (see getFileUrl in
// middleware/upload.js). A link only works with a signed-in session. The desktop app asks
// for the file encrypted to its one-time key (X-PROCTR-Transport-Key) and checks the
// backend's signature; browsers receive the decrypted file.

const router = express.Router();

const CONTENT_TYPES = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.zip': 'application/zip',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.json': 'application/json',
};

router.get('/:token', requireSession, async (req, res, next) => {
  try {
    const { storageUri, filename } = readFileLinkToken(req.params.token);
    const location = parseStorageUri(storageUri);
    if (!location || !isEncryptedBucket(location.bucket)) return res.status(404).json({ status: 'error', message: 'File not found.' });

    const buffer = await readStorageObject(storageUri);
    // Log the download without the link token itself.
    const auditReq = Object.create(req, { originalUrl: { value: '/api/files/[link]' } });
    auditSecurityEvent(auditReq, { eventType: 'FILE_DOWNLOAD', outcome: 'SUCCESS', objectType: 'storage_object', objectId: location.objectPath.slice(0, 200) }).catch(() => {});
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });

    const desktopKey = req.get('x-proctr-transport-key');
    if (desktopKey) return res.json({ status: 'success', filename, encrypted: encryptForDesktop(buffer, desktopKey) });

    const extension = path.posix.extname(location.objectPath).toLowerCase();
    res.set({
      'Content-Type': CONTENT_TYPES[extension] || 'application/octet-stream',
      'Content-Disposition': `${extension === '.pdf' || CONTENT_TYPES[extension]?.startsWith('image/') ? 'inline' : 'attachment'}; filename="${String(filename || `file${extension}`).replace(/[^A-Za-z0-9._-]/g, '_')}"`,
      // Never let a stored file run scripts on the API origin. (Chrome's PDF viewer does not work in a sandbox.)
      'Content-Security-Policy': `${extension === '.pdf' ? '' : 'sandbox; '}default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'`,
    });
    res.send(buffer);
  } catch (error) { next(error); }
});

export default router;
