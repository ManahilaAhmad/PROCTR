import { decryptFromDesktop, transportEncryptionEnabled } from '../service/fileCrypto.js';

/**
 * The desktop app sends submissions as { encrypted: { v, epk, iv, ct, tag } }, encrypted to
 * this backend's pinned key, so they cannot be read on the lab network. This replaces
 * req.body with the decrypted submission before any other check reads it.
 */
export function decryptDesktopBody(req, res, next) {
  try {
    if (req.body?.encrypted) {
      const plaintext = decryptFromDesktop(req.body.encrypted);
      let body;
      try { body = JSON.parse(plaintext.toString('utf8')); } catch { throw Object.assign(new Error('Encrypted submission is not valid JSON.'), { status: 400 }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Encrypted submission is malformed.'), { status: 400 });
      req.body = body;
      req.transportEncrypted = true;
      return next();
    }
    const required = transportEncryptionEnabled() && process.env.TRANSPORT_REQUIRE_ENCRYPTED_SUBMISSIONS !== 'false';
    if (required) {
      return res.status(400).json({ status: 'error', message: 'Submissions must be encrypted. Update the PROCTR desktop app and submit again.' });
    }
    return next();
  } catch (error) { return next(error); }
}
