const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function getBundledVSCodePath() {
  if (process.env.PROCTR_VSCODE_PATH && fs.existsSync(process.env.PROCTR_VSCODE_PATH)) {
    return path.resolve(process.env.PROCTR_VSCODE_PATH);
  }

  if (process.platform === 'win32') {
    const candidates = [
      // 1. Packaged Code-OSS build in Desktop resources (customized for PROCTR)
      path.join(__dirname, 'resources', 'vscode-code-oss', 'Code - OSS.exe'),
      // 2. Prebuilt Code-OSS distribution directory
      path.join(__dirname, 'VSCode-win32-x64', 'Code - OSS.exe'),
      // 3. Installed deployment location (Program Files)
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'PROCTR', 'vscode-code-oss', 'Code - OSS.exe'),
      // 4. Source tree build artifact
      path.join(__dirname, 'proctr-code-oss', '.build', 'win32-x64-archive', 'Code - OSS.exe'),
      // 5. Official VS Code backup (used only as fallback if custom Code-OSS is unavailable)
      path.join(__dirname, 'resources', 'vscode-official-backup', 'Code.exe'),
      path.join(__dirname, 'resources', 'vscode-official-backup', '16507d91be', 'Code.exe'),
    ];
    if (process.resourcesPath) {
      candidates.unshift(path.join(process.resourcesPath, 'vscode-code-oss', 'Code - OSS.exe'));
      candidates.unshift(path.join(process.resourcesPath, 'vscode', 'Code - OSS.exe'));
    }
    const found = candidates.find(candidate => fs.existsSync(candidate));
    if (found) return found;
    return candidates[0];
  }
  if (process.platform === 'darwin') {
    const candidates = [
      path.join(__dirname, 'resources', 'vscode', 'Visual Studio Code.app', 'Contents', 'MacOS', 'Electron'),
      path.join(process.resourcesPath || '', 'vscode', 'Visual Studio Code.app', 'Contents', 'MacOS', 'Electron')
    ];
    return candidates.find(c => fs.existsSync(c)) || candidates[0];
  }
  const linuxCandidates = [
    path.join(__dirname, 'resources', 'vscode', 'code'),
    path.join(process.resourcesPath || '', 'vscode', 'code')
  ];
  return linuxCandidates.find(c => fs.existsSync(c)) || linuxCandidates[0];
}

