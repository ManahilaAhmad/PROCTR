// Trust for the PROCTR backend's HTTPS certificate.
// The backend uses a certificate issued by the lab's own PROCTR certificate authority
// (backend: `npm run make-cert`, which copies the CA to config/proctr-ca.crt).
// The desktop app trusts that CA in addition to the normal public CAs, so nothing has to
// be installed on student PCs, and a man in the middle without the CA's key is rejected.
const fs = require('fs');
const path = require('path');
const https = require('https');
const tls = require('tls');
const { X509Certificate } = require('crypto');

function caPath() {
  return process.env.PROCTR_CA_CERT || path.join(__dirname, 'config', 'proctr-ca.crt');
}

let cached;
function loadProctrCa() {
  if (cached !== undefined) return cached;
  try {
    const pem = fs.readFileSync(caPath(), 'utf8');
    cached = { pem, cert: new X509Certificate(pem) };
  } catch {
    cached = null;
  }
  return cached;
}

/** True when certPem was issued by the PROCTR CA, is in date, and names this host. */
function isIssuedByProctrCa(certPem, hostname) {
  const ca = loadProctrCa();
  if (!ca || !certPem) return false;
  try {
    const leaf = new X509Certificate(certPem);
    const now = Date.now();
    if (!leaf.checkIssued(ca.cert) || !leaf.verify(ca.cert.publicKey)) return false;
    if (now < Date.parse(leaf.validFrom) || now > Date.parse(leaf.validTo)) return false;
    const host = String(hostname || '').replace(/^\[|\]$/g, '');
    return Boolean(/^[0-9.]+$/.test(host) || host.includes(':') ? leaf.checkIP(host) : leaf.checkHost(host));
  } catch {
    return false;
  }
}

/** Node requests from the main process (submissions, exam files): public CAs + PROCTR CA. */
function installNodeTrust() {
  const ca = loadProctrCa();
  if (!ca) return false;
  https.globalAgent.options.ca = [...tls.rootCertificates, ca.pem];
  return true;
}

/** Chromium requests from the renderer (API calls, live monitoring socket). */
function installChromiumTrust(session) {
  session.setCertificateVerifyProc((request, callback) => {
    // 0 = trust, -3 = use Chromium's normal verification (public CAs) for everything else.
    callback(isIssuedByProctrCa(request.certificate?.data, request.hostname) ? 0 : -3);
  });
}

module.exports = { loadProctrCa, isIssuedByProctrCa, installNodeTrust, installChromiumTrust };
