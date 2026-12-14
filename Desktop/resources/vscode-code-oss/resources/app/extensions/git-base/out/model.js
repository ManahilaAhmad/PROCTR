"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var model_exports = {};
__export(model_exports, {
  Model: () => Model
});
module.exports = __toCommonJS(model_exports);
var import_vscode = require("vscode");
var import_util = require("./util");
class Model {
  constructor() {
    __publicField(this, "remoteSourceProviders", /* @__PURE__ */ new Set());
    __publicField(this, "_onDidAddRemoteSourceProvider", new import_vscode.EventEmitter());
    __publicField(this, "onDidAddRemoteSourceProvider", this._onDidAddRemoteSourceProvider.event);
    __publicField(this, "_onDidRemoveRemoteSourceProvider", new import_vscode.EventEmitter());
    __publicField(this, "onDidRemoveRemoteSourceProvider", this._onDidRemoveRemoteSourceProvider.event);
  }
  registerRemoteSourceProvider(provider) {
    this.remoteSourceProviders.add(provider);
    this._onDidAddRemoteSourceProvider.fire(provider);
    return (0, import_util.toDisposable)(() => {
      this.remoteSourceProviders.delete(provider);
      this._onDidRemoveRemoteSourceProvider.fire(provider);
    });
  }
  getRemoteProviders() {
    return [...this.remoteSourceProviders.values()];
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Model
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxtb2RlbC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5pbXBvcnQgeyBFdmVudEVtaXR0ZXIsIERpc3Bvc2FibGUgfSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyB0b0Rpc3Bvc2FibGUgfSBmcm9tICcuL3V0aWwnO1xyXG5pbXBvcnQgeyBSZW1vdGVTb3VyY2VQcm92aWRlciB9IGZyb20gJy4vYXBpL2dpdC1iYXNlJztcclxuaW1wb3J0IHsgSVJlbW90ZVNvdXJjZVByb3ZpZGVyUmVnaXN0cnkgfSBmcm9tICcuL3JlbW90ZVByb3ZpZGVyJztcclxuXHJcbmV4cG9ydCBjbGFzcyBNb2RlbCBpbXBsZW1lbnRzIElSZW1vdGVTb3VyY2VQcm92aWRlclJlZ2lzdHJ5IHtcclxuXHJcblx0cHJpdmF0ZSByZW1vdGVTb3VyY2VQcm92aWRlcnMgPSBuZXcgU2V0PFJlbW90ZVNvdXJjZVByb3ZpZGVyPigpO1xyXG5cclxuXHRwcml2YXRlIF9vbkRpZEFkZFJlbW90ZVNvdXJjZVByb3ZpZGVyID0gbmV3IEV2ZW50RW1pdHRlcjxSZW1vdGVTb3VyY2VQcm92aWRlcj4oKTtcclxuXHRyZWFkb25seSBvbkRpZEFkZFJlbW90ZVNvdXJjZVByb3ZpZGVyID0gdGhpcy5fb25EaWRBZGRSZW1vdGVTb3VyY2VQcm92aWRlci5ldmVudDtcclxuXHJcblx0cHJpdmF0ZSBfb25EaWRSZW1vdmVSZW1vdGVTb3VyY2VQcm92aWRlciA9IG5ldyBFdmVudEVtaXR0ZXI8UmVtb3RlU291cmNlUHJvdmlkZXI+KCk7XHJcblx0cmVhZG9ubHkgb25EaWRSZW1vdmVSZW1vdGVTb3VyY2VQcm92aWRlciA9IHRoaXMuX29uRGlkUmVtb3ZlUmVtb3RlU291cmNlUHJvdmlkZXIuZXZlbnQ7XHJcblxyXG5cdHJlZ2lzdGVyUmVtb3RlU291cmNlUHJvdmlkZXIocHJvdmlkZXI6IFJlbW90ZVNvdXJjZVByb3ZpZGVyKTogRGlzcG9zYWJsZSB7XHJcblx0XHR0aGlzLnJlbW90ZVNvdXJjZVByb3ZpZGVycy5hZGQocHJvdmlkZXIpO1xyXG5cdFx0dGhpcy5fb25EaWRBZGRSZW1vdGVTb3VyY2VQcm92aWRlci5maXJlKHByb3ZpZGVyKTtcclxuXHJcblx0XHRyZXR1cm4gdG9EaXNwb3NhYmxlKCgpID0+IHtcclxuXHRcdFx0dGhpcy5yZW1vdGVTb3VyY2VQcm92aWRlcnMuZGVsZXRlKHByb3ZpZGVyKTtcclxuXHRcdFx0dGhpcy5fb25EaWRSZW1vdmVSZW1vdGVTb3VyY2VQcm92aWRlci5maXJlKHByb3ZpZGVyKTtcclxuXHRcdH0pO1xyXG5cdH1cclxuXHJcblx0Z2V0UmVtb3RlUHJvdmlkZXJzKCk6IFJlbW90ZVNvdXJjZVByb3ZpZGVyW10ge1xyXG5cdFx0cmV0dXJuIFsuLi50aGlzLnJlbW90ZVNvdXJjZVByb3ZpZGVycy52YWx1ZXMoKV07XHJcblx0fVxyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtBLG9CQUF5QztBQUN6QyxrQkFBNkI7QUFJdEIsTUFBTSxNQUErQztBQUFBLEVBQXJEO0FBRU4sd0JBQVEseUJBQXdCLG9CQUFJLElBQTBCO0FBRTlELHdCQUFRLGlDQUFnQyxJQUFJLDJCQUFtQztBQUMvRSx3QkFBUyxnQ0FBK0IsS0FBSyw4QkFBOEI7QUFFM0Usd0JBQVEsb0NBQW1DLElBQUksMkJBQW1DO0FBQ2xGLHdCQUFTLG1DQUFrQyxLQUFLLGlDQUFpQztBQUFBO0FBQUEsRUFFakYsNkJBQTZCLFVBQTRDO0FBQ3hFLFNBQUssc0JBQXNCLElBQUksUUFBUTtBQUN2QyxTQUFLLDhCQUE4QixLQUFLLFFBQVE7QUFFaEQsZUFBTywwQkFBYSxNQUFNO0FBQ3pCLFdBQUssc0JBQXNCLE9BQU8sUUFBUTtBQUMxQyxXQUFLLGlDQUFpQyxLQUFLLFFBQVE7QUFBQSxJQUNwRCxDQUFDO0FBQUEsRUFDRjtBQUFBLEVBRUEscUJBQTZDO0FBQzVDLFdBQU8sQ0FBQyxHQUFHLEtBQUssc0JBQXNCLE9BQU8sQ0FBQztBQUFBLEVBQy9DO0FBQ0Q7IiwKICAibmFtZXMiOiBbXQp9Cg==