function launchProctrVSCode({ workspacePath, userDataPath, extensionsPath }) {
  const executablePath = getBundledVSCodePath();
  if (!fs.existsSync(executablePath)) {
    throw new Error(`PROCTR's bundled VS Code was not found at: ${executablePath}`);
  }

  fs.mkdirSync(userDataPath, { recursive: true });
  fs.mkdirSync(extensionsPath, { recursive: true });

  const extensionSource = path.join(__dirname, 'proctr-vscode-extension');
  const extensionTarget = path.join(extensionsPath, 'proctr.monitor-0.1.0');
  if (fs.existsSync(extensionSource)) {
    fs.cpSync(extensionSource, extensionTarget, { recursive: true });
  }

  // The exam terminal: PowerShell that loads the PROCTR guard, which checks
  // every command before it runs. The guard and the violation event file live
  // in this session's private data folder, outside the student's exam folder.
  const guardSource = path.join(__dirname, 'terminal-guard', 'proctr-terminal-guard.ps1');
  const guardPath = path.join(userDataPath, 'proctr-terminal-guard.ps1');
  fs.copyFileSync(guardSource, guardPath);
  const eventsFile = path.join(userDataPath, 'proctr-events.jsonl');
  fs.writeFileSync(eventsFile, '');
  const shellIntegrationPath = path.join(path.dirname(executablePath), 'resources', 'app', 'out', 'vs',
    'workbench', 'contrib', 'terminal', 'common', 'scripts', 'shellIntegration.ps1');
  const windowsPowerShell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const examTerminal = {
    path: windowsPowerShell,
    args: ['-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-Command', `. '${guardPath.replace(/'/g, "''")}'`],
    icon: 'shield',
  };

  // Start every exam with a clean, restricted profile:
  // - AI and chat features completely disabled
  // - Extension updates, marketplace telemetry, and cloud sync disabled
  // - Recent files, previous workspace restore, and startup hints disabled
  // - Workspace trust prompt bypassed (folder is locked to exam workspace)
  const settingsDir = path.join(userDataPath, 'User');
  fs.mkdirSync(settingsDir, { recursive: true });
  fs.writeFileSync(path.join(settingsDir, 'settings.json'), JSON.stringify({
    'chat.disableAIFeatures': true,
    'chat.agent.enabled': false,
    'chat.commandCenter.enabled': false,
    'github.copilot.nextEditSuggestions.enabled': false,
    'github.copilot.enable': { '*': false },
    'extensions.autoUpdate': false,
    'extensions.autoCheckUpdates': false,
    'extensions.ignoreRecommendations': true,
    'workbench.startupEditor': 'none',
    'workbench.editor.restoreViewState': false,
    'workbench.enableExperiments': false,
    'workbench.tips.enabled': false,
    'window.restoreWindows': 'none',
    'window.newWindowDimensions': 'maximized',
    'explorer.openEditors.visible': 0,
    'security.workspace.trust.enabled': false,
    'security.workspace.trust.startupPrompt': 'never',
    'telemetry.telemetryLevel': 'off',
    'update.mode': 'none',
    'editor.dragAndDrop': false,
    // Only the guarded PROCTR terminal may be opened.
    'terminal.integrated.profiles.windows': {
      'PROCTR Terminal': examTerminal,
      'PowerShell': null,
      'Windows PowerShell': null,
      'Command Prompt': null,
      'Git Bash': null,
      'JavaScript Debug Terminal': null,
    },
    'terminal.integrated.defaultProfile.windows': 'PROCTR Terminal',
    'terminal.integrated.automationProfile.windows': null,
    'terminal.integrated.useWslProfiles': false,
    'terminal.integrated.cwd': workspacePath,
    'terminal.integrated.shellIntegration.enabled': true,
    'terminal.integrated.enablePersistentSessions': false,
    'terminal.integrated.persistentSessionReviveProcess': 'never',
    // Right-click opens the menu (whose Paste is checked by PROCTR) instead of
    // pasting directly into the terminal.
    'terminal.integrated.rightClickBehavior': 'default',
    'terminal.integrated.copyOnSelection': false,
    // Without this the terminal hands Ctrl+V to its own paste, skipping PROCTR's check.
    'terminal.integrated.commandsToSkipShell': ['proctr.monitor.terminalPaste'],
    'task.allowAutomaticTasks': 'off',
  }, null, 2));

  // Clean environment so child process doesn't inherit parent Electron/VS Code flags
  // (such as ELECTRON_RUN_AS_NODE=1 which makes VS Code behave as raw Node).
  const cleanEnvironment = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => (
      !key.startsWith('VSCODE_') &&
      !key.startsWith('ELECTRON_') &&
      key !== 'CHROME_CRASHPAD_PIPE_NAME' &&
      key !== 'NODE_OPTIONS'
    ))
  );

  const args = [
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--disable-workspace-trust',
    '--disable-telemetry',
    '--disable-updates',
    '--new-window',
    '--user-data-dir', userDataPath,
    '--extensions-dir', extensionsPath,
    '--skip-add-to-recently-opened',
    workspacePath,
  ];

  const child = spawn(executablePath, args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
    env: {
      ...cleanEnvironment,
      PROCTR_ALLOWED_WORKSPACE: workspacePath,
      PROCTR_RESTRICTED_IDE: '1',
      PROCTR_EVENTS_FILE: eventsFile,
      PROCTR_SHELL_INTEGRATION: shellIntegrationPath,
    },
  });

  child.unref();
  return { pid: child.pid, executablePath, eventsFile };
}

module.exports = { launchProctrVSCode, getBundledVSCodePath };
