const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

// PROCTR monitor: keeps the exam editor inside the exam folder and reports
// what it blocks. The desktop app watches PROCTR_EVENTS_FILE (kept outside the
// exam folder) and turns `violation: true` entries into invigilator alerts.

const GUARD_MARKER = 'proctr-terminal-guard';
const BLOCKED_COMMANDS = new Set([
  'cmd', 'command', 'powershell', 'powershell_ise', 'pwsh', 'bash', 'sh', 'wsl', 'wt',
  'start', 'start-process', 'saps', 'explorer', 'invoke-item', 'ii', 'invoke-expression', 'iex',
  'invoke-command', 'icm', 'start-job', 'enter-pssession', 'new-pssession', 'new-psdrive', 'mount',
  'subst', 'mklink', 'runas', 'notepad', 'wordpad', 'mspaint', 'code', 'code-oss', 'rundll32',
  'regedit', 'reg', 'set-executionpolicy',
]);
const BLOCKED_PATTERNS = [
  /\$env:/i, /%[A-Za-z_][A-Za-z0-9_]*%/, /\$(home|pshome|profile)\b/i, /\s-(e|ec|en|enc|encodedcommand)\s/i,
  /\[(system\.)?(io|environment|diagnostics)\./i, /(__proctr|__vscode|psreadline)/i,
  /(^|[^\w$])(env|function|variable|alias|hklm|hkcu|hkcr|hku|cert|wsman):/i,
  /(^|[\s'"(=,])~([\\/\s'")]|$)/, /(^|[\s'"(=,])\\\\/,
];

function isInside(filePath, root) {
  if (!filePath || !root) return false;
  const file = path.resolve(filePath).replace(/[\\/]+$/, '');
  const base = path.resolve(root).replace(/[\\/]+$/, '');
  const a = file.toLowerCase();
  const b = base.toLowerCase();
  return a === b || a.startsWith(`${b}${path.sep}`);
}

// Returns why a command line is not allowed, or null. Mirrors the terminal guard.
function checkCommandLine(line, cwd, root) {
  const text = String(line || '').trim();
  if (!text) return null;
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) return 'uses a path or feature that is not allowed in the exam';
  }
  for (const segment of text.split(/[;|&\r\n(){}]/)) {
    const first = (segment.trim().split(/\s+/)[0] || '').replace(/^['"`]+|['"`]+$/g, '');
    if (!first) continue;
    const name = path.basename(first, path.extname(first)).toLowerCase();
    if (BLOCKED_COMMANDS.has(name)) return `starts '${name}'`;
  }
  const base = cwd && isInside(cwd, root) ? cwd : root;
  for (const match of text.matchAll(/(?<![\w])[a-z]:(?:[\\/][^\s'"`;|&<>()]*)?/gi)) {
    if (match[0].length === 2) return `switches to drive ${match[0]}`;
    if (!isInside(path.resolve(base, match[0]), root)) return `uses ${match[0]}`;
  }
  for (const token of text.split(/[\s'"`;|&<>(),=]+/)) {
    if (!token) continue;
    const climbs = /(^|[\\/])\.\.([\\/]|$)/.test(token);
    const rooted = /^\\/.test(token) || token === '/' || (/^\/[^/]/.test(token) && token.slice(1).includes('/'));
    if ((climbs || rooted) && !isInside(path.resolve(base, token), root)) return `uses ${token}`;
  }
  return null;
}

function activate(context) {
  const root = process.env.PROCTR_ALLOWED_WORKSPACE;
  if (!root) return;
  const eventsFile = process.env.PROCTR_EVENTS_FILE;
  const activityLog = path.join(root, '.proctr_ide_events.jsonl');
  const relative = filePath => {
    try { return path.relative(root, filePath); } catch { return filePath; }
  };

  const record = (eventType, data = {}, violation = false) => {
    const entry = { timestamp: new Date().toISOString(), eventType, ...data };
    try { fs.appendFileSync(activityLog, `${JSON.stringify(entry)}\n`, 'utf8'); } catch { /* exam folder not writable */ }
    if (violation && eventsFile) {
      try { fs.appendFileSync(eventsFile, `${JSON.stringify({ ...entry, violation: true })}\n`, 'utf8'); } catch { /* desktop bridge unavailable */ }
    }
  };

  record('session_started', { pid: process.pid });

  // 1. Only the exam folder may be open.
  const checkWorkspaceFolders = () => {
    const folders = vscode.workspace.workspaceFolders || [];
    if (folders.some(folder => !isInside(folder.uri.fsPath, root))) {
      void vscode.commands.executeCommand('workbench.action.closeFolder');
      void vscode.window.showWarningMessage('Only the assigned PROCTR exam folder may be opened.');
      record('outside_folder_blocked', { source: 'editor', reason: 'opened a folder outside the exam folder' }, true);
    }
  };
  checkWorkspaceFolders();
  context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(checkWorkspaceFolders));

  // 2. Files outside the exam folder are closed as soon as they are shown.
  const closeOutsideTabs = uri => {
    if (!uri || uri.scheme !== 'file' || isInside(uri.fsPath, root)) return;
    const tabs = vscode.window.tabGroups.all.flatMap(group => group.tabs)
      .filter(tab => tab.input && tab.input.uri && tab.input.uri.fsPath === uri.fsPath);
    if (!tabs.length) return; // opened internally by the editor, not shown to the student
    void vscode.window.tabGroups.close(tabs);
    void vscode.window.showWarningMessage('This file is outside the PROCTR exam folder and was closed.');
    record('outside_file_blocked', { source: 'editor', reason: 'opened a file outside the exam folder', filePath: uri.fsPath }, true);
  };
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(editor => {
    if (!editor) return;
    closeOutsideTabs(editor.document.uri);
    if (editor.document.uri.scheme === 'file' && isInside(editor.document.uri.fsPath, root)) {
      record('active_file_changed', { filePath: relative(editor.document.uri.fsPath) });
    }
  }));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(event => {
    for (const tab of event.opened) if (tab.input && tab.input.uri) closeOutsideTabs(tab.input.uri);
  }));

  // 3. Activity inside the exam folder.
  const insideFile = doc => doc.uri.scheme === 'file' && isInside(doc.uri.fsPath, root);
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(doc => { if (insideFile(doc)) record('file_opened', { filePath: relative(doc.uri.fsPath) }); }),
    vscode.workspace.onDidSaveTextDocument(doc => { if (insideFile(doc)) record('file_saved', { filePath: relative(doc.uri.fsPath) }); }),
    vscode.workspace.onDidChangeTextDocument(event => {
      if (insideFile(event.document) && event.contentChanges.length) record('file_changed', { filePath: relative(event.document.uri.fsPath), changes: event.contentChanges.length });
    }),
    vscode.workspace.onDidCreateFiles(event => event.files.forEach(file => record('file_created', { filePath: relative(file.fsPath) }))),
    vscode.workspace.onDidDeleteFiles(event => event.files.forEach(file => record('file_deleted', { filePath: relative(file.fsPath) }))),
  );

  // 4. Terminal: the PROCTR guard blocks commands before they run. This is the
  //    second layer: it removes terminals without the guard and stops anything
  //    that still reaches outside the exam folder.
  const stopTerminal = (terminal, reason, command) => {
    record('terminal_blocked', { source: 'terminal', reason, command: String(command || '').slice(0, 300) }, true);
    void vscode.window.showWarningMessage(`PROCTR closed the terminal: it ${reason}. Only files inside your exam folder can be used.`);
    terminal.dispose();
  };
  const isGuarded = terminal => {
    const options = terminal.creationOptions || {};
    if ('pty' in options) return true; // drawn by an extension, not a real shell
    return JSON.stringify(options.shellArgs || '').includes(GUARD_MARKER);
  };
  const checkTerminal = terminal => {
    if (!isGuarded(terminal)) stopTerminal(terminal, 'was not the PROCTR exam terminal', terminal.name);
  };
  vscode.window.terminals.forEach(checkTerminal);
  context.subscriptions.push(vscode.window.onDidOpenTerminal(checkTerminal));

  if (vscode.window.onDidStartTerminalShellExecution) {
    context.subscriptions.push(vscode.window.onDidStartTerminalShellExecution(event => {
      const commandLine = event.execution.commandLine && event.execution.commandLine.value;
      const cwd = event.execution.cwd && event.execution.cwd.fsPath;
      record('terminal_command_started', { source: 'terminal', command: String(commandLine || '').slice(0, 300) });
      const reason = checkCommandLine(commandLine, cwd, root);
      if (reason) stopTerminal(event.terminal, reason, commandLine);
    }));
    context.subscriptions.push(vscode.window.onDidEndTerminalShellExecution(event => {
      const cwd = event.terminal.shellIntegration && event.terminal.shellIntegration.cwd;
      if (cwd && cwd.scheme === 'file' && !isInside(cwd.fsPath, root)) {
        stopTerminal(event.terminal, 'moved outside the exam folder', cwd.fsPath);
      }
    }));
  }

  // 5. Tasks run commands without the terminal guard, so check them here.
  context.subscriptions.push(vscode.tasks.onDidStartTask(event => {
    const execution = event.execution.task.execution;
    let commandLine = '';
    if (execution instanceof vscode.ShellExecution) {
      const command = typeof execution.command === 'string' ? execution.command : (execution.command && execution.command.value) || '';
      const args = (execution.args || []).map(arg => typeof arg === 'string' ? arg : arg.value);
      commandLine = execution.commandLine || [command, ...args].join(' ');
    } else if (execution instanceof vscode.ProcessExecution) {
      commandLine = [execution.process, ...(execution.args || [])].join(' ');
    }
    const cwd = execution && execution.options && execution.options.cwd;
    const reason = checkCommandLine(commandLine, cwd, root) || (cwd && !isInside(path.resolve(root, cwd), root) ? 'runs outside the exam folder' : null);
    if (!reason) {
      record('task_started', { source: 'task', command: commandLine.slice(0, 300) });
      return;
    }
    event.execution.terminate();
    record('task_blocked', { source: 'task', reason, command: commandLine.slice(0, 300) }, true);
    void vscode.window.showWarningMessage(`PROCTR stopped this task: it ${reason}.`);
  }));

  // 6. Paste: students may paste their own code (text that is in their exam
  //    files or that they selected in this editor). Anything copied from
  //    outside the exam editor is blocked and reported. Copying out is allowed.
  const normalize = text => String(text || '').replace(/\r\n?/g, '\n');
  const recentSelections = [];
  context.subscriptions.push(vscode.window.onDidChangeTextEditorSelection(event => {
    if (!insideFile(event.textEditor.document)) return;
    for (const selection of event.selections) {
      if (selection.isEmpty) continue;
      const text = normalize(event.textEditor.document.getText(selection));
      if (!text || text.length > 200000) continue;
      if (recentSelections[recentSelections.length - 1] === text) continue;
      recentSelections.push(text);
      if (recentSelections.length > 50) recentSelections.shift();
    }
  }));

  const examFilesContain = text => {
    for (const doc of vscode.workspace.textDocuments) {
      if (insideFile(doc) && normalize(doc.getText()).includes(text)) return true;
    }
    let scanned = 0;
    const stack = [root];
    while (stack.length && scanned < 2000) {
      const dir = stack.pop();
      let entries = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!['node_modules', '.git', 'logs', '__pycache__'].includes(entry.name)) stack.push(full);
          continue;
        }
        if (!entry.isFile() || entry.name === '.proctr_ide_events.jsonl') continue;
        scanned++;
        try {
          if (fs.statSync(full).size > 1024 * 1024) continue;
          if (normalize(fs.readFileSync(full, 'utf8')).includes(text)) return true;
        } catch { /* unreadable file */ }
      }
    }
    return false;
  };
  const isOwnCode = text => {
    const value = normalize(text);
    if (!value.trim()) return true;
    if (recentSelections.some(selected => selected === value || selected.includes(value))) return true;
    // Several cursors copy their selections joined by line breaks.
    const parts = value.split('\n').filter(part => part.trim());
    if (parts.length > 1 && parts.every(part => recentSelections.some(selected => selected.includes(part)))) return true;
    return examFilesContain(value);
  };
  const blockPaste = (source, text) => {
    record('paste_blocked', {
      source,
      reason: 'pasted text that was copied from outside the exam editor',
      command: normalize(text).slice(0, 300),
      chars: text.length,
    }, true);
    void vscode.window.showWarningMessage('PROCTR blocked this paste: it was copied from outside the exam editor. You can only paste code from your own exam files.');
  };

  const pasteIntoEditor = async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !insideFile(editor.document)) return;
    const text = await vscode.env.clipboard.readText();
    if (!text) return;
    if (!isOwnCode(text)) { blockPaste('editor', text); return; }
    const eol = editor.document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
    const value = normalize(text);
    const lines = value.split('\n');
    const selections = editor.selections;
    const spread = selections.length > 1 && lines.length === selections.length;
    await editor.edit(builder => selections.forEach((selection, index) => {
      builder.replace(selection, (spread ? lines[index] : value).replace(/\n/g, eol));
    }));
    editor.selections = editor.selections.map(selection => new vscode.Selection(selection.end, selection.end));
    editor.revealRange(editor.selection);
  };
  const pasteIntoTerminal = async () => {
    const terminal = vscode.window.activeTerminal;
    if (!terminal) return;
    const text = await vscode.env.clipboard.readText();
    if (!text) return;
    if (!isOwnCode(text)) { blockPaste('terminal', text); return; }
    terminal.sendText(text, false);
  };

  // These ids are what Ctrl+V, Shift+Insert, the Edit menu and the context
  // menus run, so registering them here replaces the editor's own paste.
  for (const [command, handler] of [
    ['editor.action.clipboardPasteAction', pasteIntoEditor],
    ['editor.action.pasteAs', pasteIntoEditor],
    ['editor.action.pasteAsText', pasteIntoEditor],
    ['workbench.action.terminal.paste', pasteIntoTerminal],
    ['workbench.action.terminal.pasteSelection', pasteIntoTerminal],
    ['proctr.monitor.paste', pasteIntoEditor],
    ['proctr.monitor.terminalPaste', pasteIntoTerminal],
  ]) {
    try { context.subscriptions.push(vscode.commands.registerCommand(command, handler)); }
    catch (error) { record('paste_override_failed', { command, error: String(error && error.message) }); }
  }

  const heartbeat = setInterval(() => record('session_heartbeat'), 60000);
  context.subscriptions.push({ dispose: () => { clearInterval(heartbeat); record('session_ended'); } });
}

function deactivate() {}

module.exports = { activate, deactivate, checkCommandLine };
