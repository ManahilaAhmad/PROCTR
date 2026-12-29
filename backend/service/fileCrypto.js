import crypto from 'node:crypto';

// File protection for PROCTR.
//
// 1. At rest: files in Supabase Storage are encrypted with AES-256-GCM using
//    FILE_ENCRYPTION_KEY. Layout: MAGIC | 12-byte IV | ciphertext | 16-byte tag.
//    Files without MAGIC are older plaintext uploads and are returned unchanged.
// 2. In transit to/from the desktop app (plain HTTP on the lab LAN):
//    - Submissions are encrypted by the desktop to the backend's pinned X25519 key,
//      so only this backend can read them.
//    - Exam files sent to the desktop are encrypted to a one-time key the desktop
//      generates, and signed with the backend's pinned Ed25519 key, so the desktop
//      rejects anything a man in the middle swapped or altered.
// The same formats are implemented in Desktop/transportCrypto.js and in the Python
// cheating detection service (app/storage/crypto.py).

export const MAGIC = Buffer.from('PROCTR-ENC1\n', 'utf8');
const IV_BYTES = 12;
const TAG_BYTES = 16;
const UPLOAD_INFO = 'proctr-transport-v1:upload';
const DOWNLOAD_INFO = 'proctr-transport-v1:download';

function cryptoError(message, status = 500) {
  return Object.assign(new Error(message), { status });
}

function base64Key(name) {
  const value = (process.env[name] || '').trim();
  if (!value) return null;
  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) throw cryptoError(`${name} must be 32 bytes, base64 encoded.`);
  return key;
}

let cachedFileKey;
function fileKey() {
  if (cachedFileKey === undefined) cachedFileKey = base64Key('FILE_ENCRYPTION_KEY');
  return cachedFileKey;
}

export function fileEncryptionEnabled() {
  return Boolean(fileKey());
}

export function isEncrypted(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= MAGIC.length + IV_BYTES + TAG_BYTES
    && buffer.subarray(0, MAGIC.length).equals(MAGIC);
}

export function encryptFile(plaintext) {
  const key = fileKey();
  if (!key) throw cryptoError('FILE_ENCRYPTION_KEY is not set in backend/.env, so files cannot be encrypted.', 503);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(MAGIC);
  const body = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([MAGIC, iv, body, cipher.getAuthTag()]);
}

/** Decrypts an encrypted file; returns older plaintext files unchanged. */
export function decryptFile(stored) {
  if (!isEncrypted(stored)) return stored;
  const key = fileKey();
  if (!key) throw cryptoError('This file is encrypted but FILE_ENCRYPTION_KEY is not set in backend/.env.', 503);
  const iv = stored.subarray(MAGIC.length, MAGIC.length + IV_BYTES);
  const tag = stored.subarray(stored.length - TAG_BYTES);
  const body = stored.subarray(MAGIC.length + IV_BYTES, stored.length - TAG_BYTES);
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(MAGIC);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]);
  } catch {
    throw cryptoError('A stored file failed its integrity check (wrong key or tampered file).', 502);
  }
}

// ── Signed, short-lived links for files served by this backend ─────────────

function linkSecret() {
  const key = fileKey();
  if (!key) throw cryptoError('FILE_ENCRYPTION_KEY is not set in backend/.env.', 503);
  return Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), 'proctr-file-links-v1', 32));
}

