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
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate
});
module.exports = __toCommonJS(extension_exports);
var vscode = __toESM(require("vscode"));
var import_chatOutputRenderer = require("./chatOutputRenderer");
var import_editorManager = require("./editorManager");
var import_config = require("./markdownMermaid/config");
var import_markdownIt = require("./markdownMermaid/markdownIt");
var import_webviewManager = require("./webviewManager");
function activate(context) {
  const webviewManager = new import_webviewManager.MermaidWebviewManager();
  const editorManager = new import_editorManager.MermaidEditorManager(context.extensionUri, webviewManager);
  context.subscriptions.push(editorManager);
  context.subscriptions.push((0, import_chatOutputRenderer.registerChatSupport)(context, webviewManager, editorManager));
  context.subscriptions.push(
    vscode.commands.registerCommand("_mermaid-markdown.resetPanZoom", (ctx) => {
      webviewManager.resetPanZoom(ctx?.mermaidWebviewId);
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("_mermaid-markdown.copySource", (ctx) => {
      if (typeof ctx?.mermaidSource === "string") {
        void vscode.env.clipboard.writeText(ctx.mermaidSource);
        return;
      }
      const webviewInfo = ctx?.mermaidWebviewId ? webviewManager.getWebview(ctx.mermaidWebviewId) : webviewManager.activeWebview;
      if (webviewInfo) {
        void vscode.env.clipboard.writeText(webviewInfo.mermaidSource);
      }
    })
  );
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(`${import_config.configSection}.languages`)) {
      void vscode.commands.executeCommand("markdown.api.reloadPlugins");
    }
    if (e.affectsConfiguration(import_config.configSection) || e.affectsConfiguration("workbench.colorTheme")) {
      void vscode.commands.executeCommand("markdown.preview.refresh");
    }
  }));
  return {
    extendMarkdownIt(md) {
      (0, import_markdownIt.extendMarkdownItWithMermaid)(md, {
        languageIds: () => vscode.workspace.getConfiguration(import_config.configSection).get("languages", ["mermaid"])
      });
      md.use(import_config.injectMermaidConfig);
      return md;
    }
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXGV4dGVuc2lvbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcbmltcG9ydCAqIGFzIHZzY29kZSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyByZWdpc3RlckNoYXRTdXBwb3J0IH0gZnJvbSAnLi9jaGF0T3V0cHV0UmVuZGVyZXInO1xyXG5pbXBvcnQgeyBNZXJtYWlkRWRpdG9yTWFuYWdlciB9IGZyb20gJy4vZWRpdG9yTWFuYWdlcic7XHJcbmltcG9ydCB7IGNvbmZpZ1NlY3Rpb24sIGluamVjdE1lcm1haWRDb25maWcgfSBmcm9tICcuL21hcmtkb3duTWVybWFpZC9jb25maWcnO1xyXG5pbXBvcnQgeyBleHRlbmRNYXJrZG93bkl0V2l0aE1lcm1haWQgfSBmcm9tICcuL21hcmtkb3duTWVybWFpZC9tYXJrZG93bkl0JztcclxuaW1wb3J0IHsgTWVybWFpZENvbW1hbmRDb250ZXh0LCBNZXJtYWlkV2Vidmlld01hbmFnZXIgfSBmcm9tICcuL3dlYnZpZXdNYW5hZ2VyJztcclxuaW1wb3J0IHR5cGUgTWFya2Rvd25JdCBmcm9tICdtYXJrZG93bi1pdCc7XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gYWN0aXZhdGUoY29udGV4dDogdnNjb2RlLkV4dGVuc2lvbkNvbnRleHQpIHtcclxuXHRjb25zdCB3ZWJ2aWV3TWFuYWdlciA9IG5ldyBNZXJtYWlkV2Vidmlld01hbmFnZXIoKTtcclxuXHJcblx0Y29uc3QgZWRpdG9yTWFuYWdlciA9IG5ldyBNZXJtYWlkRWRpdG9yTWFuYWdlcihjb250ZXh0LmV4dGVuc2lvblVyaSwgd2Vidmlld01hbmFnZXIpO1xyXG5cdGNvbnRleHQuc3Vic2NyaXB0aW9ucy5wdXNoKGVkaXRvck1hbmFnZXIpO1xyXG5cclxuXHQvLyBSZWdpc3RlciBjaGF0IHN1cHBvcnRcclxuXHRjb250ZXh0LnN1YnNjcmlwdGlvbnMucHVzaChyZWdpc3RlckNoYXRTdXBwb3J0KGNvbnRleHQsIHdlYnZpZXdNYW5hZ2VyLCBlZGl0b3JNYW5hZ2VyKSk7XHJcblxyXG5cdC8vIFJlZ2lzdGVyIGNvbW1hbmRzXHJcblx0Y29udGV4dC5zdWJzY3JpcHRpb25zLnB1c2goXHJcblx0XHR2c2NvZGUuY29tbWFuZHMucmVnaXN0ZXJDb21tYW5kKCdfbWVybWFpZC1tYXJrZG93bi5yZXNldFBhblpvb20nLCAoY3R4PzogeyBtZXJtYWlkV2Vidmlld0lkPzogc3RyaW5nIH0pID0+IHtcclxuXHRcdFx0d2Vidmlld01hbmFnZXIucmVzZXRQYW5ab29tKGN0eD8ubWVybWFpZFdlYnZpZXdJZCk7XHJcblx0XHR9KVxyXG5cdCk7XHJcblxyXG5cdGNvbnRleHQuc3Vic2NyaXB0aW9ucy5wdXNoKFxyXG5cdFx0dnNjb2RlLmNvbW1hbmRzLnJlZ2lzdGVyQ29tbWFuZCgnX21lcm1haWQtbWFya2Rvd24uY29weVNvdXJjZScsIChjdHg/OiBNZXJtYWlkQ29tbWFuZENvbnRleHQpID0+IHtcclxuXHRcdFx0aWYgKHR5cGVvZiBjdHg/Lm1lcm1haWRTb3VyY2UgPT09ICdzdHJpbmcnKSB7XHJcblx0XHRcdFx0dm9pZCB2c2NvZGUuZW52LmNsaXBib2FyZC53cml0ZVRleHQoY3R4Lm1lcm1haWRTb3VyY2UpO1xyXG5cdFx0XHRcdHJldHVybjtcclxuXHRcdFx0fVxyXG5cclxuXHRcdFx0Y29uc3Qgd2Vidmlld0luZm8gPSBjdHg/Lm1lcm1haWRXZWJ2aWV3SWQgPyB3ZWJ2aWV3TWFuYWdlci5nZXRXZWJ2aWV3KGN0eC5tZXJtYWlkV2Vidmlld0lkKSA6IHdlYnZpZXdNYW5hZ2VyLmFjdGl2ZVdlYnZpZXc7XHJcblx0XHRcdGlmICh3ZWJ2aWV3SW5mbykge1xyXG5cdFx0XHRcdHZvaWQgdnNjb2RlLmVudi5jbGlwYm9hcmQud3JpdGVUZXh0KHdlYnZpZXdJbmZvLm1lcm1haWRTb3VyY2UpO1xyXG5cdFx0XHR9XHJcblx0XHR9KVxyXG5cdCk7XHJcblxyXG5cdGNvbnRleHQuc3Vic2NyaXB0aW9ucy5wdXNoKHZzY29kZS53b3Jrc3BhY2Uub25EaWRDaGFuZ2VDb25maWd1cmF0aW9uKGUgPT4ge1xyXG5cdFx0aWYgKGUuYWZmZWN0c0NvbmZpZ3VyYXRpb24oYCR7Y29uZmlnU2VjdGlvbn0ubGFuZ3VhZ2VzYCkpIHtcclxuXHRcdFx0dm9pZCB2c2NvZGUuY29tbWFuZHMuZXhlY3V0ZUNvbW1hbmQoJ21hcmtkb3duLmFwaS5yZWxvYWRQbHVnaW5zJyk7XHJcblx0XHR9XHJcblx0XHRpZiAoZS5hZmZlY3RzQ29uZmlndXJhdGlvbihjb25maWdTZWN0aW9uKSB8fCBlLmFmZmVjdHNDb25maWd1cmF0aW9uKCd3b3JrYmVuY2guY29sb3JUaGVtZScpKSB7XHJcblx0XHRcdHZvaWQgdnNjb2RlLmNvbW1hbmRzLmV4ZWN1dGVDb21tYW5kKCdtYXJrZG93bi5wcmV2aWV3LnJlZnJlc2gnKTtcclxuXHRcdH1cclxuXHR9KSk7XHJcblxyXG5cdHJldHVybiB7XHJcblx0XHRleHRlbmRNYXJrZG93bkl0KG1kOiBNYXJrZG93bkl0KSB7XHJcblx0XHRcdGV4dGVuZE1hcmtkb3duSXRXaXRoTWVybWFpZChtZCwge1xyXG5cdFx0XHRcdGxhbmd1YWdlSWRzOiAoKSA9PiB2c2NvZGUud29ya3NwYWNlLmdldENvbmZpZ3VyYXRpb24oY29uZmlnU2VjdGlvbikuZ2V0PHJlYWRvbmx5IHN0cmluZ1tdPignbGFuZ3VhZ2VzJywgWydtZXJtYWlkJ10pXHJcblx0XHRcdH0pO1xyXG5cdFx0XHRtZC51c2UoaW5qZWN0TWVybWFpZENvbmZpZyk7XHJcblx0XHRcdHJldHVybiBtZDtcclxuXHRcdH1cclxuXHR9O1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBSUEsYUFBd0I7QUFDeEIsZ0NBQW9DO0FBQ3BDLDJCQUFxQztBQUNyQyxvQkFBbUQ7QUFDbkQsd0JBQTRDO0FBQzVDLDRCQUE2RDtBQUd0RCxTQUFTLFNBQVMsU0FBa0M7QUFDMUQsUUFBTSxpQkFBaUIsSUFBSSw0Q0FBc0I7QUFFakQsUUFBTSxnQkFBZ0IsSUFBSSwwQ0FBcUIsUUFBUSxjQUFjLGNBQWM7QUFDbkYsVUFBUSxjQUFjLEtBQUssYUFBYTtBQUd4QyxVQUFRLGNBQWMsU0FBSywrQ0FBb0IsU0FBUyxnQkFBZ0IsYUFBYSxDQUFDO0FBR3RGLFVBQVEsY0FBYztBQUFBLElBQ3JCLE9BQU8sU0FBUyxnQkFBZ0Isa0NBQWtDLENBQUMsUUFBd0M7QUFDMUcscUJBQWUsYUFBYSxLQUFLLGdCQUFnQjtBQUFBLElBQ2xELENBQUM7QUFBQSxFQUNGO0FBRUEsVUFBUSxjQUFjO0FBQUEsSUFDckIsT0FBTyxTQUFTLGdCQUFnQixnQ0FBZ0MsQ0FBQyxRQUFnQztBQUNoRyxVQUFJLE9BQU8sS0FBSyxrQkFBa0IsVUFBVTtBQUMzQyxhQUFLLE9BQU8sSUFBSSxVQUFVLFVBQVUsSUFBSSxhQUFhO0FBQ3JEO0FBQUEsTUFDRDtBQUVBLFlBQU0sY0FBYyxLQUFLLG1CQUFtQixlQUFlLFdBQVcsSUFBSSxnQkFBZ0IsSUFBSSxlQUFlO0FBQzdHLFVBQUksYUFBYTtBQUNoQixhQUFLLE9BQU8sSUFBSSxVQUFVLFVBQVUsWUFBWSxhQUFhO0FBQUEsTUFDOUQ7QUFBQSxJQUNELENBQUM7QUFBQSxFQUNGO0FBRUEsVUFBUSxjQUFjLEtBQUssT0FBTyxVQUFVLHlCQUF5QixPQUFLO0FBQ3pFLFFBQUksRUFBRSxxQkFBcUIsR0FBRywyQkFBYSxZQUFZLEdBQUc7QUFDekQsV0FBSyxPQUFPLFNBQVMsZUFBZSw0QkFBNEI7QUFBQSxJQUNqRTtBQUNBLFFBQUksRUFBRSxxQkFBcUIsMkJBQWEsS0FBSyxFQUFFLHFCQUFxQixzQkFBc0IsR0FBRztBQUM1RixXQUFLLE9BQU8sU0FBUyxlQUFlLDBCQUEwQjtBQUFBLElBQy9EO0FBQUEsRUFDRCxDQUFDLENBQUM7QUFFRixTQUFPO0FBQUEsSUFDTixpQkFBaUIsSUFBZ0I7QUFDaEMseURBQTRCLElBQUk7QUFBQSxRQUMvQixhQUFhLE1BQU0sT0FBTyxVQUFVLGlCQUFpQiwyQkFBYSxFQUFFLElBQXVCLGFBQWEsQ0FBQyxTQUFTLENBQUM7QUFBQSxNQUNwSCxDQUFDO0FBQ0QsU0FBRyxJQUFJLGlDQUFtQjtBQUMxQixhQUFPO0FBQUEsSUFDUjtBQUFBLEVBQ0Q7QUFDRDsiLAogICJuYW1lcyI6IFtdCn0K
