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
const markdownMathSetting = "markdown.math";
function activate(context) {
  function isEnabled() {
    const config = vscode.workspace.getConfiguration("markdown");
    return config.get("math.enabled", true);
  }
  function getMacros() {
    const config = vscode.workspace.getConfiguration("markdown");
    return config.get("math.macros", {});
  }
  vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(markdownMathSetting)) {
      vscode.commands.executeCommand("markdown.api.reloadPlugins");
    }
  }, void 0, context.subscriptions);
  return {
    extendMarkdownIt(md) {
      if (isEnabled()) {
        const katex = require("@vscode/markdown-it-katex").default;
        const settingsMacros = getMacros();
        const options = {
          enableFencedBlocks: true,
          globalGroup: true,
          macros: { ...settingsMacros }
        };
        md.core.ruler.push("reset-katex-macros", () => {
          options.macros = { ...settingsMacros };
        });
        return md.use(katex, options);
      }
      return md;
    }
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtYXJrZG93bi1tYXRoXFxzcmNcXGV4dGVuc2lvbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcbmltcG9ydCAqIGFzIHZzY29kZSBmcm9tICd2c2NvZGUnO1xyXG5cclxuZGVjbGFyZSBmdW5jdGlvbiByZXF1aXJlKHBhdGg6IHN0cmluZyk6IGFueTtcclxuXHJcbmNvbnN0IG1hcmtkb3duTWF0aFNldHRpbmcgPSAnbWFya2Rvd24ubWF0aCc7XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gYWN0aXZhdGUoY29udGV4dDogdnNjb2RlLkV4dGVuc2lvbkNvbnRleHQpIHtcclxuXHRmdW5jdGlvbiBpc0VuYWJsZWQoKTogYm9vbGVhbiB7XHJcblx0XHRjb25zdCBjb25maWcgPSB2c2NvZGUud29ya3NwYWNlLmdldENvbmZpZ3VyYXRpb24oJ21hcmtkb3duJyk7XHJcblx0XHRyZXR1cm4gY29uZmlnLmdldDxib29sZWFuPignbWF0aC5lbmFibGVkJywgdHJ1ZSk7XHJcblx0fVxyXG5cclxuXHRmdW5jdGlvbiBnZXRNYWNyb3MoKTogeyBba2V5OiBzdHJpbmddOiBzdHJpbmcgfSB7XHJcblx0XHRjb25zdCBjb25maWcgPSB2c2NvZGUud29ya3NwYWNlLmdldENvbmZpZ3VyYXRpb24oJ21hcmtkb3duJyk7XHJcblx0XHRyZXR1cm4gY29uZmlnLmdldDx7IFtrZXk6IHN0cmluZ106IHN0cmluZyB9PignbWF0aC5tYWNyb3MnLCB7fSk7XHJcblx0fVxyXG5cclxuXHR2c2NvZGUud29ya3NwYWNlLm9uRGlkQ2hhbmdlQ29uZmlndXJhdGlvbihlID0+IHtcclxuXHRcdGlmIChlLmFmZmVjdHNDb25maWd1cmF0aW9uKG1hcmtkb3duTWF0aFNldHRpbmcpKSB7XHJcblx0XHRcdHZzY29kZS5jb21tYW5kcy5leGVjdXRlQ29tbWFuZCgnbWFya2Rvd24uYXBpLnJlbG9hZFBsdWdpbnMnKTtcclxuXHRcdH1cclxuXHR9LCB1bmRlZmluZWQsIGNvbnRleHQuc3Vic2NyaXB0aW9ucyk7XHJcblxyXG5cdHJldHVybiB7XHJcblx0XHRleHRlbmRNYXJrZG93bkl0KG1kOiBhbnkpIHtcclxuXHRcdFx0aWYgKGlzRW5hYmxlZCgpKSB7XHJcblx0XHRcdFx0Y29uc3Qga2F0ZXggPSByZXF1aXJlKCdAdnNjb2RlL21hcmtkb3duLWl0LWthdGV4JykuZGVmYXVsdDtcclxuXHRcdFx0XHRjb25zdCBzZXR0aW5nc01hY3JvcyA9IGdldE1hY3JvcygpO1xyXG5cdFx0XHRcdGNvbnN0IG9wdGlvbnMgPSB7XHJcblx0XHRcdFx0XHRlbmFibGVGZW5jZWRCbG9ja3M6IHRydWUsXHJcblx0XHRcdFx0XHRnbG9iYWxHcm91cDogdHJ1ZSxcclxuXHRcdFx0XHRcdG1hY3JvczogeyAuLi5zZXR0aW5nc01hY3JvcyB9XHJcblx0XHRcdFx0fTtcclxuXHRcdFx0XHRtZC5jb3JlLnJ1bGVyLnB1c2goJ3Jlc2V0LWthdGV4LW1hY3JvcycsICgpID0+IHtcclxuXHRcdFx0XHRcdG9wdGlvbnMubWFjcm9zID0geyAuLi5zZXR0aW5nc01hY3JvcyB9O1xyXG5cdFx0XHRcdH0pO1xyXG5cdFx0XHRcdHJldHVybiBtZC51c2Uoa2F0ZXgsIG9wdGlvbnMpO1xyXG5cdFx0XHR9XHJcblx0XHRcdHJldHVybiBtZDtcclxuXHRcdH1cclxuXHR9O1xyXG59Il0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFJQSxhQUF3QjtBQUl4QixNQUFNLHNCQUFzQjtBQUVyQixTQUFTLFNBQVMsU0FBa0M7QUFDMUQsV0FBUyxZQUFxQjtBQUM3QixVQUFNLFNBQVMsT0FBTyxVQUFVLGlCQUFpQixVQUFVO0FBQzNELFdBQU8sT0FBTyxJQUFhLGdCQUFnQixJQUFJO0FBQUEsRUFDaEQ7QUFFQSxXQUFTLFlBQXVDO0FBQy9DLFVBQU0sU0FBUyxPQUFPLFVBQVUsaUJBQWlCLFVBQVU7QUFDM0QsV0FBTyxPQUFPLElBQStCLGVBQWUsQ0FBQyxDQUFDO0FBQUEsRUFDL0Q7QUFFQSxTQUFPLFVBQVUseUJBQXlCLE9BQUs7QUFDOUMsUUFBSSxFQUFFLHFCQUFxQixtQkFBbUIsR0FBRztBQUNoRCxhQUFPLFNBQVMsZUFBZSw0QkFBNEI7QUFBQSxJQUM1RDtBQUFBLEVBQ0QsR0FBRyxRQUFXLFFBQVEsYUFBYTtBQUVuQyxTQUFPO0FBQUEsSUFDTixpQkFBaUIsSUFBUztBQUN6QixVQUFJLFVBQVUsR0FBRztBQUNoQixjQUFNLFFBQVEsUUFBUSwyQkFBMkIsRUFBRTtBQUNuRCxjQUFNLGlCQUFpQixVQUFVO0FBQ2pDLGNBQU0sVUFBVTtBQUFBLFVBQ2Ysb0JBQW9CO0FBQUEsVUFDcEIsYUFBYTtBQUFBLFVBQ2IsUUFBUSxFQUFFLEdBQUcsZUFBZTtBQUFBLFFBQzdCO0FBQ0EsV0FBRyxLQUFLLE1BQU0sS0FBSyxzQkFBc0IsTUFBTTtBQUM5QyxrQkFBUSxTQUFTLEVBQUUsR0FBRyxlQUFlO0FBQUEsUUFDdEMsQ0FBQztBQUNELGVBQU8sR0FBRyxJQUFJLE9BQU8sT0FBTztBQUFBLE1BQzdCO0FBQ0EsYUFBTztBQUFBLElBQ1I7QUFBQSxFQUNEO0FBQ0Q7IiwKICAibmFtZXMiOiBbXQp9Cg==
