"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var api1_exports = {};
__export(api1_exports, {
  ApiImpl: () => ApiImpl,
  registerAPICommands: () => registerAPICommands
});
module.exports = __toCommonJS(api1_exports);
var import_vscode = require("vscode");
var import_remoteSource = require("../remoteSource");
class ApiImpl {
  constructor(_model) {
    this._model = _model;
  }
  pickRemoteSource(options) {
    return (0, import_remoteSource.pickRemoteSource)(this._model, options);
  }
  getRemoteSourceActions(url) {
    return (0, import_remoteSource.getRemoteSourceActions)(this._model, url);
  }
  registerRemoteSourceProvider(provider) {
    return this._model.registerRemoteSourceProvider(provider);
  }
}
function registerAPICommands(extension) {
  const disposables = [];
  disposables.push(import_vscode.commands.registerCommand("git-base.api.getRemoteSources", (opts) => {
    if (!extension.model || !opts) {
      return;
    }
    return (0, import_remoteSource.pickRemoteSource)(extension.model, opts);
  }));
  return import_vscode.Disposable.from(...disposables);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ApiImpl,
  registerAPICommands
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxhcGlcXGFwaTEudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0IHsgRGlzcG9zYWJsZSwgY29tbWFuZHMgfSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyBNb2RlbCB9IGZyb20gJy4uL21vZGVsJztcclxuaW1wb3J0IHsgZ2V0UmVtb3RlU291cmNlQWN0aW9ucywgcGlja1JlbW90ZVNvdXJjZSB9IGZyb20gJy4uL3JlbW90ZVNvdXJjZSc7XHJcbmltcG9ydCB7IEdpdEJhc2VFeHRlbnNpb25JbXBsIH0gZnJvbSAnLi9leHRlbnNpb24nO1xyXG5pbXBvcnQgeyBBUEksIFBpY2tSZW1vdGVTb3VyY2VPcHRpb25zLCBQaWNrUmVtb3RlU291cmNlUmVzdWx0LCBSZW1vdGVTb3VyY2VBY3Rpb24sIFJlbW90ZVNvdXJjZVByb3ZpZGVyIH0gZnJvbSAnLi9naXQtYmFzZSc7XHJcblxyXG5leHBvcnQgY2xhc3MgQXBpSW1wbCBpbXBsZW1lbnRzIEFQSSB7XHJcblxyXG5cdGNvbnN0cnVjdG9yKHByaXZhdGUgX21vZGVsOiBNb2RlbCkgeyB9XHJcblxyXG5cdHBpY2tSZW1vdGVTb3VyY2Uob3B0aW9uczogUGlja1JlbW90ZVNvdXJjZU9wdGlvbnMpOiBQcm9taXNlPFBpY2tSZW1vdGVTb3VyY2VSZXN1bHQgfCBzdHJpbmcgfCB1bmRlZmluZWQ+IHtcclxuXHRcdHJldHVybiBwaWNrUmVtb3RlU291cmNlKHRoaXMuX21vZGVsLCBvcHRpb25zKTtcclxuXHR9XHJcblxyXG5cdGdldFJlbW90ZVNvdXJjZUFjdGlvbnModXJsOiBzdHJpbmcpOiBQcm9taXNlPFJlbW90ZVNvdXJjZUFjdGlvbltdPiB7XHJcblx0XHRyZXR1cm4gZ2V0UmVtb3RlU291cmNlQWN0aW9ucyh0aGlzLl9tb2RlbCwgdXJsKTtcclxuXHR9XHJcblxyXG5cdHJlZ2lzdGVyUmVtb3RlU291cmNlUHJvdmlkZXIocHJvdmlkZXI6IFJlbW90ZVNvdXJjZVByb3ZpZGVyKTogRGlzcG9zYWJsZSB7XHJcblx0XHRyZXR1cm4gdGhpcy5fbW9kZWwucmVnaXN0ZXJSZW1vdGVTb3VyY2VQcm92aWRlcihwcm92aWRlcik7XHJcblx0fVxyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBUElDb21tYW5kcyhleHRlbnNpb246IEdpdEJhc2VFeHRlbnNpb25JbXBsKTogRGlzcG9zYWJsZSB7XHJcblx0Y29uc3QgZGlzcG9zYWJsZXM6IERpc3Bvc2FibGVbXSA9IFtdO1xyXG5cclxuXHRkaXNwb3NhYmxlcy5wdXNoKGNvbW1hbmRzLnJlZ2lzdGVyQ29tbWFuZCgnZ2l0LWJhc2UuYXBpLmdldFJlbW90ZVNvdXJjZXMnLCAob3B0cz86IFBpY2tSZW1vdGVTb3VyY2VPcHRpb25zKSA9PiB7XHJcblx0XHRpZiAoIWV4dGVuc2lvbi5tb2RlbCB8fCAhb3B0cykge1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0cmV0dXJuIHBpY2tSZW1vdGVTb3VyY2UoZXh0ZW5zaW9uLm1vZGVsLCBvcHRzKTtcclxuXHR9KSk7XHJcblxyXG5cdHJldHVybiBEaXNwb3NhYmxlLmZyb20oLi4uZGlzcG9zYWJsZXMpO1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtBLG9CQUFxQztBQUVyQywwQkFBeUQ7QUFJbEQsTUFBTSxRQUF1QjtBQUFBLEVBRW5DLFlBQW9CLFFBQWU7QUFBZjtBQUFBLEVBQWlCO0FBQUEsRUFFckMsaUJBQWlCLFNBQXdGO0FBQ3hHLGVBQU8sc0NBQWlCLEtBQUssUUFBUSxPQUFPO0FBQUEsRUFDN0M7QUFBQSxFQUVBLHVCQUF1QixLQUE0QztBQUNsRSxlQUFPLDRDQUF1QixLQUFLLFFBQVEsR0FBRztBQUFBLEVBQy9DO0FBQUEsRUFFQSw2QkFBNkIsVUFBNEM7QUFDeEUsV0FBTyxLQUFLLE9BQU8sNkJBQTZCLFFBQVE7QUFBQSxFQUN6RDtBQUNEO0FBRU8sU0FBUyxvQkFBb0IsV0FBNkM7QUFDaEYsUUFBTSxjQUE0QixDQUFDO0FBRW5DLGNBQVksS0FBSyx1QkFBUyxnQkFBZ0IsaUNBQWlDLENBQUMsU0FBbUM7QUFDOUcsUUFBSSxDQUFDLFVBQVUsU0FBUyxDQUFDLE1BQU07QUFDOUI7QUFBQSxJQUNEO0FBRUEsZUFBTyxzQ0FBaUIsVUFBVSxPQUFPLElBQUk7QUFBQSxFQUM5QyxDQUFDLENBQUM7QUFFRixTQUFPLHlCQUFXLEtBQUssR0FBRyxXQUFXO0FBQ3RDOyIsCiAgIm5hbWVzIjogW10KfQo=
