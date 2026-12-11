"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var chatOutputRenderer_exports = {};
__export(chatOutputRenderer_exports, {
  registerChatSupport: () => registerChatSupport
});
module.exports = __toCommonJS(chatOutputRenderer_exports);
var vscode = __toESM(require("vscode"));
var import_html = require("./util/html");
var import_uuid = require("./util/uuid");
var import_dispose = require("./util/dispose");
var import_config = require("./markdownMermaid/config");
const mime = "text/vnd.mermaid";
const viewType = "vscode.mermaid-markdown-features.chatOutputItem";
class MermaidChatOutputRenderer {
  constructor(_extensionUri, _webviewManager) {
    this._extensionUri = _extensionUri;
    this._webviewManager = _webviewManager;
  }
  async renderChatOutput({ value }, chatOutputWebview, _ctx, _token) {
    const webview = chatOutputWebview.webview;
    const decoded = decodeMermaidData(value);
    const mermaidSource = decoded.source;
    const title = decoded.title;
    const webviewId = (0, import_uuid.generateUuid)();
    const disposables = [];
    disposables.push(this._webviewManager.registerWebview(webviewId, webview, mermaidSource, title, "chat"));
    disposables.push(webview.onDidReceiveMessage((message) => {
      if (message.type === "openInEditor") {
        void vscode.commands.executeCommand("_mermaid-markdown.openInEditor", { mermaidWebviewId: webviewId });
      }
    }));
    chatOutputWebview.onDidDispose(() => {
      (0, import_dispose.disposeAll)(disposables);
    });
    const mediaRoot = vscode.Uri.joinPath(this._extensionUri, "chat-webview-out");
    webview.options = {
      enableScripts: true,
      localResourceRoots: [mediaRoot]
    };
    const nonce = (0, import_uuid.generateUuid)();
    const mermaidScript = vscode.Uri.joinPath(mediaRoot, "index.js");
    const codiconsUri = webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, "codicon.css"));
    const openInEditorLabel = vscode.l10n.t("Open Diagram in Editor");
    webview.html = `
			<!DOCTYPE html>
			<html lang="en">

			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<title>Mermaid Diagram</title>
				<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'nonce-${nonce}'; style-src ${webview.cspSource} 'unsafe-inline'; font-src data:;" />
				<link rel="stylesheet" type="text/css" href="${codiconsUri}">

				<style>
					body {
						padding: 0;
					}
					.mermaid {
						visibility: hidden;
					}
					.mermaid.rendered {
						visibility: visible;
					}
					.open-in-editor-btn {
						position: absolute;
						top: 8px;
						right: 8px;
						display: flex;
						align-items: center;
						justify-content: center;
						width: 26px;
						height: 26px;
						background: var(--vscode-editorWidget-background);
						color: var(--vscode-icon-foreground);
						border: 1px solid var(--vscode-editorWidget-border);
						border-radius: 6px;
						cursor: pointer;
						z-index: 100;
						opacity: 0;
						transition: opacity 0.2s;
					}
					body:hover .open-in-editor-btn,
					.open-in-editor-btn:focus {
						opacity: 1;
					}
					.open-in-editor-btn:hover {
						opacity: 1;
						background: var(--vscode-toolbar-hoverBackground);
					}
				</style>
			</head>

			<body data-vscode-context='${JSON.stringify({ preventDefaultContextMenuItems: true, mermaidWebviewId: webviewId })}' data-vscode-mermaid-webview-id="${webviewId}">
				${(0, import_config.renderMermaidConfigSpan)()}
				<button class="open-in-editor-btn" title="${openInEditorLabel}" aria-label="${openInEditorLabel}"><i class="codicon codicon-open-preview" aria-hidden="true"></i></button>
				<pre class="mermaid">
					${(0, import_html.escapeHtmlText)(mermaidSource)}
				</pre>

				<script type="module" nonce="${nonce}" src="${webview.asWebviewUri(mermaidScript)}"></script>
			</body>
			</html>`;
  }
}
function registerChatSupport(context, webviewManager, editorManager) {
  const disposables = [];
  disposables.push(
    vscode.commands.registerCommand("_mermaid-markdown.openInEditor", (ctx) => {
      if (typeof ctx?.mermaidSource === "string") {
        editorManager.openPreview(ctx.mermaidSource, typeof ctx.title === "string" ? ctx.title : void 0);
        return;
      }
      const webviewInfo = ctx?.mermaidWebviewId ? webviewManager.getWebview(ctx.mermaidWebviewId) : webviewManager.activeWebview;
      if (webviewInfo) {
        editorManager.openPreview(webviewInfo.mermaidSource, webviewInfo.title);
      }
    })
  );
  disposables.push(
    vscode.lm.registerTool("renderMermaidDiagram", {
      invoke: async (options, _token) => {
        const sourceCode = options.input.markup;
        const title = options.input.title;
        return writeMermaidToolOutput(sourceCode, title);
      }
    })
  );
  const renderer = new MermaidChatOutputRenderer(context.extensionUri, webviewManager);
  disposables.push(vscode.chat.registerChatOutputRenderer(viewType, renderer));
  return vscode.Disposable.from(...disposables);
}
function writeMermaidToolOutput(sourceCode, title) {
  const fence = getFenceForContent(sourceCode);
  const result = new vscode.LanguageModelToolResult([
    new vscode.LanguageModelTextPart(`${fence}mermaid
${sourceCode}
${fence}`)
  ]);
  const data = JSON.stringify({ source: sourceCode, title });
  result.toolResultDetails2 = {
    mime,
    value: new TextEncoder().encode(data)
  };
  return result;
}
function getFenceForContent(content) {
  const backtickMatch = content.matchAll(/`+/g);
  if (!backtickMatch) {
    return "```";
  }
  const maxBackticks = Math.max(...Array.from(backtickMatch, (s) => s[0].length));
  return "`".repeat(Math.max(3, maxBackticks + 1));
}
function decodeMermaidData(value) {
  const text = new TextDecoder().decode(value);
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === "object" && typeof parsed.source === "string") {
      return { title: parsed.title, source: parsed.source };
    }
  } catch {
  }
  return { title: void 0, source: text };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  registerChatSupport
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXGNoYXRPdXRwdXRSZW5kZXJlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcbmltcG9ydCAqIGFzIHZzY29kZSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyBNZXJtYWlkRWRpdG9yTWFuYWdlciB9IGZyb20gJy4vZWRpdG9yTWFuYWdlcic7XHJcbmltcG9ydCB7IE1lcm1haWRDb21tYW5kQ29udGV4dCwgTWVybWFpZFdlYnZpZXdNYW5hZ2VyIH0gZnJvbSAnLi93ZWJ2aWV3TWFuYWdlcic7XHJcbmltcG9ydCB7IGVzY2FwZUh0bWxUZXh0IH0gZnJvbSAnLi91dGlsL2h0bWwnO1xyXG5pbXBvcnQgeyBnZW5lcmF0ZVV1aWQgfSBmcm9tICcuL3V0aWwvdXVpZCc7XHJcbmltcG9ydCB7IGRpc3Bvc2VBbGwgfSBmcm9tICcuL3V0aWwvZGlzcG9zZSc7XHJcbmltcG9ydCB7IHJlbmRlck1lcm1haWRDb25maWdTcGFuIH0gZnJvbSAnLi9tYXJrZG93bk1lcm1haWQvY29uZmlnJztcclxuXHJcbi8qKlxyXG4gKiBNaW1lIHR5cGUgdXNlZCB0byBpZGVudGlmeSBNZXJtYWlkIGRpYWdyYW0gZGF0YSBpbiBjaGF0IG91dHB1dC5cclxuICovXHJcbmNvbnN0IG1pbWUgPSAndGV4dC92bmQubWVybWFpZCc7XHJcblxyXG4vKipcclxuICogVmlldyB0eXBlIHRoYXQgdW5pcXVlbHkgaWRlbnRpZmllcyB0aGUgTWVybWFpZCBjaGF0IG91dHB1dCByZW5kZXJlci5cclxuICovXHJcbmNvbnN0IHZpZXdUeXBlID0gJ3ZzY29kZS5tZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzLmNoYXRPdXRwdXRJdGVtJztcclxuXHJcbmNsYXNzIE1lcm1haWRDaGF0T3V0cHV0UmVuZGVyZXIgaW1wbGVtZW50cyB2c2NvZGUuQ2hhdE91dHB1dFJlbmRlcmVyIHtcclxuXHJcblx0Y29uc3RydWN0b3IoXHJcblx0XHRwcml2YXRlIHJlYWRvbmx5IF9leHRlbnNpb25Vcmk6IHZzY29kZS5VcmksXHJcblx0XHRwcml2YXRlIHJlYWRvbmx5IF93ZWJ2aWV3TWFuYWdlcjogTWVybWFpZFdlYnZpZXdNYW5hZ2VyXHJcblx0KSB7IH1cclxuXHJcblx0YXN5bmMgcmVuZGVyQ2hhdE91dHB1dCh7IHZhbHVlIH06IHZzY29kZS5DaGF0T3V0cHV0RGF0YUl0ZW0sIGNoYXRPdXRwdXRXZWJ2aWV3OiB2c2NvZGUuQ2hhdE91dHB1dFdlYnZpZXcsIF9jdHg6IHVua25vd24sIF90b2tlbjogdnNjb2RlLkNhbmNlbGxhdGlvblRva2VuKTogUHJvbWlzZTx2b2lkPiB7XHJcblx0XHRjb25zdCB3ZWJ2aWV3ID0gY2hhdE91dHB1dFdlYnZpZXcud2VidmlldztcclxuXHRcdGNvbnN0IGRlY29kZWQgPSBkZWNvZGVNZXJtYWlkRGF0YSh2YWx1ZSk7XHJcblx0XHRjb25zdCBtZXJtYWlkU291cmNlID0gZGVjb2RlZC5zb3VyY2U7XHJcblx0XHRjb25zdCB0aXRsZSA9IGRlY29kZWQudGl0bGU7XHJcblxyXG5cdFx0Ly8gR2VuZXJhdGUgdW5pcXVlIElEIGZvciB0aGlzIHdlYnZpZXdcclxuXHRcdGNvbnN0IHdlYnZpZXdJZCA9IGdlbmVyYXRlVXVpZCgpO1xyXG5cclxuXHRcdGNvbnN0IGRpc3Bvc2FibGVzOiB2c2NvZGUuRGlzcG9zYWJsZVtdID0gW107XHJcblxyXG5cdFx0Ly8gUmVnaXN0ZXIgYW5kIHNldCBhcyBhY3RpdmVcclxuXHRcdGRpc3Bvc2FibGVzLnB1c2godGhpcy5fd2Vidmlld01hbmFnZXIucmVnaXN0ZXJXZWJ2aWV3KHdlYnZpZXdJZCwgd2VidmlldywgbWVybWFpZFNvdXJjZSwgdGl0bGUsICdjaGF0JykpO1xyXG5cclxuXHRcdC8vIExpc3RlbiBmb3IgbWVzc2FnZXMgZnJvbSB0aGUgd2Vidmlld1xyXG5cdFx0ZGlzcG9zYWJsZXMucHVzaCh3ZWJ2aWV3Lm9uRGlkUmVjZWl2ZU1lc3NhZ2UobWVzc2FnZSA9PiB7XHJcblx0XHRcdGlmIChtZXNzYWdlLnR5cGUgPT09ICdvcGVuSW5FZGl0b3InKSB7XHJcblx0XHRcdFx0dm9pZCB2c2NvZGUuY29tbWFuZHMuZXhlY3V0ZUNvbW1hbmQoJ19tZXJtYWlkLW1hcmtkb3duLm9wZW5JbkVkaXRvcicsIHsgbWVybWFpZFdlYnZpZXdJZDogd2Vidmlld0lkIH0pO1xyXG5cdFx0XHR9XHJcblx0XHR9KSk7XHJcblxyXG5cdFx0Ly8gRGlzcG9zZSByZXNvdXJjZXMgd2hlbiB3ZWJ2aWV3IGlzIGRpc3Bvc2VkXHJcblx0XHRjaGF0T3V0cHV0V2Vidmlldy5vbkRpZERpc3Bvc2UoKCkgPT4ge1xyXG5cdFx0XHRkaXNwb3NlQWxsKGRpc3Bvc2FibGVzKTtcclxuXHRcdH0pO1xyXG5cclxuXHRcdC8vIFNldCB0aGUgb3B0aW9ucyBmb3IgdGhlIHdlYnZpZXdcclxuXHRcdGNvbnN0IG1lZGlhUm9vdCA9IHZzY29kZS5Vcmkuam9pblBhdGgodGhpcy5fZXh0ZW5zaW9uVXJpLCAnY2hhdC13ZWJ2aWV3LW91dCcpO1xyXG5cdFx0d2Vidmlldy5vcHRpb25zID0ge1xyXG5cdFx0XHRlbmFibGVTY3JpcHRzOiB0cnVlLFxyXG5cdFx0XHRsb2NhbFJlc291cmNlUm9vdHM6IFttZWRpYVJvb3RdLFxyXG5cdFx0fTtcclxuXHJcblx0XHQvLyBTZXQgdGhlIEhUTUwgY29udGVudCBmb3IgdGhlIHdlYnZpZXdcclxuXHRcdGNvbnN0IG5vbmNlID0gZ2VuZXJhdGVVdWlkKCk7XHJcblx0XHRjb25zdCBtZXJtYWlkU2NyaXB0ID0gdnNjb2RlLlVyaS5qb2luUGF0aChtZWRpYVJvb3QsICdpbmRleC5qcycpO1xyXG5cdFx0Y29uc3QgY29kaWNvbnNVcmkgPSB3ZWJ2aWV3LmFzV2Vidmlld1VyaSh2c2NvZGUuVXJpLmpvaW5QYXRoKG1lZGlhUm9vdCwgJ2NvZGljb24uY3NzJykpO1xyXG5cdFx0Y29uc3Qgb3BlbkluRWRpdG9yTGFiZWwgPSB2c2NvZGUubDEwbi50KCdPcGVuIERpYWdyYW0gaW4gRWRpdG9yJyk7XHJcblxyXG5cdFx0d2Vidmlldy5odG1sID0gYFxyXG5cdFx0XHQ8IURPQ1RZUEUgaHRtbD5cclxuXHRcdFx0PGh0bWwgbGFuZz1cImVuXCI+XHJcblxyXG5cdFx0XHQ8aGVhZD5cclxuXHRcdFx0XHQ8bWV0YSBjaGFyc2V0PVwiVVRGLThcIj5cclxuXHRcdFx0XHQ8bWV0YSBuYW1lPVwidmlld3BvcnRcIiBjb250ZW50PVwid2lkdGg9ZGV2aWNlLXdpZHRoLCBpbml0aWFsLXNjYWxlPTEuMFwiPlxyXG5cdFx0XHRcdDx0aXRsZT5NZXJtYWlkIERpYWdyYW08L3RpdGxlPlxyXG5cdFx0XHRcdDxtZXRhIGh0dHAtZXF1aXY9XCJDb250ZW50LVNlY3VyaXR5LVBvbGljeVwiIGNvbnRlbnQ9XCJkZWZhdWx0LXNyYyAnbm9uZSc7IGltZy1zcmMgZGF0YTo7IHNjcmlwdC1zcmMgJ25vbmNlLSR7bm9uY2V9Jzsgc3R5bGUtc3JjICR7d2Vidmlldy5jc3BTb3VyY2V9ICd1bnNhZmUtaW5saW5lJzsgZm9udC1zcmMgZGF0YTo7XCIgLz5cclxuXHRcdFx0XHQ8bGluayByZWw9XCJzdHlsZXNoZWV0XCIgdHlwZT1cInRleHQvY3NzXCIgaHJlZj1cIiR7Y29kaWNvbnNVcml9XCI+XHJcblxyXG5cdFx0XHRcdDxzdHlsZT5cclxuXHRcdFx0XHRcdGJvZHkge1xyXG5cdFx0XHRcdFx0XHRwYWRkaW5nOiAwO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0Lm1lcm1haWQge1xyXG5cdFx0XHRcdFx0XHR2aXNpYmlsaXR5OiBoaWRkZW47XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHQubWVybWFpZC5yZW5kZXJlZCB7XHJcblx0XHRcdFx0XHRcdHZpc2liaWxpdHk6IHZpc2libGU7XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHQub3Blbi1pbi1lZGl0b3ItYnRuIHtcclxuXHRcdFx0XHRcdFx0cG9zaXRpb246IGFic29sdXRlO1xyXG5cdFx0XHRcdFx0XHR0b3A6IDhweDtcclxuXHRcdFx0XHRcdFx0cmlnaHQ6IDhweDtcclxuXHRcdFx0XHRcdFx0ZGlzcGxheTogZmxleDtcclxuXHRcdFx0XHRcdFx0YWxpZ24taXRlbXM6IGNlbnRlcjtcclxuXHRcdFx0XHRcdFx0anVzdGlmeS1jb250ZW50OiBjZW50ZXI7XHJcblx0XHRcdFx0XHRcdHdpZHRoOiAyNnB4O1xyXG5cdFx0XHRcdFx0XHRoZWlnaHQ6IDI2cHg7XHJcblx0XHRcdFx0XHRcdGJhY2tncm91bmQ6IHZhcigtLXZzY29kZS1lZGl0b3JXaWRnZXQtYmFja2dyb3VuZCk7XHJcblx0XHRcdFx0XHRcdGNvbG9yOiB2YXIoLS12c2NvZGUtaWNvbi1mb3JlZ3JvdW5kKTtcclxuXHRcdFx0XHRcdFx0Ym9yZGVyOiAxcHggc29saWQgdmFyKC0tdnNjb2RlLWVkaXRvcldpZGdldC1ib3JkZXIpO1xyXG5cdFx0XHRcdFx0XHRib3JkZXItcmFkaXVzOiA2cHg7XHJcblx0XHRcdFx0XHRcdGN1cnNvcjogcG9pbnRlcjtcclxuXHRcdFx0XHRcdFx0ei1pbmRleDogMTAwO1xyXG5cdFx0XHRcdFx0XHRvcGFjaXR5OiAwO1xyXG5cdFx0XHRcdFx0XHR0cmFuc2l0aW9uOiBvcGFjaXR5IDAuMnM7XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHRib2R5OmhvdmVyIC5vcGVuLWluLWVkaXRvci1idG4sXHJcblx0XHRcdFx0XHQub3Blbi1pbi1lZGl0b3ItYnRuOmZvY3VzIHtcclxuXHRcdFx0XHRcdFx0b3BhY2l0eTogMTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdC5vcGVuLWluLWVkaXRvci1idG46aG92ZXIge1xyXG5cdFx0XHRcdFx0XHRvcGFjaXR5OiAxO1xyXG5cdFx0XHRcdFx0XHRiYWNrZ3JvdW5kOiB2YXIoLS12c2NvZGUtdG9vbGJhci1ob3ZlckJhY2tncm91bmQpO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdDwvc3R5bGU+XHJcblx0XHRcdDwvaGVhZD5cclxuXHJcblx0XHRcdDxib2R5IGRhdGEtdnNjb2RlLWNvbnRleHQ9JyR7SlNPTi5zdHJpbmdpZnkoeyBwcmV2ZW50RGVmYXVsdENvbnRleHRNZW51SXRlbXM6IHRydWUsIG1lcm1haWRXZWJ2aWV3SWQ6IHdlYnZpZXdJZCB9KX0nIGRhdGEtdnNjb2RlLW1lcm1haWQtd2Vidmlldy1pZD1cIiR7d2Vidmlld0lkfVwiPlxyXG5cdFx0XHRcdCR7cmVuZGVyTWVybWFpZENvbmZpZ1NwYW4oKX1cclxuXHRcdFx0XHQ8YnV0dG9uIGNsYXNzPVwib3Blbi1pbi1lZGl0b3ItYnRuXCIgdGl0bGU9XCIke29wZW5JbkVkaXRvckxhYmVsfVwiIGFyaWEtbGFiZWw9XCIke29wZW5JbkVkaXRvckxhYmVsfVwiPjxpIGNsYXNzPVwiY29kaWNvbiBjb2RpY29uLW9wZW4tcHJldmlld1wiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjwvaT48L2J1dHRvbj5cclxuXHRcdFx0XHQ8cHJlIGNsYXNzPVwibWVybWFpZFwiPlxyXG5cdFx0XHRcdFx0JHtlc2NhcGVIdG1sVGV4dChtZXJtYWlkU291cmNlKX1cclxuXHRcdFx0XHQ8L3ByZT5cclxuXHJcblx0XHRcdFx0PHNjcmlwdCB0eXBlPVwibW9kdWxlXCIgbm9uY2U9XCIke25vbmNlfVwiIHNyYz1cIiR7d2Vidmlldy5hc1dlYnZpZXdVcmkobWVybWFpZFNjcmlwdCl9XCI+PC9zY3JpcHQ+XHJcblx0XHRcdDwvYm9keT5cclxuXHRcdFx0PC9odG1sPmA7XHJcblx0fVxyXG59XHJcblxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQ2hhdFN1cHBvcnQoXHJcblx0Y29udGV4dDogdnNjb2RlLkV4dGVuc2lvbkNvbnRleHQsXHJcblx0d2Vidmlld01hbmFnZXI6IE1lcm1haWRXZWJ2aWV3TWFuYWdlcixcclxuXHRlZGl0b3JNYW5hZ2VyOiBNZXJtYWlkRWRpdG9yTWFuYWdlclxyXG4pOiB2c2NvZGUuRGlzcG9zYWJsZSB7XHJcblx0Y29uc3QgZGlzcG9zYWJsZXM6IHZzY29kZS5EaXNwb3NhYmxlW10gPSBbXTtcclxuXHJcblx0ZGlzcG9zYWJsZXMucHVzaChcclxuXHRcdHZzY29kZS5jb21tYW5kcy5yZWdpc3RlckNvbW1hbmQoJ19tZXJtYWlkLW1hcmtkb3duLm9wZW5JbkVkaXRvcicsIChjdHg/OiBNZXJtYWlkQ29tbWFuZENvbnRleHQpID0+IHtcclxuXHRcdFx0aWYgKHR5cGVvZiBjdHg/Lm1lcm1haWRTb3VyY2UgPT09ICdzdHJpbmcnKSB7XHJcblx0XHRcdFx0ZWRpdG9yTWFuYWdlci5vcGVuUHJldmlldyhjdHgubWVybWFpZFNvdXJjZSwgdHlwZW9mIGN0eC50aXRsZSA9PT0gJ3N0cmluZycgPyBjdHgudGl0bGUgOiB1bmRlZmluZWQpO1xyXG5cdFx0XHRcdHJldHVybjtcclxuXHRcdFx0fVxyXG5cclxuXHRcdFx0Y29uc3Qgd2Vidmlld0luZm8gPSBjdHg/Lm1lcm1haWRXZWJ2aWV3SWQgPyB3ZWJ2aWV3TWFuYWdlci5nZXRXZWJ2aWV3KGN0eC5tZXJtYWlkV2Vidmlld0lkKSA6IHdlYnZpZXdNYW5hZ2VyLmFjdGl2ZVdlYnZpZXc7XHJcblx0XHRcdGlmICh3ZWJ2aWV3SW5mbykge1xyXG5cdFx0XHRcdGVkaXRvck1hbmFnZXIub3BlblByZXZpZXcod2Vidmlld0luZm8ubWVybWFpZFNvdXJjZSwgd2Vidmlld0luZm8udGl0bGUpO1xyXG5cdFx0XHR9XHJcblx0XHR9KVxyXG5cdCk7XHJcblxyXG5cdC8vIFJlZ2lzdGVyIGxtIHRvb2xzXHJcblx0ZGlzcG9zYWJsZXMucHVzaChcclxuXHRcdHZzY29kZS5sbS5yZWdpc3RlclRvb2w8eyBtYXJrdXA6IHN0cmluZzsgdGl0bGU/OiBzdHJpbmcgfT4oJ3JlbmRlck1lcm1haWREaWFncmFtJywge1xyXG5cdFx0XHRpbnZva2U6IGFzeW5jIChvcHRpb25zLCBfdG9rZW4pID0+IHtcclxuXHRcdFx0XHRjb25zdCBzb3VyY2VDb2RlID0gb3B0aW9ucy5pbnB1dC5tYXJrdXA7XHJcblx0XHRcdFx0Y29uc3QgdGl0bGUgPSBvcHRpb25zLmlucHV0LnRpdGxlO1xyXG5cdFx0XHRcdHJldHVybiB3cml0ZU1lcm1haWRUb29sT3V0cHV0KHNvdXJjZUNvZGUsIHRpdGxlKTtcclxuXHRcdFx0fSxcclxuXHRcdH0pXHJcblx0KTtcclxuXHJcblx0Ly8gUmVnaXN0ZXIgdGhlIGNoYXQgb3V0cHV0IHJlbmRlcmVyIGZvciBNZXJtYWlkIGRpYWdyYW1zLlxyXG5cdC8vIFRoaXMgd2lsbCBiZSBpbnZva2VkIHdpdGggdGhlIGRhdGEgZ2VuZXJhdGVkIGJ5IHRoZSB0b29scy5cclxuXHQvLyBJdCBjYW4gYWxzbyBiZSBpbnZva2VkIHdoZW4gcmVuZGVyaW5nIG9sZCBNZXJtYWlkIGRpYWdyYW1zIGluIHRoZSBjaGF0IGhpc3RvcnkuXHJcblx0Y29uc3QgcmVuZGVyZXIgPSBuZXcgTWVybWFpZENoYXRPdXRwdXRSZW5kZXJlcihjb250ZXh0LmV4dGVuc2lvblVyaSwgd2Vidmlld01hbmFnZXIpO1xyXG5cdGRpc3Bvc2FibGVzLnB1c2godnNjb2RlLmNoYXQucmVnaXN0ZXJDaGF0T3V0cHV0UmVuZGVyZXIodmlld1R5cGUsIHJlbmRlcmVyKSk7XHJcblxyXG5cdHJldHVybiB2c2NvZGUuRGlzcG9zYWJsZS5mcm9tKC4uLmRpc3Bvc2FibGVzKTtcclxufVxyXG5cclxuZnVuY3Rpb24gd3JpdGVNZXJtYWlkVG9vbE91dHB1dChzb3VyY2VDb2RlOiBzdHJpbmcsIHRpdGxlOiBzdHJpbmcgfCB1bmRlZmluZWQpOiB2c2NvZGUuTGFuZ3VhZ2VNb2RlbFRvb2xSZXN1bHQge1xyXG5cdC8vIEV4cG9zZSB0aGUgc291cmNlIGNvZGUgYXMgYSBtYXJrZG93biBtZXJtYWlkIGNvZGUgYmxvY2tcclxuXHRjb25zdCBmZW5jZSA9IGdldEZlbmNlRm9yQ29udGVudChzb3VyY2VDb2RlKTtcclxuXHRjb25zdCByZXN1bHQgPSBuZXcgdnNjb2RlLkxhbmd1YWdlTW9kZWxUb29sUmVzdWx0KFtcclxuXHRcdG5ldyB2c2NvZGUuTGFuZ3VhZ2VNb2RlbFRleHRQYXJ0KGAke2ZlbmNlfW1lcm1haWRcXG4ke3NvdXJjZUNvZGV9XFxuJHtmZW5jZX1gKVxyXG5cdF0pO1xyXG5cclxuXHQvLyBBbmQgc3RvcmUgY3VzdG9tIGRhdGEgaW4gdGhlIHRvb2wgcmVzdWx0IGRldGFpbHMgdG8gaW5kaWNhdGUgdGhhdCBhIGN1c3RvbSByZW5kZXJlciBzaG91bGQgYmUgdXNlZCBmb3IgaXQuXHJcblx0Ly8gRW5jb2RlIHNvdXJjZSBhbmQgb3B0aW9uYWwgdGl0bGUgYXMgSlNPTi5cclxuXHRjb25zdCBkYXRhID0gSlNPTi5zdHJpbmdpZnkoeyBzb3VyY2U6IHNvdXJjZUNvZGUsIHRpdGxlIH0pO1xyXG5cdC8vIEFkZCBjYXN0IHRvIHVzZSBwcm9wb3NlZCBBUElcclxuXHQocmVzdWx0IGFzIHZzY29kZS5FeHRlbmRlZExhbmd1YWdlTW9kZWxUb29sUmVzdWx0MikudG9vbFJlc3VsdERldGFpbHMyID0ge1xyXG5cdFx0bWltZSxcclxuXHRcdHZhbHVlOiBuZXcgVGV4dEVuY29kZXIoKS5lbmNvZGUoZGF0YSksXHJcblx0fTtcclxuXHJcblx0cmV0dXJuIHJlc3VsdDtcclxufVxyXG5cclxuZnVuY3Rpb24gZ2V0RmVuY2VGb3JDb250ZW50KGNvbnRlbnQ6IHN0cmluZyk6IHN0cmluZyB7XHJcblx0Y29uc3QgYmFja3RpY2tNYXRjaCA9IGNvbnRlbnQubWF0Y2hBbGwoL2ArL2cpO1xyXG5cdGlmICghYmFja3RpY2tNYXRjaCkge1xyXG5cdFx0cmV0dXJuICdgYGAnO1xyXG5cdH1cclxuXHJcblx0Y29uc3QgbWF4QmFja3RpY2tzID0gTWF0aC5tYXgoLi4uQXJyYXkuZnJvbShiYWNrdGlja01hdGNoLCBzID0+IHNbMF0ubGVuZ3RoKSk7XHJcblx0cmV0dXJuICdgJy5yZXBlYXQoTWF0aC5tYXgoMywgbWF4QmFja3RpY2tzICsgMSkpO1xyXG59XHJcblxyXG5pbnRlcmZhY2UgTWVybWFpZERhdGEge1xyXG5cdHJlYWRvbmx5IHRpdGxlOiBzdHJpbmcgfCB1bmRlZmluZWQ7XHJcblx0cmVhZG9ubHkgc291cmNlOiBzdHJpbmc7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIGRlY29kZU1lcm1haWREYXRhKHZhbHVlOiBVaW50OEFycmF5KTogTWVybWFpZERhdGEge1xyXG5cdGNvbnN0IHRleHQgPSBuZXcgVGV4dERlY29kZXIoKS5kZWNvZGUodmFsdWUpO1xyXG5cclxuXHQvLyBUcnkgdG8gcGFyc2UgYXMgSlNPTiAobmV3IGZvcm1hdCB3aXRoIHRpdGxlKSwgZmFsbCBiYWNrIHRvIHBsYWluIHRleHQgKGxlZ2FjeSBmb3JtYXQpXHJcblx0dHJ5IHtcclxuXHRcdGNvbnN0IHBhcnNlZCA9IEpTT04ucGFyc2UodGV4dCk7XHJcblx0XHRpZiAodHlwZW9mIHBhcnNlZCA9PT0gJ29iamVjdCcgJiYgdHlwZW9mIHBhcnNlZC5zb3VyY2UgPT09ICdzdHJpbmcnKSB7XHJcblx0XHRcdHJldHVybiB7IHRpdGxlOiBwYXJzZWQudGl0bGUsIHNvdXJjZTogcGFyc2VkLnNvdXJjZSB9O1xyXG5cdFx0fVxyXG5cdH0gY2F0Y2gge1xyXG5cdFx0Ly8gTm90IEpTT04sIHRyZWF0IGFzIGxlZ2FjeSBwbGFpbiB0ZXh0IGZvcm1hdFxyXG5cdH1cclxuXHJcblx0cmV0dXJuIHsgdGl0bGU6IHVuZGVmaW5lZCwgc291cmNlOiB0ZXh0IH07XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFJQSxhQUF3QjtBQUd4QixrQkFBK0I7QUFDL0Isa0JBQTZCO0FBQzdCLHFCQUEyQjtBQUMzQixvQkFBd0M7QUFLeEMsTUFBTSxPQUFPO0FBS2IsTUFBTSxXQUFXO0FBRWpCLE1BQU0sMEJBQStEO0FBQUEsRUFFcEUsWUFDa0IsZUFDQSxpQkFDaEI7QUFGZ0I7QUFDQTtBQUFBLEVBQ2Q7QUFBQSxFQUVKLE1BQU0saUJBQWlCLEVBQUUsTUFBTSxHQUE4QixtQkFBNkMsTUFBZSxRQUFpRDtBQUN6SyxVQUFNLFVBQVUsa0JBQWtCO0FBQ2xDLFVBQU0sVUFBVSxrQkFBa0IsS0FBSztBQUN2QyxVQUFNLGdCQUFnQixRQUFRO0FBQzlCLFVBQU0sUUFBUSxRQUFRO0FBR3RCLFVBQU0sZ0JBQVksMEJBQWE7QUFFL0IsVUFBTSxjQUFtQyxDQUFDO0FBRzFDLGdCQUFZLEtBQUssS0FBSyxnQkFBZ0IsZ0JBQWdCLFdBQVcsU0FBUyxlQUFlLE9BQU8sTUFBTSxDQUFDO0FBR3ZHLGdCQUFZLEtBQUssUUFBUSxvQkFBb0IsYUFBVztBQUN2RCxVQUFJLFFBQVEsU0FBUyxnQkFBZ0I7QUFDcEMsYUFBSyxPQUFPLFNBQVMsZUFBZSxrQ0FBa0MsRUFBRSxrQkFBa0IsVUFBVSxDQUFDO0FBQUEsTUFDdEc7QUFBQSxJQUNELENBQUMsQ0FBQztBQUdGLHNCQUFrQixhQUFhLE1BQU07QUFDcEMscUNBQVcsV0FBVztBQUFBLElBQ3ZCLENBQUM7QUFHRCxVQUFNLFlBQVksT0FBTyxJQUFJLFNBQVMsS0FBSyxlQUFlLGtCQUFrQjtBQUM1RSxZQUFRLFVBQVU7QUFBQSxNQUNqQixlQUFlO0FBQUEsTUFDZixvQkFBb0IsQ0FBQyxTQUFTO0FBQUEsSUFDL0I7QUFHQSxVQUFNLFlBQVEsMEJBQWE7QUFDM0IsVUFBTSxnQkFBZ0IsT0FBTyxJQUFJLFNBQVMsV0FBVyxVQUFVO0FBQy9ELFVBQU0sY0FBYyxRQUFRLGFBQWEsT0FBTyxJQUFJLFNBQVMsV0FBVyxhQUFhLENBQUM7QUFDdEYsVUFBTSxvQkFBb0IsT0FBTyxLQUFLLEVBQUUsd0JBQXdCO0FBRWhFLFlBQVEsT0FBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsK0dBUThGLEtBQUssZ0JBQWdCLFFBQVEsU0FBUztBQUFBLG1EQUNsRyxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxnQ0F5QzlCLEtBQUssVUFBVSxFQUFFLGdDQUFnQyxNQUFNLGtCQUFrQixVQUFVLENBQUMsQ0FBQyxxQ0FBcUMsU0FBUztBQUFBLFVBQzdKLHVDQUF3QixDQUFDO0FBQUEsZ0RBQ2lCLGlCQUFpQixpQkFBaUIsaUJBQWlCO0FBQUE7QUFBQSxXQUU1Riw0QkFBZSxhQUFhLENBQUM7QUFBQTtBQUFBO0FBQUEsbUNBR0QsS0FBSyxVQUFVLFFBQVEsYUFBYSxhQUFhLENBQUM7QUFBQTtBQUFBO0FBQUEsRUFHcEY7QUFDRDtBQUdPLFNBQVMsb0JBQ2YsU0FDQSxnQkFDQSxlQUNvQjtBQUNwQixRQUFNLGNBQW1DLENBQUM7QUFFMUMsY0FBWTtBQUFBLElBQ1gsT0FBTyxTQUFTLGdCQUFnQixrQ0FBa0MsQ0FBQyxRQUFnQztBQUNsRyxVQUFJLE9BQU8sS0FBSyxrQkFBa0IsVUFBVTtBQUMzQyxzQkFBYyxZQUFZLElBQUksZUFBZSxPQUFPLElBQUksVUFBVSxXQUFXLElBQUksUUFBUSxNQUFTO0FBQ2xHO0FBQUEsTUFDRDtBQUVBLFlBQU0sY0FBYyxLQUFLLG1CQUFtQixlQUFlLFdBQVcsSUFBSSxnQkFBZ0IsSUFBSSxlQUFlO0FBQzdHLFVBQUksYUFBYTtBQUNoQixzQkFBYyxZQUFZLFlBQVksZUFBZSxZQUFZLEtBQUs7QUFBQSxNQUN2RTtBQUFBLElBQ0QsQ0FBQztBQUFBLEVBQ0Y7QUFHQSxjQUFZO0FBQUEsSUFDWCxPQUFPLEdBQUcsYUFBaUQsd0JBQXdCO0FBQUEsTUFDbEYsUUFBUSxPQUFPLFNBQVMsV0FBVztBQUNsQyxjQUFNLGFBQWEsUUFBUSxNQUFNO0FBQ2pDLGNBQU0sUUFBUSxRQUFRLE1BQU07QUFDNUIsZUFBTyx1QkFBdUIsWUFBWSxLQUFLO0FBQUEsTUFDaEQ7QUFBQSxJQUNELENBQUM7QUFBQSxFQUNGO0FBS0EsUUFBTSxXQUFXLElBQUksMEJBQTBCLFFBQVEsY0FBYyxjQUFjO0FBQ25GLGNBQVksS0FBSyxPQUFPLEtBQUssMkJBQTJCLFVBQVUsUUFBUSxDQUFDO0FBRTNFLFNBQU8sT0FBTyxXQUFXLEtBQUssR0FBRyxXQUFXO0FBQzdDO0FBRUEsU0FBUyx1QkFBdUIsWUFBb0IsT0FBMkQ7QUFFOUcsUUFBTSxRQUFRLG1CQUFtQixVQUFVO0FBQzNDLFFBQU0sU0FBUyxJQUFJLE9BQU8sd0JBQXdCO0FBQUEsSUFDakQsSUFBSSxPQUFPLHNCQUFzQixHQUFHLEtBQUs7QUFBQSxFQUFZLFVBQVU7QUFBQSxFQUFLLEtBQUssRUFBRTtBQUFBLEVBQzVFLENBQUM7QUFJRCxRQUFNLE9BQU8sS0FBSyxVQUFVLEVBQUUsUUFBUSxZQUFZLE1BQU0sQ0FBQztBQUV6RCxFQUFDLE9BQW1ELHFCQUFxQjtBQUFBLElBQ3hFO0FBQUEsSUFDQSxPQUFPLElBQUksWUFBWSxFQUFFLE9BQU8sSUFBSTtBQUFBLEVBQ3JDO0FBRUEsU0FBTztBQUNSO0FBRUEsU0FBUyxtQkFBbUIsU0FBeUI7QUFDcEQsUUFBTSxnQkFBZ0IsUUFBUSxTQUFTLEtBQUs7QUFDNUMsTUFBSSxDQUFDLGVBQWU7QUFDbkIsV0FBTztBQUFBLEVBQ1I7QUFFQSxRQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsTUFBTSxLQUFLLGVBQWUsT0FBSyxFQUFFLENBQUMsRUFBRSxNQUFNLENBQUM7QUFDNUUsU0FBTyxJQUFJLE9BQU8sS0FBSyxJQUFJLEdBQUcsZUFBZSxDQUFDLENBQUM7QUFDaEQ7QUFPQSxTQUFTLGtCQUFrQixPQUFnQztBQUMxRCxRQUFNLE9BQU8sSUFBSSxZQUFZLEVBQUUsT0FBTyxLQUFLO0FBRzNDLE1BQUk7QUFDSCxVQUFNLFNBQVMsS0FBSyxNQUFNLElBQUk7QUFDOUIsUUFBSSxPQUFPLFdBQVcsWUFBWSxPQUFPLE9BQU8sV0FBVyxVQUFVO0FBQ3BFLGFBQU8sRUFBRSxPQUFPLE9BQU8sT0FBTyxRQUFRLE9BQU8sT0FBTztBQUFBLElBQ3JEO0FBQUEsRUFDRCxRQUFRO0FBQUEsRUFFUjtBQUVBLFNBQU8sRUFBRSxPQUFPLFFBQVcsUUFBUSxLQUFLO0FBQ3pDOyIsCiAgIm5hbWVzIjogW10KfQo=
