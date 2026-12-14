const vscode = require('vscode');
const path = require('path');

function isInsideWorkspace(filePath, workspaceRoot) {
  const file = path.resolve(filePath);
  const root = path.resolve(workspaceRoot);
  return file === root || file.startsWith(`${root}${path.sep}`);
}

function closeOutsideDocument(document, workspaceRoot) {
  if (!document || document.uri.scheme !== 'file') return;
  if (isInsideWorkspace(document.uri.fsPath, workspaceRoot)) return;

  void vscode.commands.executeCommand('workbench.action.closeActiveEditor');
  void vscode.window.showWarningMessage('This file is outside the PROCTR exam workspace and was closed.');
}

function activate() {
  const workspaceRoot = process.env.PROCTR_ALLOWED_WORKSPACE;
  if (!workspaceRoot) return;

  const checkWorkspaceFolders = () => {
    const folders = vscode.workspace.workspaceFolders || [];
    if (folders.some(folder => !isInsideWorkspace(folder.uri.fsPath, workspaceRoot))) {
      void vscode.commands.executeCommand('workbench.action.closeFolder');
      void vscode.window.showWarningMessage('Only the assigned PROCTR exam workspace may be opened.');
    }
  };

  checkWorkspaceFolders();
  vscode.workspace.onDidChangeWorkspaceFolders(checkWorkspaceFolders);
  vscode.workspace.onDidOpenTextDocument(document => closeOutsideDocument(document, workspaceRoot));
  vscode.window.onDidChangeActiveTextEditor(editor => closeOutsideDocument(editor?.document, workspaceRoot));
}

module.exports = { activate };
