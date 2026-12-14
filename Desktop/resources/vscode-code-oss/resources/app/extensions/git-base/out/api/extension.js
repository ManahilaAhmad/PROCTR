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
var extension_exports = {};
__export(extension_exports, {
  GitBaseExtensionImpl: () => GitBaseExtensionImpl
});
module.exports = __toCommonJS(extension_exports);
var import_vscode = require("vscode");
var import_api1 = require("./api1");
class GitBaseExtensionImpl {
  constructor(model) {
    __publicField(this, "enabled", false);
    __publicField(this, "_onDidChangeEnablement", new import_vscode.EventEmitter());
    __publicField(this, "onDidChangeEnablement", this._onDidChangeEnablement.event);
    __publicField(this, "_model");
    if (model) {
      this.enabled = true;
      this._model = model;
    }
  }
  set model(model) {
    this._model = model;
    const enabled = !!model;
    if (this.enabled === enabled) {
      return;
    }
    this.enabled = enabled;
    this._onDidChangeEnablement.fire(this.enabled);
  }
  get model() {
    return this._model;
  }
  getAPI(version) {
    if (!this._model) {
      throw new Error("Git model not found");
    }
    if (version !== 1) {
      throw new Error(`No API version ${version} found.`);
    }
    return new import_api1.ApiImpl(this._model);
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  GitBaseExtensionImpl
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxhcGlcXGV4dGVuc2lvbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5pbXBvcnQgeyBNb2RlbCB9IGZyb20gJy4uL21vZGVsJztcclxuaW1wb3J0IHsgR2l0QmFzZUV4dGVuc2lvbiwgQVBJIH0gZnJvbSAnLi9naXQtYmFzZSc7XHJcbmltcG9ydCB7IEV2ZW50LCBFdmVudEVtaXR0ZXIgfSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyBBcGlJbXBsIH0gZnJvbSAnLi9hcGkxJztcclxuXHJcbmV4cG9ydCBjbGFzcyBHaXRCYXNlRXh0ZW5zaW9uSW1wbCBpbXBsZW1lbnRzIEdpdEJhc2VFeHRlbnNpb24ge1xyXG5cclxuXHRlbmFibGVkOiBib29sZWFuID0gZmFsc2U7XHJcblxyXG5cdHByaXZhdGUgX29uRGlkQ2hhbmdlRW5hYmxlbWVudCA9IG5ldyBFdmVudEVtaXR0ZXI8Ym9vbGVhbj4oKTtcclxuXHRyZWFkb25seSBvbkRpZENoYW5nZUVuYWJsZW1lbnQ6IEV2ZW50PGJvb2xlYW4+ID0gdGhpcy5fb25EaWRDaGFuZ2VFbmFibGVtZW50LmV2ZW50O1xyXG5cclxuXHRwcml2YXRlIF9tb2RlbDogTW9kZWwgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XHJcblxyXG5cdHNldCBtb2RlbChtb2RlbDogTW9kZWwgfCB1bmRlZmluZWQpIHtcclxuXHRcdHRoaXMuX21vZGVsID0gbW9kZWw7XHJcblxyXG5cdFx0Y29uc3QgZW5hYmxlZCA9ICEhbW9kZWw7XHJcblxyXG5cdFx0aWYgKHRoaXMuZW5hYmxlZCA9PT0gZW5hYmxlZCkge1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0dGhpcy5lbmFibGVkID0gZW5hYmxlZDtcclxuXHRcdHRoaXMuX29uRGlkQ2hhbmdlRW5hYmxlbWVudC5maXJlKHRoaXMuZW5hYmxlZCk7XHJcblx0fVxyXG5cclxuXHRnZXQgbW9kZWwoKTogTW9kZWwgfCB1bmRlZmluZWQge1xyXG5cdFx0cmV0dXJuIHRoaXMuX21vZGVsO1xyXG5cdH1cclxuXHJcblx0Y29uc3RydWN0b3IobW9kZWw/OiBNb2RlbCkge1xyXG5cdFx0aWYgKG1vZGVsKSB7XHJcblx0XHRcdHRoaXMuZW5hYmxlZCA9IHRydWU7XHJcblx0XHRcdHRoaXMuX21vZGVsID0gbW9kZWw7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRnZXRBUEkodmVyc2lvbjogbnVtYmVyKTogQVBJIHtcclxuXHRcdGlmICghdGhpcy5fbW9kZWwpIHtcclxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKCdHaXQgbW9kZWwgbm90IGZvdW5kJyk7XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKHZlcnNpb24gIT09IDEpIHtcclxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKGBObyBBUEkgdmVyc2lvbiAke3ZlcnNpb259IGZvdW5kLmApO1xyXG5cdFx0fVxyXG5cclxuXHRcdHJldHVybiBuZXcgQXBpSW1wbCh0aGlzLl9tb2RlbCk7XHJcblx0fVxyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9BLG9CQUFvQztBQUNwQyxrQkFBd0I7QUFFakIsTUFBTSxxQkFBaUQ7QUFBQSxFQTBCN0QsWUFBWSxPQUFlO0FBeEIzQixtQ0FBbUI7QUFFbkIsd0JBQVEsMEJBQXlCLElBQUksMkJBQXNCO0FBQzNELHdCQUFTLHlCQUF3QyxLQUFLLHVCQUF1QjtBQUU3RSx3QkFBUTtBQW9CUCxRQUFJLE9BQU87QUFDVixXQUFLLFVBQVU7QUFDZixXQUFLLFNBQVM7QUFBQSxJQUNmO0FBQUEsRUFDRDtBQUFBLEVBdEJBLElBQUksTUFBTSxPQUEwQjtBQUNuQyxTQUFLLFNBQVM7QUFFZCxVQUFNLFVBQVUsQ0FBQyxDQUFDO0FBRWxCLFFBQUksS0FBSyxZQUFZLFNBQVM7QUFDN0I7QUFBQSxJQUNEO0FBRUEsU0FBSyxVQUFVO0FBQ2YsU0FBSyx1QkFBdUIsS0FBSyxLQUFLLE9BQU87QUFBQSxFQUM5QztBQUFBLEVBRUEsSUFBSSxRQUEyQjtBQUM5QixXQUFPLEtBQUs7QUFBQSxFQUNiO0FBQUEsRUFTQSxPQUFPLFNBQXNCO0FBQzVCLFFBQUksQ0FBQyxLQUFLLFFBQVE7QUFDakIsWUFBTSxJQUFJLE1BQU0scUJBQXFCO0FBQUEsSUFDdEM7QUFFQSxRQUFJLFlBQVksR0FBRztBQUNsQixZQUFNLElBQUksTUFBTSxrQkFBa0IsT0FBTyxTQUFTO0FBQUEsSUFDbkQ7QUFFQSxXQUFPLElBQUksb0JBQVEsS0FBSyxNQUFNO0FBQUEsRUFDL0I7QUFDRDsiLAogICJuYW1lcyI6IFtdCn0K
