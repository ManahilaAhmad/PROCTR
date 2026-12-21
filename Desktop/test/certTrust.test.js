const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// Uses the real certificates from `npm run make-cert` (backend); skipped if they don't exist yet.
const certDir = path.join(__dirname, '..', '..', 'certs');
const serverCert = path.join(certDir, 'server.crt');
const caCert = path.join(certDir, 'proctr-ca.crt');
const ready = fs.existsSync(serverCert) && fs.existsSync(caCert);

function freshTrust(caFile) {
  process.env.PROCTR_CA_CERT = caFile;
  delete require.cache[require.resolve('../certTrust')];
  return require('../certTrust');
}

test('backend certificate issued by the PROCTR CA is trusted for its own addresses', { skip: !ready }, () => {
  const trust = freshTrust(caCert);
  const pem = fs.readFileSync(serverCert, 'utf8');
  assert.equal(trust.isIssuedByProctrCa(pem, '127.0.0.1'), true);
  assert.equal(trust.isIssuedByProctrCa(pem, 'localhost'), true);
});

test('the same certificate is refused for a different host (man in the middle)', { skip: !ready }, () => {
  const trust = freshTrust(caCert);
  const pem = fs.readFileSync(serverCert, 'utf8');
  assert.equal(trust.isIssuedByProctrCa(pem, 'evil.example.com'), false);
  assert.equal(trust.isIssuedByProctrCa(pem, '10.99.99.99'), false);
});

test('certificates not issued by the PROCTR CA are refused', { skip: !ready }, () => {
  const trust = freshTrust(caCert);
  // The CA certificate itself names no host, so it cannot pose as the backend.
  assert.equal(trust.isIssuedByProctrCa(fs.readFileSync(caCert, 'utf8'), '127.0.0.1'), false);
  assert.equal(trust.isIssuedByProctrCa('not a certificate', '127.0.0.1'), false);
});

test('nothing is trusted when the CA file is missing', { skip: !ready }, () => {
  const trust = freshTrust(path.join(certDir, 'does-not-exist.crt'));
  assert.equal(trust.isIssuedByProctrCa(fs.readFileSync(serverCert, 'utf8'), '127.0.0.1'), false);
  assert.equal(trust.installNodeTrust(), false);
});
