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
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate
});
module.exports = __toCommonJS(extension_exports);
var import_vscode = require("vscode");
var import_api1 = require("./api/api1");
var import_extension = require("./api/extension");
var import_model = require("./model");
var import_foldingProvider = require("./foldingProvider");
function activate(context) {
  const apiImpl = new import_extension.GitBaseExtensionImpl(new import_model.Model());
  context.subscriptions.push((0, import_api1.registerAPICommands)(apiImpl));
  context.subscriptions.push(
    import_vscode.languages.registerFoldingRangeProvider("git-commit", new import_foldingProvider.GitCommitFoldingProvider())
  );
  return apiImpl;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxleHRlbnNpb24udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0IHsgRXh0ZW5zaW9uQ29udGV4dCwgbGFuZ3VhZ2VzIH0gZnJvbSAndnNjb2RlJztcclxuaW1wb3J0IHsgcmVnaXN0ZXJBUElDb21tYW5kcyB9IGZyb20gJy4vYXBpL2FwaTEnO1xyXG5pbXBvcnQgeyBHaXRCYXNlRXh0ZW5zaW9uSW1wbCB9IGZyb20gJy4vYXBpL2V4dGVuc2lvbic7XHJcbmltcG9ydCB7IE1vZGVsIH0gZnJvbSAnLi9tb2RlbCc7XHJcbmltcG9ydCB7IEdpdENvbW1pdEZvbGRpbmdQcm92aWRlciB9IGZyb20gJy4vZm9sZGluZ1Byb3ZpZGVyJztcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBhY3RpdmF0ZShjb250ZXh0OiBFeHRlbnNpb25Db250ZXh0KTogR2l0QmFzZUV4dGVuc2lvbkltcGwge1xyXG5cdGNvbnN0IGFwaUltcGwgPSBuZXcgR2l0QmFzZUV4dGVuc2lvbkltcGwobmV3IE1vZGVsKCkpO1xyXG5cdGNvbnRleHQuc3Vic2NyaXB0aW9ucy5wdXNoKHJlZ2lzdGVyQVBJQ29tbWFuZHMoYXBpSW1wbCkpO1xyXG5cclxuXHQvLyBSZWdpc3RlciBmb2xkaW5nIHByb3ZpZGVyIGZvciBnaXQtY29tbWl0IGxhbmd1YWdlXHJcblx0Y29udGV4dC5zdWJzY3JpcHRpb25zLnB1c2goXHJcblx0XHRsYW5ndWFnZXMucmVnaXN0ZXJGb2xkaW5nUmFuZ2VQcm92aWRlcignZ2l0LWNvbW1pdCcsIG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKSlcclxuXHQpO1xyXG5cclxuXHRyZXR1cm4gYXBpSW1wbDtcclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBS0Esb0JBQTRDO0FBQzVDLGtCQUFvQztBQUNwQyx1QkFBcUM7QUFDckMsbUJBQXNCO0FBQ3RCLDZCQUF5QztBQUVsQyxTQUFTLFNBQVMsU0FBaUQ7QUFDekUsUUFBTSxVQUFVLElBQUksc0NBQXFCLElBQUksbUJBQU0sQ0FBQztBQUNwRCxVQUFRLGNBQWMsU0FBSyxpQ0FBb0IsT0FBTyxDQUFDO0FBR3ZELFVBQVEsY0FBYztBQUFBLElBQ3JCLHdCQUFVLDZCQUE2QixjQUFjLElBQUksZ0RBQXlCLENBQUM7QUFBQSxFQUNwRjtBQUVBLFNBQU87QUFDUjsiLAogICJuYW1lcyI6IFtdCn0K
