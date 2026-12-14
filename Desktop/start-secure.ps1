# Starts the Electron client elevated so Windows USB storage controls can be
# applied during an active exam. Use normal `npm start` for ordinary UI tests.
$desktopDir = $PSScriptRoot
$command = "Set-Location -LiteralPath '$desktopDir'; npm start"
Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList "-NoExit", "-Command", $command
