# PROCTR exam terminal guard.
#
# Dot-sourced by the only terminal profile of the PROCTR exam editor:
#   powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -NoExit -Command ". '<this file>'"
#
# Every command line is checked BEFORE it runs. Commands that reach outside the
# exam folder, or start another shell this guard cannot see into, are replaced
# with an empty line and reported to the PROCTR desktop app. The PROCTR monitor
# extension re-checks executed commands as a second layer.

if (-not $env:PROCTR_ALLOWED_WORKSPACE) {
  Write-Host 'PROCTR: exam folder is not set. This terminal is disabled.' -ForegroundColor Red
  exit 1
}

$Global:__ProctrRoot = [IO.Path]::GetFullPath($env:PROCTR_ALLOWED_WORKSPACE).TrimEnd('\')
$Global:__ProctrEvents = $env:PROCTR_EVENTS_FILE
Set-Location -LiteralPath $Global:__ProctrRoot

# Programs that open a shell or window the guard cannot inspect, or that run
# text built at runtime. Matched only where a command starts.
$Global:__ProctrBlockedCommands = @(
  'cmd', 'command', 'powershell', 'powershell_ise', 'pwsh', 'bash', 'sh', 'wsl', 'wt',
  'start', 'start-process', 'saps', 'explorer', 'invoke-item', 'ii', 'invoke-expression', 'iex',
  'invoke-command', 'icm', 'start-job', 'enter-pssession', 'new-pssession', 'new-psdrive', 'mount',
  'subst', 'mklink', 'runas', 'notepad', 'wordpad', 'mspaint', 'code', 'code-oss', 'rundll32',
  'regedit', 'reg', 'set-executionpolicy'
)

# Text that is never allowed anywhere in a command line.
$Global:__ProctrBlockedPatterns = @(
  @{ Pattern = '(?i)\$env:'; Reason = 'environment variables, which point outside the exam folder' },
  @{ Pattern = '%[A-Za-z_][A-Za-z0-9_]*%'; Reason = 'environment variables, which point outside the exam folder' },
  @{ Pattern = '(?i)\$(home|pshome|profile)\b'; Reason = 'a path outside the exam folder' },
  @{ Pattern = '(?i)\s-(e|ec|en|enc|encodedcommand)\s'; Reason = 'an encoded command' },
  @{ Pattern = '(?i)\[(system\.)?(io|environment|diagnostics)\.'; Reason = '.NET file or process access' },
  @{ Pattern = '(?i)(__proctr|__vscode|psreadline)'; Reason = 'commands that change the exam terminal' },
  @{ Pattern = '(?i)(^|[^\w$])(env|function|variable|alias|hklm|hkcu|hkcr|hku|cert|wsman):'; Reason = 'a system drive' },
  @{ Pattern = '(^|[\s''"(=,])~([\\/\s''")]|$)'; Reason = 'the home folder' },
  @{ Pattern = '(^|[\s''"(=,])\\\\'; Reason = 'a network path' }
)

function Global:__Proctr-Inside([string]$candidate) {
  try {
    $base = (Get-Location).ProviderPath
    $full = [IO.Path]::GetFullPath([IO.Path]::Combine($base, $candidate)).TrimEnd('\')
  } catch { return $false }
  return ($full -ieq $Global:__ProctrRoot) -or $full.StartsWith($Global:__ProctrRoot + '\', [StringComparison]::OrdinalIgnoreCase)
}

function Global:__Proctr-Report([string]$reason, [string]$commandLine) {
  if (-not $Global:__ProctrEvents) { return }
  try {
    if ($commandLine.Length -gt 300) { $commandLine = $commandLine.Substring(0, 300) }
    $entry = [ordered]@{
      timestamp = [DateTime]::UtcNow.ToString('o')
      eventType = 'terminal_command_blocked'
      violation = $true
      source = 'terminal'
      reason = $reason
      command = $commandLine
    }
    Add-Content -LiteralPath $Global:__ProctrEvents -Value ($entry | ConvertTo-Json -Compress) -Encoding UTF8
  } catch {}
}

function Global:__Proctr-Check([string]$line) {
  $text = "$line".Trim()
  if (-not $text) { return $null }

  foreach ($rule in $Global:__ProctrBlockedPatterns) {
    if ($text -match $rule.Pattern) { return "uses $($rule.Reason)" }
  }

  # First word of every command in the line (split on ; | & newlines and brackets).
  $quoteChars = [char[]]@([char]39, [char]34, [char]96)
  foreach ($segment in [regex]::Split($text, '[;|&\r\n(){}]')) {
    $first = (($segment.Trim()) -split '\s+')[0]
    if (-not $first) { continue }
    $first = $first.Trim($quoteChars)
    if (-not $first) { continue }
    try { $name = [IO.Path]::GetFileNameWithoutExtension($first).ToLowerInvariant() } catch { $name = $first.ToLowerInvariant() }
    if ($Global:__ProctrBlockedCommands -contains $name) { return "starts '$name', which is not allowed in the exam terminal" }
  }

  # Drive paths such as C:\Users or D:notes.
  foreach ($match in [regex]::Matches($text, '(?i)(?<![\w])[a-z]:(?:[\\/][^\s''"`;|&<>()]*)?')) {
    $path = $match.Value
    if ($path.Length -eq 2) { return "switches to drive $path" }
    if (-not (__Proctr-Inside $path)) { return "uses $path, which is outside the exam folder" }
  }

  # Relative paths that climb out (..) or start at the drive root (\ or /).
  foreach ($token in [regex]::Split($text, '[\s''"`;|&<>(),=]+')) {
    if (-not $token) { continue }
    $climbs = $token -match '(^|[\\/])\.\.([\\/]|$)'
    $rooted = ($token -match '^\\') -or ($token -eq '/') -or (($token -match '^/[^/]') -and $token.Substring(1).Contains('/'))
    if (($climbs -or $rooted) -and -not (__Proctr-Inside $token)) {
      return "uses $token, which is outside the exam folder"
    }
  }
  return $null
}

Import-Module PSReadLine -ErrorAction SilentlyContinue
if (-not (Get-Module -Name PSReadLine)) {
  Write-Host 'PROCTR: the terminal guard could not start. This terminal is disabled.' -ForegroundColor Red
  __Proctr-Report 'terminal guard could not load PSReadLine' ''
  exit 1
}
Set-PSReadLineOption -HistorySaveStyle SaveNothing

$Global:__ProctrReadLine = $function:PSConsoleHostReadLine
function Global:PSConsoleHostReadLine {
  $commandLine = $Global:__ProctrReadLine.Invoke()
  $reason = __Proctr-Check "$commandLine"
  if ($reason) {
    Write-Host "PROCTR blocked this command: it $reason. Only files inside your exam folder can be used." -ForegroundColor Red
    __Proctr-Report $reason "$commandLine"
    return ''
  }
  return $commandLine
}

# If a program ever leaves the terminal outside the exam folder, move it back.
function Global:Prompt {
  if (-not (__Proctr-Inside '.')) {
    __Proctr-Report 'terminal location left the exam folder' "$((Get-Location).Path)"
    Set-Location -LiteralPath $Global:__ProctrRoot
  }
  "PROCTR $((Get-Location).ProviderPath)> "
}

# VS Code shell integration wraps the functions above, so the editor (and the
# PROCTR monitor extension) only see commands that were allowed to run.
if ($env:PROCTR_SHELL_INTEGRATION -and (Test-Path -LiteralPath $env:PROCTR_SHELL_INTEGRATION)) {
  . $env:PROCTR_SHELL_INTEGRATION
}

Write-Host "PROCTR exam terminal - limited to $Global:__ProctrRoot" -ForegroundColor Cyan