/** Token naming one stored file, valid for ttlSeconds. Using the link also needs a signed-in session. */
export function createFileLinkToken(storageUri, filename, ttlSeconds = 3600) {
  const payload = Buffer.from(JSON.stringify({ u: storageUri, n: filename || null, e: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  const signature = crypto.createHmac('sha256', linkSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function readFileLinkToken(token) {
  const [payload, signature] = String(token || '').split('.');
  if (!payload || !signature) throw cryptoError('Invalid file link.', 404);
  const expected = crypto.createHmac('sha256', linkSecret()).update(payload).digest();
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) throw cryptoError('Invalid file link.', 404);
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (!data.u || !Number.isInteger(data.e) || data.e < Date.now() / 1000) throw cryptoError('This file link has expired. Reload the page.', 410);
  return { storageUri: data.u, filename: data.n };
}

// ── Desktop transport encryption ───────────────────────────────────────────

function privateKeyFromEnv(name) {
  const value = (process.env[name] || '').trim();
  if (!value) return null;
  return crypto.createPrivateKey({ key: Buffer.from(value, 'base64'), format: 'der', type: 'pkcs8' });
}

let transportKeys;
function transport() {
  if (transportKeys === undefined) {
    const x25519 = privateKeyFromEnv('TRANSPORT_X25519_PRIVATE_KEY');
    const ed25519 = privateKeyFromEnv('TRANSPORT_ED25519_PRIVATE_KEY');
    transportKeys = x25519 && ed25519 ? { x25519, ed25519 } : null;
  }
  return transportKeys;
}

export function transportEncryptionEnabled() {
  return Boolean(transport());
}

function rawPublicKey(keyObject) {
  return Buffer.from(keyObject.export({ format: 'jwk' }).x, 'base64url');
}

function x25519PublicFromRaw(raw) {
  if (!Buffer.isBuffer(raw) || raw.length !== 32) throw cryptoError('Invalid encryption key from the desktop app.', 400);
  return crypto.createPublicKey({ key: { kty: 'OKP', crv: 'X25519', x: raw.toString('base64url') }, format: 'jwk' });
}

function deriveKey(sharedSecret, salt, info) {
  return Buffer.from(crypto.hkdfSync('sha256', sharedSecret, salt, info, 32));
}

/** Public halves to build into the desktop app (base64 raw keys). */
export function transportPublicKeys() {
  const keys = transport();
  if (!keys) return null;
  return {
    x25519: rawPublicKey(crypto.createPublicKey(keys.x25519)).toString('base64'),
    ed25519: rawPublicKey(crypto.createPublicKey(keys.ed25519)).toString('base64'),
  };
}

/** Decrypts { v, epk, iv, ct, tag } sent by the desktop app. Returns the plaintext Buffer. */
export function decryptFromDesktop(envelope) {
  const keys = transport();
  if (!keys) throw cryptoError('Encrypted uploads are not set up on this server (TRANSPORT_* keys missing).', 503);
  if (!envelope || envelope.v !== 1) throw cryptoError('Unsupported encrypted upload format.', 400);
  const epk = Buffer.from(String(envelope.epk || ''), 'base64');
  const iv = Buffer.from(String(envelope.iv || ''), 'base64');
  const tag = Buffer.from(String(envelope.tag || ''), 'base64');
  const ct = Buffer.from(String(envelope.ct || ''), 'base64');
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw cryptoError('Malformed encrypted upload.', 400);
  const shared = crypto.diffieHellman({ privateKey: keys.x25519, publicKey: x25519PublicFromRaw(epk) });
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(shared, epk, UPLOAD_INFO), iv);
    decipher.setAAD(Buffer.from(UPLOAD_INFO));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]);
  } catch {
    throw cryptoError('Encrypted upload could not be decrypted (it was altered or encrypted for another server).', 400);
  }
}

function downloadSignatureInput(clientPub, serverPub, iv, tag, ct) {
  return Buffer.concat([
    Buffer.from(DOWNLOAD_INFO), clientPub, serverPub, iv, tag,
    crypto.createHash('sha256').update(ct).digest(),
  ]);
}

/** Encrypts a file for the desktop key in clientPubBase64 and signs the result. */
export function encryptForDesktop(plaintext, clientPubBase64) {
  const keys = transport();
  if (!keys) throw cryptoError('Encrypted downloads are not set up on this server (TRANSPORT_* keys missing).', 503);
  const clientPub = Buffer.from(String(clientPubBase64 || ''), 'base64');
  const ephemeral = crypto.generateKeyPairSync('x25519');
  const serverPub = rawPublicKey(ephemeral.publicKey);
  const shared = crypto.diffieHellman({ privateKey: ephemeral.privateKey, publicKey: x25519PublicFromRaw(clientPub) });
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(shared, Buffer.concat([clientPub, serverPub]), DOWNLOAD_INFO), iv);
  cipher.setAAD(Buffer.from(DOWNLOAD_INFO));
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const sig = crypto.sign(null, downloadSignatureInput(clientPub, serverPub, iv, tag, ct), keys.ed25519);
  return { v: 1, spk: serverPub.toString('base64'), iv: iv.toString('base64'), tag: tag.toString('base64'), ct: ct.toString('base64'), sig: sig.toString('base64') };
}
