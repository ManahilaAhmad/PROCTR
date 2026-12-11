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
var config_exports = {};
__export(config_exports, {
  buildMermaidConfigData: () => buildMermaidConfigData,
  configSection: () => configSection,
  injectMermaidConfig: () => injectMermaidConfig,
  renderMermaidConfigSpan: () => renderMermaidConfigSpan
});
module.exports = __toCommonJS(config_exports);
var vscode = __toESM(require("vscode"));
const configSection = "markdown-mermaid";
var ClickDragMode = /* @__PURE__ */ ((ClickDragMode2) => {
  ClickDragMode2["Alt"] = "alt";
  return ClickDragMode2;
})(ClickDragMode || {});
var ShowControlsMode = /* @__PURE__ */ ((ShowControlsMode2) => {
  ShowControlsMode2["OnHoverOrFocus"] = "onHoverOrFocus";
  return ShowControlsMode2;
})(ShowControlsMode || {});
const defaultMermaidTheme = "vscode";
const validMermaidThemes = [
  "vscode",
  "base",
  "forest",
  "dark",
  "default",
  "neutral"
];
function sanitizeMermaidTheme(theme) {
  return typeof theme === "string" && validMermaidThemes.includes(theme) ? theme : defaultMermaidTheme;
}
function buildMermaidConfigData() {
  const config = vscode.workspace.getConfiguration(configSection);
  return {
    darkModeTheme: sanitizeMermaidTheme(config.get("darkModeTheme")),
    lightModeTheme: sanitizeMermaidTheme(config.get("lightModeTheme")),
    maxTextSize: config.get("maxTextSize"),
    clickDrag: config.get("mouseNavigation.enabled", "alt" /* Alt */),
    showControls: config.get("controls.show", "onHoverOrFocus" /* OnHoverOrFocus */),
    resizable: config.get("resizable", true),
    maxHeight: config.get("maxHeight", "")
  };
}
function injectMermaidConfig(md) {
  const render = md.renderer.render;
  md.renderer.render = function(...args) {
    return `${renderMermaidConfigSpan()}
				${render.apply(md.renderer, args)}`;
  };
  return md;
}
function renderMermaidConfigSpan() {
  const escapedConfig = escapeHtmlAttribute(JSON.stringify(buildMermaidConfigData()));
  return `<span id="${configSection}" aria-hidden="true" data-config="${escapedConfig}"></span>`;
}
function escapeHtmlAttribute(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  buildMermaidConfigData,
  configSection,
  injectMermaidConfig,
  renderMermaidConfigSpan
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXG1hcmtkb3duTWVybWFpZFxcY29uZmlnLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuaW1wb3J0ICogYXMgdnNjb2RlIGZyb20gJ3ZzY29kZSc7XHJcblxyXG5pbXBvcnQgdHlwZSBNYXJrZG93bkl0IGZyb20gJ21hcmtkb3duLWl0JztcclxuXHJcbmV4cG9ydCBjb25zdCBjb25maWdTZWN0aW9uID0gJ21hcmtkb3duLW1lcm1haWQnO1xyXG5cclxuY29uc3QgZW51bSBDbGlja0RyYWdNb2RlIHtcclxuXHRBbHQgPSAnYWx0J1xyXG59XHJcblxyXG5jb25zdCBlbnVtIFNob3dDb250cm9sc01vZGUge1xyXG5cdE9uSG92ZXJPckZvY3VzID0gJ29uSG92ZXJPckZvY3VzJ1xyXG59XHJcblxyXG5jb25zdCBkZWZhdWx0TWVybWFpZFRoZW1lID0gJ3ZzY29kZSc7XHJcbmNvbnN0IHZhbGlkTWVybWFpZFRoZW1lcyA9IFtcclxuXHQndnNjb2RlJyxcclxuXHQnYmFzZScsXHJcblx0J2ZvcmVzdCcsXHJcblx0J2RhcmsnLFxyXG5cdCdkZWZhdWx0JyxcclxuXHQnbmV1dHJhbCcsXHJcbl07XHJcblxyXG5mdW5jdGlvbiBzYW5pdGl6ZU1lcm1haWRUaGVtZSh0aGVtZTogc3RyaW5nIHwgdW5kZWZpbmVkKTogc3RyaW5nIHtcclxuXHRyZXR1cm4gdHlwZW9mIHRoZW1lID09PSAnc3RyaW5nJyAmJiB2YWxpZE1lcm1haWRUaGVtZXMuaW5jbHVkZXModGhlbWUpID8gdGhlbWUgOiBkZWZhdWx0TWVybWFpZFRoZW1lO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRNZXJtYWlkQ29uZmlnRGF0YSgpIHtcclxuXHRjb25zdCBjb25maWcgPSB2c2NvZGUud29ya3NwYWNlLmdldENvbmZpZ3VyYXRpb24oY29uZmlnU2VjdGlvbik7XHJcblx0cmV0dXJuIHtcclxuXHRcdGRhcmtNb2RlVGhlbWU6IHNhbml0aXplTWVybWFpZFRoZW1lKGNvbmZpZy5nZXQoJ2RhcmtNb2RlVGhlbWUnKSksXHJcblx0XHRsaWdodE1vZGVUaGVtZTogc2FuaXRpemVNZXJtYWlkVGhlbWUoY29uZmlnLmdldCgnbGlnaHRNb2RlVGhlbWUnKSksXHJcblx0XHRtYXhUZXh0U2l6ZTogY29uZmlnLmdldCgnbWF4VGV4dFNpemUnKSxcclxuXHRcdGNsaWNrRHJhZzogY29uZmlnLmdldCgnbW91c2VOYXZpZ2F0aW9uLmVuYWJsZWQnLCBDbGlja0RyYWdNb2RlLkFsdCksXHJcblx0XHRzaG93Q29udHJvbHM6IGNvbmZpZy5nZXQoJ2NvbnRyb2xzLnNob3cnLCBTaG93Q29udHJvbHNNb2RlLk9uSG92ZXJPckZvY3VzKSxcclxuXHRcdHJlc2l6YWJsZTogY29uZmlnLmdldCgncmVzaXphYmxlJywgdHJ1ZSksXHJcblx0XHRtYXhIZWlnaHQ6IGNvbmZpZy5nZXQoJ21heEhlaWdodCcsICcnKSxcclxuXHR9O1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gaW5qZWN0TWVybWFpZENvbmZpZyhtZDogTWFya2Rvd25JdCk6IE1hcmtkb3duSXQge1xyXG5cdGNvbnN0IHJlbmRlciA9IG1kLnJlbmRlcmVyLnJlbmRlcjtcclxuXHRtZC5yZW5kZXJlci5yZW5kZXIgPSBmdW5jdGlvbiAoLi4uYXJncykge1xyXG5cdFx0cmV0dXJuIGAke3JlbmRlck1lcm1haWRDb25maWdTcGFuKCl9XHJcblx0XHRcdFx0JHtyZW5kZXIuYXBwbHkobWQucmVuZGVyZXIsIGFyZ3MpfWA7XHJcblx0fTtcclxuXHRyZXR1cm4gbWQ7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJNZXJtYWlkQ29uZmlnU3BhbigpOiBzdHJpbmcge1xyXG5cdGNvbnN0IGVzY2FwZWRDb25maWcgPSBlc2NhcGVIdG1sQXR0cmlidXRlKEpTT04uc3RyaW5naWZ5KGJ1aWxkTWVybWFpZENvbmZpZ0RhdGEoKSkpO1xyXG5cdHJldHVybiBgPHNwYW4gaWQ9XCIke2NvbmZpZ1NlY3Rpb259XCIgYXJpYS1oaWRkZW49XCJ0cnVlXCIgZGF0YS1jb25maWc9XCIke2VzY2FwZWRDb25maWd9XCI+PC9zcGFuPmA7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIGVzY2FwZUh0bWxBdHRyaWJ1dGUoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xyXG5cdHJldHVybiBzdHJcclxuXHRcdC5yZXBsYWNlKC8mL2csICcmYW1wOycpXHJcblx0XHQucmVwbGFjZSgvXCIvZywgJyZxdW90OycpXHJcblx0XHQucmVwbGFjZSgvPC9nLCAnJmx0OycpXHJcblx0XHQucmVwbGFjZSgvPi9nLCAnJmd0OycpO1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBSUEsYUFBd0I7QUFJakIsTUFBTSxnQkFBZ0I7QUFFN0IsSUFBVyxnQkFBWCxrQkFBV0EsbUJBQVg7QUFDQyxFQUFBQSxlQUFBLFNBQU07QUFESSxTQUFBQTtBQUFBLEdBQUE7QUFJWCxJQUFXLG1CQUFYLGtCQUFXQyxzQkFBWDtBQUNDLEVBQUFBLGtCQUFBLG9CQUFpQjtBQURQLFNBQUFBO0FBQUEsR0FBQTtBQUlYLE1BQU0sc0JBQXNCO0FBQzVCLE1BQU0scUJBQXFCO0FBQUEsRUFDMUI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUNEO0FBRUEsU0FBUyxxQkFBcUIsT0FBbUM7QUFDaEUsU0FBTyxPQUFPLFVBQVUsWUFBWSxtQkFBbUIsU0FBUyxLQUFLLElBQUksUUFBUTtBQUNsRjtBQUVPLFNBQVMseUJBQXlCO0FBQ3hDLFFBQU0sU0FBUyxPQUFPLFVBQVUsaUJBQWlCLGFBQWE7QUFDOUQsU0FBTztBQUFBLElBQ04sZUFBZSxxQkFBcUIsT0FBTyxJQUFJLGVBQWUsQ0FBQztBQUFBLElBQy9ELGdCQUFnQixxQkFBcUIsT0FBTyxJQUFJLGdCQUFnQixDQUFDO0FBQUEsSUFDakUsYUFBYSxPQUFPLElBQUksYUFBYTtBQUFBLElBQ3JDLFdBQVcsT0FBTyxJQUFJLDJCQUEyQixlQUFpQjtBQUFBLElBQ2xFLGNBQWMsT0FBTyxJQUFJLGlCQUFpQixxQ0FBK0I7QUFBQSxJQUN6RSxXQUFXLE9BQU8sSUFBSSxhQUFhLElBQUk7QUFBQSxJQUN2QyxXQUFXLE9BQU8sSUFBSSxhQUFhLEVBQUU7QUFBQSxFQUN0QztBQUNEO0FBRU8sU0FBUyxvQkFBb0IsSUFBNEI7QUFDL0QsUUFBTSxTQUFTLEdBQUcsU0FBUztBQUMzQixLQUFHLFNBQVMsU0FBUyxZQUFhLE1BQU07QUFDdkMsV0FBTyxHQUFHLHdCQUF3QixDQUFDO0FBQUEsTUFDL0IsT0FBTyxNQUFNLEdBQUcsVUFBVSxJQUFJLENBQUM7QUFBQSxFQUNwQztBQUNBLFNBQU87QUFDUjtBQUVPLFNBQVMsMEJBQWtDO0FBQ2pELFFBQU0sZ0JBQWdCLG9CQUFvQixLQUFLLFVBQVUsdUJBQXVCLENBQUMsQ0FBQztBQUNsRixTQUFPLGFBQWEsYUFBYSxxQ0FBcUMsYUFBYTtBQUNwRjtBQUVBLFNBQVMsb0JBQW9CLEtBQXFCO0FBQ2pELFNBQU8sSUFDTCxRQUFRLE1BQU0sT0FBTyxFQUNyQixRQUFRLE1BQU0sUUFBUSxFQUN0QixRQUFRLE1BQU0sTUFBTSxFQUNwQixRQUFRLE1BQU0sTUFBTTtBQUN2QjsiLAogICJuYW1lcyI6IFsiQ2xpY2tEcmFnTW9kZSIsICJTaG93Q29udHJvbHNNb2RlIl0KfQo=
