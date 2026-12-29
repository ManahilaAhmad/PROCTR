// Creates the HTTPS certificates for PROCTR on a lab network.
//
//   npm run make-cert                      # this PC's name and all its current IP addresses
//   npm run make-cert -- 192.168.1.20 lab-server.local   # add more addresses/names
//
// - A PROCTR certificate authority (CA) is created ONCE (PROCTR/certs/proctr-ca.*).
//   The desktop app and teacher browsers trust this CA, so re-running this script after
//   the backend PC's IP changes needs no re-trusting anywhere.
// - A server certificate for this PC is (re)issued each run (PROCTR/certs/server.*).
// - The CA certificate is copied to Desktop/config/proctr-ca.crt for the desktop app.
// Private keys stay in PROCTR/certs (git-ignored). Never share proctr-ca.key.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { X509Certificate } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const certDir = path.join(root, 'certs');
const desktopCa = path.join(root, 'Desktop', 'config', 'proctr-ca.crt');

function findOpenSsl() {
  const candidates = ['openssl', 'C:\\Program Files\\Git\\usr\\bin\\openssl.exe', 'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe', 'C:\\Program Files (x86)\\Git\\usr\\bin\\openssl.exe'];
  for (const candidate of candidates) {
    try { execFileSync(candidate, ['version'], { stdio: 'ignore' }); return candidate; } catch { /* try next */ }
  }
  throw new Error('OpenSSL was not found. Install Git for Windows (it includes OpenSSL) and run this again.');
}

const openssl = findOpenSsl();
// Run inside certs/ with relative paths and config files, so no argument starts with "/"
// (Git's OpenSSL would otherwise rewrite it as a Windows path).
const run = args => execFileSync(openssl, args, { cwd: certDir, stdio: ['ignore', 'pipe', 'pipe'] });
mkdirSync(certDir, { recursive: true });

// 1. Certificate authority (only when missing).
if (!existsSync(path.join(certDir, 'proctr-ca.key')) || !existsSync(path.join(certDir, 'proctr-ca.crt'))) {
  writeFileSync(path.join(certDir, 'ca.cnf'), [
    '[req]', 'prompt = no', 'distinguished_name = dn', 'x509_extensions = ext',
    '[dn]', `CN = PROCTR Local CA (${os.hostname()})`, 'O = PROCTR',
    '[ext]', 'basicConstraints = critical, CA:TRUE, pathlen:0', 'keyUsage = critical, keyCertSign, cRLSign', 'subjectKeyIdentifier = hash',
  ].join('\n'));
  run(['req', '-x509', '-newkey', 'rsa:3072', '-sha256', '-days', '3650', '-nodes', '-keyout', 'proctr-ca.key', '-out', 'proctr-ca.crt', '-config', 'ca.cnf']);
  rmSync(path.join(certDir, 'ca.cnf'));
  console.log('Created the PROCTR certificate authority (certs/proctr-ca.crt).');
}

// 2. Server certificate for this PC.
const names = new Set(['localhost', os.hostname()]);
const ips = new Set(['127.0.0.1', '::1']);
for (const addresses of Object.values(os.networkInterfaces())) {
  for (const address of addresses || []) if (!address.internal && address.family === 'IPv4') ips.add(address.address);
}
for (const extra of process.argv.slice(2)) {
  if (/^[0-9.]+$/.test(extra) || extra.includes(':')) ips.add(extra);
  else if (/^[A-Za-z0-9.-]+$/.test(extra)) names.add(extra);
  else throw new Error(`Not an IP address or host name: ${extra}`);
}
const altNames = [...[...names].map((n, i) => `DNS.${i + 1} = ${n}`), ...[...ips].map((ip, i) => `IP.${i + 1} = ${ip}`)];
writeFileSync(path.join(certDir, 'server.cnf'), [
  '[req]', 'prompt = no', 'distinguished_name = dn', 'req_extensions = ext',
  '[dn]', `CN = ${os.hostname()}`, 'O = PROCTR',
  '[ext]', 'basicConstraints = critical, CA:FALSE', 'keyUsage = critical, digitalSignature, keyEncipherment',
  'extendedKeyUsage = serverAuth', 'subjectAltName = @alt', '[alt]', ...altNames,
].join('\n'));
run(['req', '-new', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-keyout', 'server.key', '-out', 'server.csr', '-config', 'server.cnf']);
// 825 days is the longest validity browsers accept for server certificates.
run(['x509', '-req', '-in', 'server.csr', '-CA', 'proctr-ca.crt', '-CAkey', 'proctr-ca.key', '-CAcreateserial', '-sha256', '-days', '825',
  '-out', 'server.crt', '-extfile', 'server.cnf', '-extensions', 'ext']);
for (const temp of ['server.csr', 'server.cnf', 'proctr-ca.srl']) rmSync(path.join(certDir, temp), { force: true });

copyFileSync(path.join(certDir, 'proctr-ca.crt'), desktopCa);
const ca = new X509Certificate(execFileSync(openssl, ['x509', '-in', 'proctr-ca.crt'], { cwd: certDir }));
console.log(`Issued certs/server.crt for: ${[...names, ...ips].join(', ')}`);
console.log('Copied the CA certificate to Desktop/config/proctr-ca.crt.');
console.log(`CA fingerprint (SHA-256): ${ca.fingerprint256}`);
console.log('Teacher PCs: copy certs/proctr-ca.crt to the PC and run backend/scripts/trust-proctr-certificate.ps1 once.');
