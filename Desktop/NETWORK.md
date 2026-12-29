# Run PROCTR Desktop locally or on a lab LAN

## Single laptop / presentation mode

Start the backend and Desktop normally. No network configuration is needed:

```powershell
# backend
npm start

# Desktop
npm start
```

Desktop defaults to `https://127.0.0.1:5000/api` (run `npm run make-cert` in the backend once), so this remains the quickest
way to present or test the project on one laptop.

## HTTPS (always on)

The backend, website and desktop app talk over HTTPS, so logins, session tokens,
exam papers and submissions are encrypted on the network. Set it up once on the
backend PC:

```powershell
# in PROCTR/backend
npm run make-cert
```

This creates a PROCTR certificate authority (once) and a certificate for this
PC's name and current IP addresses, and copies the CA to
`Desktop/config/proctr-ca.crt`. If the backend PC's IP address changes, run it
again (add extra addresses if needed: `npm run make-cert -- 192.168.1.20`).
Nothing has to be re-trusted, because the CA stays the same.

- **Student/desktop PCs:** copy `Desktop/config/proctr-ca.crt` along with the
  Desktop app. The app trusts only this CA for the backend; nothing is installed
  on the PC.
- **Teacher/admin PCs (website):** copy `certs/proctr-ca.crt` to the PC and run
  once: `powershell -ExecutionPolicy Bypass -File backend\scripts\trust-proctr-certificate.ps1 -CertificatePath <path>\proctr-ca.crt`.
  Check that the fingerprint matches the one `make-cert` printed.
- Never copy `certs/proctr-ca.key` or `certs/server.key` anywhere.

## Lab LAN mode

1. On the dedicated backend PC, run `npm run make-cert` (see above), then start
   `PROCTR/backend` with `npm start`.
2. Find its private LAN IPv4 address using `ipconfig`, for example
   `192.168.1.20`.
3. Allow inbound TCP port `5000` in Windows Firewall on that backend PC for
   the private network profile.
4. On every student/teacher Desktop client PC, open PowerShell in
   `PROCTR/Desktop` and run:

```powershell
.\start-network.ps1 -BackendHost 192.168.1.20
```

The launcher gives the Electron main process, renderer, Socket.IO connection,
question-paper fetches, and submission queue the same backend address. Do not
use `localhost` on client PCs because it would point to that individual client
machine rather than the backend PC.

Keep all devices on the same trusted lab network and configure the lab's CIDR
range in the Admin module before conducting an exam.

## USB blocking on Windows

USB insertion detection and reporting work during an exam for a normal Desktop
run. Blocking/unmounting a USB storage device changes protected Windows state,
so run the student Desktop elevated for a real lab exam:

```powershell
.\start-secure.ps1
```

Accept the Windows UAC prompt. This starts an elevated Electron process; its
Python sensor child inherits the permission needed to apply and later restore
the USB storage policy. Normal `npm start` is still suitable for UI and
workflow testing, but cannot guarantee OS-level USB blocking.
