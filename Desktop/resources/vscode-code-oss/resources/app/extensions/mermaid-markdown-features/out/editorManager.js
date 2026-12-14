"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var editorManager_exports = {};
__export(editorManager_exports, {
  MermaidEditorManager: () => MermaidEditorManager,
  mermaidEditorViewType: () => mermaidEditorViewType
});
module.exports = __toCommonJS(editorManager_exports);
var vscode = __toESM(require("vscode"));
var import_uuid = require("./util/uuid");
var import_html = require("./util/html");
var import_dispose = require("./util/dispose");
var import_config = require("./markdownMermaid/config");
const mermaidEditorViewType = "vscode.mermaid-markdown-features.preview";
class MermaidEditorManager extends import_dispose.Disposable {
  constructor(_extensionUri, _webviewManager) {
    super();
    this._extensionUri = _extensionUri;
    this._webviewManager = _webviewManager;
    __publicField(this, "_previews", /* @__PURE__ */ new Map());
    this._register(vscode.window.registerWebviewPanelSerializer(mermaidEditorViewType, this));
  }
  /**
   * Opens a preview for the given diagram
   *
   * If a preview already exists for this diagram, it will be revealed instead of creating a new one.
   */
  openPreview(mermaidSource, title) {
    const webviewId = getWebviewId(mermaidSource);
    const existingPreview = this._previews.get(webviewId);
    if (existingPreview) {
      existingPreview.reveal();
      return;
    }
    const preview = MermaidPreview.create(
      webviewId,
      mermaidSource,
      title,
      this._extensionUri,
      this._webviewManager,
      vscode.ViewColumn.Active
    );
    this._registerPreview(preview);
  }
  async deserializeWebviewPanel(webviewPanel, state) {
    if (!state?.mermaidSource) {
      webviewPanel.webview.html = this._getErrorHtml();
      return;
    }
    const webviewId = getWebviewId(state.mermaidSource);
    const preview = MermaidPreview.revive(
      webviewPanel,
      webviewId,
      state.mermaidSource,
      this._extensionUri,
      this._webviewManager
    );
    this._registerPreview(preview);
  }
  _registerPreview(preview) {
    this._previews.set(preview.diagramId, preview);
    preview.onDispose(() => {
      this._previews.delete(preview.diagramId);
    });
  }
  _getErrorHtml() {
    return (
      /* html */
      `<!DOCTYPE html>
			<html lang="en">
			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<title>Mermaid Preview</title>
				<meta http-equiv="Content-Security-Policy" content="default-src 'none';">
				<style>
					body {
						display: flex;
						justify-content: center;
						align-items: center;
						height: 100vh;
						margin: 0;
					}
				</style>
			</head>
			<body>
				<p>An unexpected error occurred while restoring the Mermaid preview.</p>
			</body>
			</html>`
    );
  }
  dispose() {
    super.dispose();
    for (const preview of this._previews.values()) {
      preview.dispose();
    }
    this._previews.clear();
  }
}
class MermaidPreview extends import_dispose.Disposable {
  constructor(_webviewPanel, diagramId, _mermaidSource, _extensionUri, _webviewManager) {
    super();
    this._webviewPanel = _webviewPanel;
    this.diagramId = diagramId;
    this._mermaidSource = _mermaidSource;
    this._extensionUri = _extensionUri;
    this._webviewManager = _webviewManager;
    __publicField(this, "_onDisposeEmitter", this._register(new vscode.EventEmitter()));
    __publicField(this, "onDispose", this._onDisposeEmitter.event);
    this._webviewPanel.iconPath = new vscode.ThemeIcon("graph");
    this._webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._extensionUri, "chat-webview-out")
      ]
    };
    this._webviewPanel.webview.html = this._getHtml();
    this._register(this._webviewManager.registerWebview(this.diagramId, this._webviewPanel.webview, this._mermaidSource, void 0, "editor"));
    this._register(this._webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        this._webviewManager.setActiveWebview(this.diagramId);
      }
    }));
    this._register(this._webviewPanel.onDidDispose(() => {
      this._onDisposeEmitter.fire();
      this.dispose();
    }));
  }
  static create(diagramId, mermaidSource, title, extensionUri, webviewManager, viewColumn) {
    const webviewPanel = vscode.window.createWebviewPanel(
      mermaidEditorViewType,
      title ?? vscode.l10n.t("Mermaid Diagram"),
      viewColumn,
      {
        retainContextWhenHidden: false
      }
    );
    return new MermaidPreview(webviewPanel, diagramId, mermaidSource, extensionUri, webviewManager);
  }
  static revive(webviewPanel, diagramId, mermaidSource, extensionUri, webviewManager) {
    return new MermaidPreview(webviewPanel, diagramId, mermaidSource, extensionUri, webviewManager);
  }
  reveal() {
    this._webviewPanel.reveal();
  }
  dispose() {
    this._onDisposeEmitter.fire();
    super.dispose();
    this._webviewPanel.dispose();
  }
  _getHtml() {
    const nonce = (0, import_uuid.generateUuid)();
    const mediaRoot = vscode.Uri.joinPath(this._extensionUri, "chat-webview-out");
    const scriptUri = this._webviewPanel.webview.asWebviewUri(
      vscode.Uri.joinPath(mediaRoot, "index-editor.js")
    );
    const codiconsUri = this._webviewPanel.webview.asWebviewUri(
      vscode.Uri.joinPath(mediaRoot, "codicon.css")
    );
    const togglePanModeLabel = vscode.l10n.t("Toggle Pan Mode");
    const zoomOutLabel = vscode.l10n.t("Zoom Out");
    const zoomInLabel = vscode.l10n.t("Zoom In");
    const resetPanZoomLabel = vscode.l10n.t("Reset Pan and Zoom");
    return (
      /* html */
      `<!DOCTYPE html>
			<html lang="en">
			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<title>Mermaid Diagram</title>
				<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'nonce-${nonce}'; style-src ${this._webviewPanel.webview.cspSource} 'unsafe-inline'; font-src data:;" />
				<link rel="stylesheet" type="text/css" href="${codiconsUri}">
				<style>
					html, body {
						margin: 0;
						padding: 0;
						height: 100%;
						width: 100%;
						overflow: hidden;
					}
					.mermaid {
						visibility: hidden;
					}
					.mermaid.rendered {
						visibility: visible;
					}
					.mermaid-wrapper {
						height: 100%;
						width: 100%;
					}
					.zoom-controls {
						position: absolute;
						top: 8px;
						right: 8px;
						display: flex;
						gap: 2px;
						z-index: 100;
						background: var(--vscode-editorWidget-background);
						border: 1px solid var(--vscode-editorWidget-border);
						border-radius: 6px;
						padding: 3px;
					}
					.zoom-controls button {
						display: flex;
						align-items: center;
						justify-content: center;
						width: 26px;
						height: 26px;
						background: transparent;
						color: var(--vscode-icon-foreground);
						border: none;
						border-radius: 4px;
						cursor: pointer;
					}
					.zoom-controls button:hover {
						background: var(--vscode-toolbar-hoverBackground);
					}
					.zoom-controls button.active {
						background: var(--vscode-toolbar-activeBackground);
						color: var(--vscode-focusBorder);
					}
				</style>
			</head>
			<body data-vscode-context='${JSON.stringify({ preventDefaultContextMenuItems: true, mermaidWebviewId: this.diagramId })}' data-vscode-mermaid-webview-id="${this.diagramId}">
				${(0, import_config.renderMermaidConfigSpan)()}
				<div class="zoom-controls">
					<button class="pan-mode-btn" title="${togglePanModeLabel}" aria-label="${togglePanModeLabel}" aria-pressed="false"><i class="codicon codicon-move" aria-hidden="true"></i></button>
					<button class="zoom-out-btn" title="${zoomOutLabel}" aria-label="${zoomOutLabel}"><i class="codicon codicon-zoom-out" aria-hidden="true"></i></button>
					<button class="zoom-in-btn" title="${zoomInLabel}" aria-label="${zoomInLabel}"><i class="codicon codicon-zoom-in" aria-hidden="true"></i></button>
					<button class="zoom-reset-btn" title="${resetPanZoomLabel}" aria-label="${resetPanZoomLabel}"><i class="codicon codicon-screen-normal" aria-hidden="true"></i></button>
				</div>
				<pre class="mermaid">
					${(0, import_html.escapeHtmlText)(this._mermaidSource)}
				</pre>
				<script type="module" nonce="${nonce}" src="${scriptUri}"></script>
			</body>
			</html>`
    );
  }
}
function getWebviewId(source) {
  let hash = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  MermaidEditorManager,
  mermaidEditorViewType
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXGVkaXRvck1hbmFnZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5pbXBvcnQgKiBhcyB2c2NvZGUgZnJvbSAndnNjb2RlJztcclxuaW1wb3J0IHsgZ2VuZXJhdGVVdWlkIH0gZnJvbSAnLi91dGlsL3V1aWQnO1xyXG5pbXBvcnQgeyBNZXJtYWlkV2Vidmlld01hbmFnZXIgfSBmcm9tICcuL3dlYnZpZXdNYW5hZ2VyJztcclxuaW1wb3J0IHsgZXNjYXBlSHRtbFRleHQgfSBmcm9tICcuL3V0aWwvaHRtbCc7XHJcbmltcG9ydCB7IERpc3Bvc2FibGUgfSBmcm9tICcuL3V0aWwvZGlzcG9zZSc7XHJcbmltcG9ydCB7IHJlbmRlck1lcm1haWRDb25maWdTcGFuIH0gZnJvbSAnLi9tYXJrZG93bk1lcm1haWQvY29uZmlnJztcclxuXHJcbmV4cG9ydCBjb25zdCBtZXJtYWlkRWRpdG9yVmlld1R5cGUgPSAndnNjb2RlLm1lcm1haWQtbWFya2Rvd24tZmVhdHVyZXMucHJldmlldyc7XHJcblxyXG5pbnRlcmZhY2UgTWVybWFpZFByZXZpZXdTdGF0ZSB7XHJcblx0cmVhZG9ubHkgd2Vidmlld0lkOiBzdHJpbmc7XHJcblx0cmVhZG9ubHkgbWVybWFpZFNvdXJjZTogc3RyaW5nO1xyXG59XHJcblxyXG4vKipcclxuICogTWFuYWdlcyBtZXJtYWlkIGRpYWdyYW0gZWRpdG9yIHBhbmVscywgZW5zdXJpbmcgb25seSBvbmUgZWRpdG9yIHBlciBkaWFncmFtLlxyXG4gKi9cclxuZXhwb3J0IGNsYXNzIE1lcm1haWRFZGl0b3JNYW5hZ2VyIGV4dGVuZHMgRGlzcG9zYWJsZSBpbXBsZW1lbnRzIHZzY29kZS5XZWJ2aWV3UGFuZWxTZXJpYWxpemVyIHtcclxuXHJcblx0cHJpdmF0ZSByZWFkb25seSBfcHJldmlld3MgPSBuZXcgTWFwPHN0cmluZywgTWVybWFpZFByZXZpZXc+KCk7XHJcblxyXG5cdGNvbnN0cnVjdG9yKFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfZXh0ZW5zaW9uVXJpOiB2c2NvZGUuVXJpLFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfd2Vidmlld01hbmFnZXI6IE1lcm1haWRXZWJ2aWV3TWFuYWdlclxyXG5cdCkge1xyXG5cdFx0c3VwZXIoKTtcclxuXHJcblx0XHR0aGlzLl9yZWdpc3Rlcih2c2NvZGUud2luZG93LnJlZ2lzdGVyV2Vidmlld1BhbmVsU2VyaWFsaXplcihtZXJtYWlkRWRpdG9yVmlld1R5cGUsIHRoaXMpKTtcclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIE9wZW5zIGEgcHJldmlldyBmb3IgdGhlIGdpdmVuIGRpYWdyYW1cclxuXHQgKlxyXG5cdCAqIElmIGEgcHJldmlldyBhbHJlYWR5IGV4aXN0cyBmb3IgdGhpcyBkaWFncmFtLCBpdCB3aWxsIGJlIHJldmVhbGVkIGluc3RlYWQgb2YgY3JlYXRpbmcgYSBuZXcgb25lLlxyXG5cdCAqL1xyXG5cdHB1YmxpYyBvcGVuUHJldmlldyhtZXJtYWlkU291cmNlOiBzdHJpbmcsIHRpdGxlPzogc3RyaW5nKTogdm9pZCB7XHJcblx0XHRjb25zdCB3ZWJ2aWV3SWQgPSBnZXRXZWJ2aWV3SWQobWVybWFpZFNvdXJjZSk7XHJcblx0XHRjb25zdCBleGlzdGluZ1ByZXZpZXcgPSB0aGlzLl9wcmV2aWV3cy5nZXQod2Vidmlld0lkKTtcclxuXHRcdGlmIChleGlzdGluZ1ByZXZpZXcpIHtcclxuXHRcdFx0ZXhpc3RpbmdQcmV2aWV3LnJldmVhbCgpO1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0Y29uc3QgcHJldmlldyA9IE1lcm1haWRQcmV2aWV3LmNyZWF0ZShcclxuXHRcdFx0d2Vidmlld0lkLFxyXG5cdFx0XHRtZXJtYWlkU291cmNlLFxyXG5cdFx0XHR0aXRsZSxcclxuXHRcdFx0dGhpcy5fZXh0ZW5zaW9uVXJpLFxyXG5cdFx0XHR0aGlzLl93ZWJ2aWV3TWFuYWdlcixcclxuXHRcdFx0dnNjb2RlLlZpZXdDb2x1bW4uQWN0aXZlKTtcclxuXHJcblx0XHR0aGlzLl9yZWdpc3RlclByZXZpZXcocHJldmlldyk7XHJcblx0fVxyXG5cclxuXHRwdWJsaWMgYXN5bmMgZGVzZXJpYWxpemVXZWJ2aWV3UGFuZWwoXHJcblx0XHR3ZWJ2aWV3UGFuZWw6IHZzY29kZS5XZWJ2aWV3UGFuZWwsXHJcblx0XHRzdGF0ZTogTWVybWFpZFByZXZpZXdTdGF0ZVxyXG5cdCk6IFByb21pc2U8dm9pZD4ge1xyXG5cdFx0aWYgKCFzdGF0ZT8ubWVybWFpZFNvdXJjZSkge1xyXG5cdFx0XHR3ZWJ2aWV3UGFuZWwud2Vidmlldy5odG1sID0gdGhpcy5fZ2V0RXJyb3JIdG1sKCk7XHJcblx0XHRcdHJldHVybjtcclxuXHRcdH1cclxuXHJcblx0XHRjb25zdCB3ZWJ2aWV3SWQgPSBnZXRXZWJ2aWV3SWQoc3RhdGUubWVybWFpZFNvdXJjZSk7XHJcblxyXG5cdFx0Y29uc3QgcHJldmlldyA9IE1lcm1haWRQcmV2aWV3LnJldml2ZShcclxuXHRcdFx0d2Vidmlld1BhbmVsLFxyXG5cdFx0XHR3ZWJ2aWV3SWQsXHJcblx0XHRcdHN0YXRlLm1lcm1haWRTb3VyY2UsXHJcblx0XHRcdHRoaXMuX2V4dGVuc2lvblVyaSxcclxuXHRcdFx0dGhpcy5fd2Vidmlld01hbmFnZXJcclxuXHRcdCk7XHJcblxyXG5cdFx0dGhpcy5fcmVnaXN0ZXJQcmV2aWV3KHByZXZpZXcpO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBfcmVnaXN0ZXJQcmV2aWV3KHByZXZpZXc6IE1lcm1haWRQcmV2aWV3KTogdm9pZCB7XHJcblx0XHR0aGlzLl9wcmV2aWV3cy5zZXQocHJldmlldy5kaWFncmFtSWQsIHByZXZpZXcpO1xyXG5cclxuXHRcdHByZXZpZXcub25EaXNwb3NlKCgpID0+IHtcclxuXHRcdFx0dGhpcy5fcHJldmlld3MuZGVsZXRlKHByZXZpZXcuZGlhZ3JhbUlkKTtcclxuXHRcdH0pO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBfZ2V0RXJyb3JIdG1sKCk6IHN0cmluZyB7XHJcblx0XHRyZXR1cm4gLyogaHRtbCAqL2A8IURPQ1RZUEUgaHRtbD5cclxuXHRcdFx0PGh0bWwgbGFuZz1cImVuXCI+XHJcblx0XHRcdDxoZWFkPlxyXG5cdFx0XHRcdDxtZXRhIGNoYXJzZXQ9XCJVVEYtOFwiPlxyXG5cdFx0XHRcdDxtZXRhIG5hbWU9XCJ2aWV3cG9ydFwiIGNvbnRlbnQ9XCJ3aWR0aD1kZXZpY2Utd2lkdGgsIGluaXRpYWwtc2NhbGU9MS4wXCI+XHJcblx0XHRcdFx0PHRpdGxlPk1lcm1haWQgUHJldmlldzwvdGl0bGU+XHJcblx0XHRcdFx0PG1ldGEgaHR0cC1lcXVpdj1cIkNvbnRlbnQtU2VjdXJpdHktUG9saWN5XCIgY29udGVudD1cImRlZmF1bHQtc3JjICdub25lJztcIj5cclxuXHRcdFx0XHQ8c3R5bGU+XHJcblx0XHRcdFx0XHRib2R5IHtcclxuXHRcdFx0XHRcdFx0ZGlzcGxheTogZmxleDtcclxuXHRcdFx0XHRcdFx0anVzdGlmeS1jb250ZW50OiBjZW50ZXI7XHJcblx0XHRcdFx0XHRcdGFsaWduLWl0ZW1zOiBjZW50ZXI7XHJcblx0XHRcdFx0XHRcdGhlaWdodDogMTAwdmg7XHJcblx0XHRcdFx0XHRcdG1hcmdpbjogMDtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHQ8L3N0eWxlPlxyXG5cdFx0XHQ8L2hlYWQ+XHJcblx0XHRcdDxib2R5PlxyXG5cdFx0XHRcdDxwPkFuIHVuZXhwZWN0ZWQgZXJyb3Igb2NjdXJyZWQgd2hpbGUgcmVzdG9yaW5nIHRoZSBNZXJtYWlkIHByZXZpZXcuPC9wPlxyXG5cdFx0XHQ8L2JvZHk+XHJcblx0XHRcdDwvaHRtbD5gO1xyXG5cdH1cclxuXHJcblx0cHVibGljIG92ZXJyaWRlIGRpc3Bvc2UoKTogdm9pZCB7XHJcblx0XHRzdXBlci5kaXNwb3NlKCk7XHJcblxyXG5cdFx0Zm9yIChjb25zdCBwcmV2aWV3IG9mIHRoaXMuX3ByZXZpZXdzLnZhbHVlcygpKSB7XHJcblx0XHRcdHByZXZpZXcuZGlzcG9zZSgpO1xyXG5cdFx0fVxyXG5cdFx0dGhpcy5fcHJldmlld3MuY2xlYXIoKTtcclxuXHR9XHJcbn1cclxuXHJcbmNsYXNzIE1lcm1haWRQcmV2aWV3IGV4dGVuZHMgRGlzcG9zYWJsZSB7XHJcblxyXG5cdHByaXZhdGUgcmVhZG9ubHkgX29uRGlzcG9zZUVtaXR0ZXIgPSB0aGlzLl9yZWdpc3RlcihuZXcgdnNjb2RlLkV2ZW50RW1pdHRlcjx2b2lkPigpKTtcclxuXHRwdWJsaWMgcmVhZG9ubHkgb25EaXNwb3NlID0gdGhpcy5fb25EaXNwb3NlRW1pdHRlci5ldmVudDtcclxuXHJcblx0cHVibGljIHN0YXRpYyBjcmVhdGUoXHJcblx0XHRkaWFncmFtSWQ6IHN0cmluZyxcclxuXHRcdG1lcm1haWRTb3VyY2U6IHN0cmluZyxcclxuXHRcdHRpdGxlOiBzdHJpbmcgfCB1bmRlZmluZWQsXHJcblx0XHRleHRlbnNpb25Vcmk6IHZzY29kZS5VcmksXHJcblx0XHR3ZWJ2aWV3TWFuYWdlcjogTWVybWFpZFdlYnZpZXdNYW5hZ2VyLFxyXG5cdFx0dmlld0NvbHVtbjogdnNjb2RlLlZpZXdDb2x1bW5cclxuXHQpOiBNZXJtYWlkUHJldmlldyB7XHJcblx0XHRjb25zdCB3ZWJ2aWV3UGFuZWwgPSB2c2NvZGUud2luZG93LmNyZWF0ZVdlYnZpZXdQYW5lbChcclxuXHRcdFx0bWVybWFpZEVkaXRvclZpZXdUeXBlLFxyXG5cdFx0XHR0aXRsZSA/PyB2c2NvZGUubDEwbi50KCdNZXJtYWlkIERpYWdyYW0nKSxcclxuXHRcdFx0dmlld0NvbHVtbixcclxuXHRcdFx0e1xyXG5cdFx0XHRcdHJldGFpbkNvbnRleHRXaGVuSGlkZGVuOiBmYWxzZSxcclxuXHRcdFx0fVxyXG5cdFx0KTtcclxuXHJcblx0XHRyZXR1cm4gbmV3IE1lcm1haWRQcmV2aWV3KHdlYnZpZXdQYW5lbCwgZGlhZ3JhbUlkLCBtZXJtYWlkU291cmNlLCBleHRlbnNpb25VcmksIHdlYnZpZXdNYW5hZ2VyKTtcclxuXHR9XHJcblxyXG5cdHB1YmxpYyBzdGF0aWMgcmV2aXZlKFxyXG5cdFx0d2Vidmlld1BhbmVsOiB2c2NvZGUuV2Vidmlld1BhbmVsLFxyXG5cdFx0ZGlhZ3JhbUlkOiBzdHJpbmcsXHJcblx0XHRtZXJtYWlkU291cmNlOiBzdHJpbmcsXHJcblx0XHRleHRlbnNpb25Vcmk6IHZzY29kZS5VcmksXHJcblx0XHR3ZWJ2aWV3TWFuYWdlcjogTWVybWFpZFdlYnZpZXdNYW5hZ2VyXHJcblx0KTogTWVybWFpZFByZXZpZXcge1xyXG5cdFx0cmV0dXJuIG5ldyBNZXJtYWlkUHJldmlldyh3ZWJ2aWV3UGFuZWwsIGRpYWdyYW1JZCwgbWVybWFpZFNvdXJjZSwgZXh0ZW5zaW9uVXJpLCB3ZWJ2aWV3TWFuYWdlcik7XHJcblx0fVxyXG5cclxuXHRwcml2YXRlIGNvbnN0cnVjdG9yKFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfd2Vidmlld1BhbmVsOiB2c2NvZGUuV2Vidmlld1BhbmVsLFxyXG5cdFx0cHVibGljIHJlYWRvbmx5IGRpYWdyYW1JZDogc3RyaW5nLFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfbWVybWFpZFNvdXJjZTogc3RyaW5nLFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfZXh0ZW5zaW9uVXJpOiB2c2NvZGUuVXJpLFxyXG5cdFx0cHJpdmF0ZSByZWFkb25seSBfd2Vidmlld01hbmFnZXI6IE1lcm1haWRXZWJ2aWV3TWFuYWdlclxyXG5cdCkge1xyXG5cdFx0c3VwZXIoKTtcclxuXHJcblx0XHR0aGlzLl93ZWJ2aWV3UGFuZWwuaWNvblBhdGggPSBuZXcgdnNjb2RlLlRoZW1lSWNvbignZ3JhcGgnKTtcclxuXHJcblx0XHR0aGlzLl93ZWJ2aWV3UGFuZWwud2Vidmlldy5vcHRpb25zID0ge1xyXG5cdFx0XHRlbmFibGVTY3JpcHRzOiB0cnVlLFxyXG5cdFx0XHRsb2NhbFJlc291cmNlUm9vdHM6IFtcclxuXHRcdFx0XHR2c2NvZGUuVXJpLmpvaW5QYXRoKHRoaXMuX2V4dGVuc2lvblVyaSwgJ2NoYXQtd2Vidmlldy1vdXQnKVxyXG5cdFx0XHRdLFxyXG5cdFx0fTtcclxuXHJcblx0XHR0aGlzLl93ZWJ2aWV3UGFuZWwud2Vidmlldy5odG1sID0gdGhpcy5fZ2V0SHRtbCgpO1xyXG5cclxuXHRcdC8vIFJlZ2lzdGVyIHdpdGggdGhlIHdlYnZpZXcgbWFuYWdlclxyXG5cdFx0dGhpcy5fcmVnaXN0ZXIodGhpcy5fd2Vidmlld01hbmFnZXIucmVnaXN0ZXJXZWJ2aWV3KHRoaXMuZGlhZ3JhbUlkLCB0aGlzLl93ZWJ2aWV3UGFuZWwud2VidmlldywgdGhpcy5fbWVybWFpZFNvdXJjZSwgdW5kZWZpbmVkLCAnZWRpdG9yJykpO1xyXG5cclxuXHRcdHRoaXMuX3JlZ2lzdGVyKHRoaXMuX3dlYnZpZXdQYW5lbC5vbkRpZENoYW5nZVZpZXdTdGF0ZShlID0+IHtcclxuXHRcdFx0aWYgKGUud2Vidmlld1BhbmVsLmFjdGl2ZSkge1xyXG5cdFx0XHRcdHRoaXMuX3dlYnZpZXdNYW5hZ2VyLnNldEFjdGl2ZVdlYnZpZXcodGhpcy5kaWFncmFtSWQpO1xyXG5cdFx0XHR9XHJcblx0XHR9KSk7XHJcblxyXG5cdFx0dGhpcy5fcmVnaXN0ZXIodGhpcy5fd2Vidmlld1BhbmVsLm9uRGlkRGlzcG9zZSgoKSA9PiB7XHJcblx0XHRcdHRoaXMuX29uRGlzcG9zZUVtaXR0ZXIuZmlyZSgpO1xyXG5cdFx0XHR0aGlzLmRpc3Bvc2UoKTtcclxuXHRcdH0pKTtcclxuXHR9XHJcblxyXG5cdHB1YmxpYyByZXZlYWwoKTogdm9pZCB7XHJcblx0XHR0aGlzLl93ZWJ2aWV3UGFuZWwucmV2ZWFsKCk7XHJcblx0fVxyXG5cclxuXHRwdWJsaWMgb3ZlcnJpZGUgZGlzcG9zZSgpIHtcclxuXHRcdHRoaXMuX29uRGlzcG9zZUVtaXR0ZXIuZmlyZSgpO1xyXG5cclxuXHRcdHN1cGVyLmRpc3Bvc2UoKTtcclxuXHJcblx0XHR0aGlzLl93ZWJ2aWV3UGFuZWwuZGlzcG9zZSgpO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBfZ2V0SHRtbCgpOiBzdHJpbmcge1xyXG5cdFx0Y29uc3Qgbm9uY2UgPSBnZW5lcmF0ZVV1aWQoKTtcclxuXHJcblx0XHRjb25zdCBtZWRpYVJvb3QgPSB2c2NvZGUuVXJpLmpvaW5QYXRoKHRoaXMuX2V4dGVuc2lvblVyaSwgJ2NoYXQtd2Vidmlldy1vdXQnKTtcclxuXHRcdGNvbnN0IHNjcmlwdFVyaSA9IHRoaXMuX3dlYnZpZXdQYW5lbC53ZWJ2aWV3LmFzV2Vidmlld1VyaShcclxuXHRcdFx0dnNjb2RlLlVyaS5qb2luUGF0aChtZWRpYVJvb3QsICdpbmRleC1lZGl0b3IuanMnKVxyXG5cdFx0KTtcclxuXHRcdGNvbnN0IGNvZGljb25zVXJpID0gdGhpcy5fd2Vidmlld1BhbmVsLndlYnZpZXcuYXNXZWJ2aWV3VXJpKFxyXG5cdFx0XHR2c2NvZGUuVXJpLmpvaW5QYXRoKG1lZGlhUm9vdCwgJ2NvZGljb24uY3NzJylcclxuXHRcdCk7XHJcblx0XHRjb25zdCB0b2dnbGVQYW5Nb2RlTGFiZWwgPSB2c2NvZGUubDEwbi50KCdUb2dnbGUgUGFuIE1vZGUnKTtcclxuXHRcdGNvbnN0IHpvb21PdXRMYWJlbCA9IHZzY29kZS5sMTBuLnQoJ1pvb20gT3V0Jyk7XHJcblx0XHRjb25zdCB6b29tSW5MYWJlbCA9IHZzY29kZS5sMTBuLnQoJ1pvb20gSW4nKTtcclxuXHRcdGNvbnN0IHJlc2V0UGFuWm9vbUxhYmVsID0gdnNjb2RlLmwxMG4udCgnUmVzZXQgUGFuIGFuZCBab29tJyk7XHJcblxyXG5cdFx0cmV0dXJuIC8qIGh0bWwgKi9gPCFET0NUWVBFIGh0bWw+XHJcblx0XHRcdDxodG1sIGxhbmc9XCJlblwiPlxyXG5cdFx0XHQ8aGVhZD5cclxuXHRcdFx0XHQ8bWV0YSBjaGFyc2V0PVwiVVRGLThcIj5cclxuXHRcdFx0XHQ8bWV0YSBuYW1lPVwidmlld3BvcnRcIiBjb250ZW50PVwid2lkdGg9ZGV2aWNlLXdpZHRoLCBpbml0aWFsLXNjYWxlPTEuMFwiPlxyXG5cdFx0XHRcdDx0aXRsZT5NZXJtYWlkIERpYWdyYW08L3RpdGxlPlxyXG5cdFx0XHRcdDxtZXRhIGh0dHAtZXF1aXY9XCJDb250ZW50LVNlY3VyaXR5LVBvbGljeVwiIGNvbnRlbnQ9XCJkZWZhdWx0LXNyYyAnbm9uZSc7IGltZy1zcmMgZGF0YTo7IHNjcmlwdC1zcmMgJ25vbmNlLSR7bm9uY2V9Jzsgc3R5bGUtc3JjICR7dGhpcy5fd2Vidmlld1BhbmVsLndlYnZpZXcuY3NwU291cmNlfSAndW5zYWZlLWlubGluZSc7IGZvbnQtc3JjIGRhdGE6O1wiIC8+XHJcblx0XHRcdFx0PGxpbmsgcmVsPVwic3R5bGVzaGVldFwiIHR5cGU9XCJ0ZXh0L2Nzc1wiIGhyZWY9XCIke2NvZGljb25zVXJpfVwiPlxyXG5cdFx0XHRcdDxzdHlsZT5cclxuXHRcdFx0XHRcdGh0bWwsIGJvZHkge1xyXG5cdFx0XHRcdFx0XHRtYXJnaW46IDA7XHJcblx0XHRcdFx0XHRcdHBhZGRpbmc6IDA7XHJcblx0XHRcdFx0XHRcdGhlaWdodDogMTAwJTtcclxuXHRcdFx0XHRcdFx0d2lkdGg6IDEwMCU7XHJcblx0XHRcdFx0XHRcdG92ZXJmbG93OiBoaWRkZW47XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHQubWVybWFpZCB7XHJcblx0XHRcdFx0XHRcdHZpc2liaWxpdHk6IGhpZGRlbjtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdC5tZXJtYWlkLnJlbmRlcmVkIHtcclxuXHRcdFx0XHRcdFx0dmlzaWJpbGl0eTogdmlzaWJsZTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdC5tZXJtYWlkLXdyYXBwZXIge1xyXG5cdFx0XHRcdFx0XHRoZWlnaHQ6IDEwMCU7XHJcblx0XHRcdFx0XHRcdHdpZHRoOiAxMDAlO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0Lnpvb20tY29udHJvbHMge1xyXG5cdFx0XHRcdFx0XHRwb3NpdGlvbjogYWJzb2x1dGU7XHJcblx0XHRcdFx0XHRcdHRvcDogOHB4O1xyXG5cdFx0XHRcdFx0XHRyaWdodDogOHB4O1xyXG5cdFx0XHRcdFx0XHRkaXNwbGF5OiBmbGV4O1xyXG5cdFx0XHRcdFx0XHRnYXA6IDJweDtcclxuXHRcdFx0XHRcdFx0ei1pbmRleDogMTAwO1xyXG5cdFx0XHRcdFx0XHRiYWNrZ3JvdW5kOiB2YXIoLS12c2NvZGUtZWRpdG9yV2lkZ2V0LWJhY2tncm91bmQpO1xyXG5cdFx0XHRcdFx0XHRib3JkZXI6IDFweCBzb2xpZCB2YXIoLS12c2NvZGUtZWRpdG9yV2lkZ2V0LWJvcmRlcik7XHJcblx0XHRcdFx0XHRcdGJvcmRlci1yYWRpdXM6IDZweDtcclxuXHRcdFx0XHRcdFx0cGFkZGluZzogM3B4O1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0Lnpvb20tY29udHJvbHMgYnV0dG9uIHtcclxuXHRcdFx0XHRcdFx0ZGlzcGxheTogZmxleDtcclxuXHRcdFx0XHRcdFx0YWxpZ24taXRlbXM6IGNlbnRlcjtcclxuXHRcdFx0XHRcdFx0anVzdGlmeS1jb250ZW50OiBjZW50ZXI7XHJcblx0XHRcdFx0XHRcdHdpZHRoOiAyNnB4O1xyXG5cdFx0XHRcdFx0XHRoZWlnaHQ6IDI2cHg7XHJcblx0XHRcdFx0XHRcdGJhY2tncm91bmQ6IHRyYW5zcGFyZW50O1xyXG5cdFx0XHRcdFx0XHRjb2xvcjogdmFyKC0tdnNjb2RlLWljb24tZm9yZWdyb3VuZCk7XHJcblx0XHRcdFx0XHRcdGJvcmRlcjogbm9uZTtcclxuXHRcdFx0XHRcdFx0Ym9yZGVyLXJhZGl1czogNHB4O1xyXG5cdFx0XHRcdFx0XHRjdXJzb3I6IHBvaW50ZXI7XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHQuem9vbS1jb250cm9scyBidXR0b246aG92ZXIge1xyXG5cdFx0XHRcdFx0XHRiYWNrZ3JvdW5kOiB2YXIoLS12c2NvZGUtdG9vbGJhci1ob3ZlckJhY2tncm91bmQpO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0Lnpvb20tY29udHJvbHMgYnV0dG9uLmFjdGl2ZSB7XHJcblx0XHRcdFx0XHRcdGJhY2tncm91bmQ6IHZhcigtLXZzY29kZS10b29sYmFyLWFjdGl2ZUJhY2tncm91bmQpO1xyXG5cdFx0XHRcdFx0XHRjb2xvcjogdmFyKC0tdnNjb2RlLWZvY3VzQm9yZGVyKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHQ8L3N0eWxlPlxyXG5cdFx0XHQ8L2hlYWQ+XHJcblx0XHRcdDxib2R5IGRhdGEtdnNjb2RlLWNvbnRleHQ9JyR7SlNPTi5zdHJpbmdpZnkoeyBwcmV2ZW50RGVmYXVsdENvbnRleHRNZW51SXRlbXM6IHRydWUsIG1lcm1haWRXZWJ2aWV3SWQ6IHRoaXMuZGlhZ3JhbUlkIH0pfScgZGF0YS12c2NvZGUtbWVybWFpZC13ZWJ2aWV3LWlkPVwiJHt0aGlzLmRpYWdyYW1JZH1cIj5cclxuXHRcdFx0XHQke3JlbmRlck1lcm1haWRDb25maWdTcGFuKCl9XHJcblx0XHRcdFx0PGRpdiBjbGFzcz1cInpvb20tY29udHJvbHNcIj5cclxuXHRcdFx0XHRcdDxidXR0b24gY2xhc3M9XCJwYW4tbW9kZS1idG5cIiB0aXRsZT1cIiR7dG9nZ2xlUGFuTW9kZUxhYmVsfVwiIGFyaWEtbGFiZWw9XCIke3RvZ2dsZVBhbk1vZGVMYWJlbH1cIiBhcmlhLXByZXNzZWQ9XCJmYWxzZVwiPjxpIGNsYXNzPVwiY29kaWNvbiBjb2RpY29uLW1vdmVcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48L2k+PC9idXR0b24+XHJcblx0XHRcdFx0XHQ8YnV0dG9uIGNsYXNzPVwiem9vbS1vdXQtYnRuXCIgdGl0bGU9XCIke3pvb21PdXRMYWJlbH1cIiBhcmlhLWxhYmVsPVwiJHt6b29tT3V0TGFiZWx9XCI+PGkgY2xhc3M9XCJjb2RpY29uIGNvZGljb24tem9vbS1vdXRcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48L2k+PC9idXR0b24+XHJcblx0XHRcdFx0XHQ8YnV0dG9uIGNsYXNzPVwiem9vbS1pbi1idG5cIiB0aXRsZT1cIiR7em9vbUluTGFiZWx9XCIgYXJpYS1sYWJlbD1cIiR7em9vbUluTGFiZWx9XCI+PGkgY2xhc3M9XCJjb2RpY29uIGNvZGljb24tem9vbS1pblwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjwvaT48L2J1dHRvbj5cclxuXHRcdFx0XHRcdDxidXR0b24gY2xhc3M9XCJ6b29tLXJlc2V0LWJ0blwiIHRpdGxlPVwiJHtyZXNldFBhblpvb21MYWJlbH1cIiBhcmlhLWxhYmVsPVwiJHtyZXNldFBhblpvb21MYWJlbH1cIj48aSBjbGFzcz1cImNvZGljb24gY29kaWNvbi1zY3JlZW4tbm9ybWFsXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PC9pPjwvYnV0dG9uPlxyXG5cdFx0XHRcdDwvZGl2PlxyXG5cdFx0XHRcdDxwcmUgY2xhc3M9XCJtZXJtYWlkXCI+XHJcblx0XHRcdFx0XHQke2VzY2FwZUh0bWxUZXh0KHRoaXMuX21lcm1haWRTb3VyY2UpfVxyXG5cdFx0XHRcdDwvcHJlPlxyXG5cdFx0XHRcdDxzY3JpcHQgdHlwZT1cIm1vZHVsZVwiIG5vbmNlPVwiJHtub25jZX1cIiBzcmM9XCIke3NjcmlwdFVyaX1cIj48L3NjcmlwdD5cclxuXHRcdFx0PC9ib2R5PlxyXG5cdFx0XHQ8L2h0bWw+YDtcclxuXHR9XHJcbn1cclxuXHJcblxyXG4vKipcclxuICogR2VuZXJhdGVzIGEgdW5pcXVlIElEIGZvciBhIGRpYWdyYW0gYmFzZWQgb24gaXRzIGNvbnRlbnQuXHJcbiAqIFRoaXMgZW5zdXJlcyB0aGUgc2FtZSBkaWFncmFtIGNvbnRlbnQgYWx3YXlzIGdldHMgdGhlIHNhbWUgSUQuXHJcbiAqL1xyXG5mdW5jdGlvbiBnZXRXZWJ2aWV3SWQoc291cmNlOiBzdHJpbmcpOiBzdHJpbmcge1xyXG5cdC8vIFNpbXBsZSBoYXNoIGZ1bmN0aW9uIGZvciBnZW5lcmF0aW5nIGEgY29udGVudC1iYXNlZCBJRFxyXG5cdGxldCBoYXNoID0gMDtcclxuXHRmb3IgKGxldCBpID0gMDsgaSA8IHNvdXJjZS5sZW5ndGg7IGkrKykge1xyXG5cdFx0Y29uc3QgY2hhciA9IHNvdXJjZS5jaGFyQ29kZUF0KGkpO1xyXG5cdFx0aGFzaCA9ICgoaGFzaCA8PCA1KSAtIGhhc2gpICsgY2hhcjtcclxuXHRcdGhhc2ggPSBoYXNoICYgaGFzaDsgLy8gQ29udmVydCB0byAzMi1iaXQgaW50ZWdlclxyXG5cdH1cclxuXHRyZXR1cm4gTWF0aC5hYnMoaGFzaCkudG9TdHJpbmcoMTYpO1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUlBLGFBQXdCO0FBQ3hCLGtCQUE2QjtBQUU3QixrQkFBK0I7QUFDL0IscUJBQTJCO0FBQzNCLG9CQUF3QztBQUVqQyxNQUFNLHdCQUF3QjtBQVU5QixNQUFNLDZCQUE2QiwwQkFBb0Q7QUFBQSxFQUk3RixZQUNrQixlQUNBLGlCQUNoQjtBQUNELFVBQU07QUFIVztBQUNBO0FBSmxCLHdCQUFpQixhQUFZLG9CQUFJLElBQTRCO0FBUTVELFNBQUssVUFBVSxPQUFPLE9BQU8sK0JBQStCLHVCQUF1QixJQUFJLENBQUM7QUFBQSxFQUN6RjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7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
