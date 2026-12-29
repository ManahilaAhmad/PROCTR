// Encryption between the desktop app and the PROCTR backend over the lab network.
// Mirrors backend/service/fileCrypto.js. The backend's public keys are pinned in
// config/appConfig.js, so a man in the middle can neither read a submission nor
// slip in a fake or altered exam file.
const crypto = require('crypto');
const { TRANSPORT_PUBLIC_KEYS } = require('./config/appConfig');

const IV_BYTES = 12;
const UPLOAD_INFO = 'proctr-transport-v1:upload';
const DOWNLOAD_INFO = 'proctr-transport-v1:download';

function okpPublicKey(crv, rawBase64) {
  const raw = Buffer.from(String(rawBase64 || ''), 'base64');
  if (raw.length !== 32) throw new Error(`The backend ${crv} key in config/appConfig.js is missing or invalid.`);
  return crypto.createPublicKey({ key: { kty: 'OKP', crv, x: raw.toString('base64url') }, format: 'jwk' });
}

const rawPublicKey = keyObject => Buffer.from(keyObject.export({ format: 'jwk' }).x, 'base64url');
const deriveKey = (shared, salt, info) => Buffer.from(crypto.hkdfSync('sha256', shared, salt, info, 32));

/** Wraps a JSON request body so only the backend can read it: { encrypted: { v, epk, iv, ct, tag } }. */
function encryptBodyForBackend(body) {
  const serverKey = okpPublicKey('X25519', TRANSPORT_PUBLIC_KEYS.x25519);
  const ephemeral = crypto.generateKeyPairSync('x25519');
  const epk = rawPublicKey(ephemeral.publicKey);
  const shared = crypto.diffieHellman({ privateKey: ephemeral.privateKey, publicKey: serverKey });
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(shared, epk, UPLOAD_INFO), iv);
  cipher.setAAD(Buffer.from(UPLOAD_INFO));
  const ct = Buffer.concat([cipher.update(Buffer.from(JSON.stringify(body), 'utf8')), cipher.final()]);
  return {
    encrypted: { v: 1, epk: epk.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64'), tag: cipher.getAuthTag().toString('base64') },
  };
}

/** One-time key pair for a download. Send `publicKey` in X-PROCTR-Transport-Key, then call `open`. */
function createDownloadKey() {
  const pair = crypto.generateKeyPairSync('x25519');
  const clientPub = rawPublicKey(pair.publicKey);
  return {
    publicKey: clientPub.toString('base64'),
    /** Verifies the backend's signature, then decrypts. Throws if anything was altered. */
    open(envelope) {
      if (!envelope || envelope.v !== 1) throw new Error('The backend sent an unsupported encrypted file.');
      const [serverPub, iv, tag, ct, sig] = ['spk', 'iv', 'tag', 'ct', 'sig'].map(field => Buffer.from(String(envelope[field] || ''), 'base64'));
      const signed = Buffer.concat([Buffer.from(DOWNLOAD_INFO), clientPub, serverPub, iv, tag, crypto.createHash('sha256').update(ct).digest()]);
      if (!crypto.verify(null, signed, okpPublicKey('Ed25519', TRANSPORT_PUBLIC_KEYS.ed25519), sig)) {
        throw new Error('The exam file failed its security check (it did not come from the PROCTR server). Tell the invigilator.');
      }
      const shared = crypto.diffieHellman({ privateKey: pair.privateKey, publicKey: okpPublicKey('X25519', serverPub.toString('base64')) });
      const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(shared, Buffer.concat([clientPub, serverPub]), DOWNLOAD_INFO), iv);
      decipher.setAAD(Buffer.from(DOWNLOAD_INFO));
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(ct), decipher.final()]);
    },
  };
}

module.exports = { encryptBodyForBackend, createDownloadKey };
