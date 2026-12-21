param(
  # The PROCTR CA certificate made by "npm run make-cert" (PROCTR/certs/proctr-ca.crt).
  [string]$CertificatePath = (Join-Path $PSScriptRoot '..\..\certs\proctr-ca.crt')
)

# Run once on each teacher/admin PC that opens the PROCTR website, so the browser
# trusts the PROCTR backend's HTTPS certificate:
#   powershell -ExecutionPolicy Bypass -File trust-proctr-certificate.ps1 -CertificatePath D:\proctr-ca.crt
# Installs for the current Windows user only (no admin rights needed). Chrome and Edge
# use this store. Check the fingerprint against the one "npm run make-cert" printed.

$resolved = Resolve-Path -LiteralPath $CertificatePath -ErrorAction Stop
$certificate = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2 $resolved.Path
$sha256 = [System.BitConverter]::ToString(
  [System.Security.Cryptography.SHA256]::Create().ComputeHash($certificate.RawData)
).Replace('-', ':')

Write-Host "Certificate: $($certificate.Subject)"
Write-Host "SHA-256 fingerprint: $sha256"
if ($certificate.Subject -notmatch 'PROCTR Local CA') {
  throw 'This is not a PROCTR certificate authority file.'
}

Import-Certificate -FilePath $resolved.Path -CertStoreLocation Cert:\CurrentUser\Root | Out-Null
Write-Host 'Installed. Restart the browser, then open the PROCTR website with https://.'
