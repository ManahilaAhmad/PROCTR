$ErrorActionPreference = 'Stop'

$source = Join-Path $PSScriptRoot 'resources\vscode-code-oss'
$destination = Join-Path ${env:ProgramFiles} 'PROCTR\vscode-code-oss'

if (-not (Test-Path (Join-Path $source 'Code - OSS.exe'))) {
  throw "Custom Code-OSS build was not found at $source"
}

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Run this script from an Administrator PowerShell window.'
}

New-Item -ItemType Directory -Path $destination -Force | Out-Null
Copy-Item -Path (Join-Path $source '*') -Destination $destination -Recurse -Force

# Electron requires this ACE directly on the install folder. Inheriting it
# from Program Files is not sufficient on some managed Windows machines.
& icacls.exe $destination /grant 'ALL APPLICATION PACKAGES:(RX)' | Out-Null

Write-Host "PROCTR custom editor installed at $destination"
