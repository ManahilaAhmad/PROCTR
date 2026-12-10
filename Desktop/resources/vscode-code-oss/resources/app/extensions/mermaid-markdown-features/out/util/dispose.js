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
var dispose_exports = {};
__export(dispose_exports, {
  Disposable: () => Disposable,
  disposeAll: () => disposeAll
});
module.exports = __toCommonJS(dispose_exports);
function disposeAll(disposables) {
  while (disposables.length) {
    const item = disposables.pop();
    item?.dispose();
  }
}
class Disposable {
  constructor() {
    __publicField(this, "_isDisposed", false);
    __publicField(this, "_disposables", []);
  }
  dispose() {
    if (this._isDisposed) {
      return;
    }
    this._isDisposed = true;
    disposeAll(this._disposables);
  }
  _register(value) {
    if (this._isDisposed) {
      value.dispose();
    } else {
      this._disposables.push(value);
    }
    return value;
  }
  get isDisposed() {
    return this._isDisposed;
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Disposable,
  disposeAll
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXHV0aWxcXGRpc3Bvc2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0ICogYXMgdnNjb2RlIGZyb20gJ3ZzY29kZSc7XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gZGlzcG9zZUFsbChkaXNwb3NhYmxlczogdnNjb2RlLkRpc3Bvc2FibGVbXSk6IHZvaWQge1xyXG5cdHdoaWxlIChkaXNwb3NhYmxlcy5sZW5ndGgpIHtcclxuXHRcdGNvbnN0IGl0ZW0gPSBkaXNwb3NhYmxlcy5wb3AoKTtcclxuXHRcdGl0ZW0/LmRpc3Bvc2UoKTtcclxuXHR9XHJcbn1cclxuXHJcbmV4cG9ydCBhYnN0cmFjdCBjbGFzcyBEaXNwb3NhYmxlIHtcclxuXHRwcml2YXRlIF9pc0Rpc3Bvc2VkID0gZmFsc2U7XHJcblxyXG5cdHByb3RlY3RlZCBfZGlzcG9zYWJsZXM6IHZzY29kZS5EaXNwb3NhYmxlW10gPSBbXTtcclxuXHJcblx0cHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XHJcblx0XHRpZiAodGhpcy5faXNEaXNwb3NlZCkge1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblx0XHR0aGlzLl9pc0Rpc3Bvc2VkID0gdHJ1ZTtcclxuXHRcdGRpc3Bvc2VBbGwodGhpcy5fZGlzcG9zYWJsZXMpO1xyXG5cdH1cclxuXHJcblx0cHJvdGVjdGVkIF9yZWdpc3RlcjxUIGV4dGVuZHMgdnNjb2RlLkRpc3Bvc2FibGU+KHZhbHVlOiBUKTogVCB7XHJcblx0XHRpZiAodGhpcy5faXNEaXNwb3NlZCkge1xyXG5cdFx0XHR2YWx1ZS5kaXNwb3NlKCk7XHJcblx0XHR9IGVsc2Uge1xyXG5cdFx0XHR0aGlzLl9kaXNwb3NhYmxlcy5wdXNoKHZhbHVlKTtcclxuXHRcdH1cclxuXHRcdHJldHVybiB2YWx1ZTtcclxuXHR9XHJcblxyXG5cdHByb3RlY3RlZCBnZXQgaXNEaXNwb3NlZCgpIHtcclxuXHRcdHJldHVybiB0aGlzLl9pc0Rpc3Bvc2VkO1xyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9PLFNBQVMsV0FBVyxhQUF3QztBQUNsRSxTQUFPLFlBQVksUUFBUTtBQUMxQixVQUFNLE9BQU8sWUFBWSxJQUFJO0FBQzdCLFVBQU0sUUFBUTtBQUFBLEVBQ2Y7QUFDRDtBQUVPLE1BQWUsV0FBVztBQUFBLEVBQTFCO0FBQ04sd0JBQVEsZUFBYztBQUV0Qix3QkFBVSxnQkFBb0MsQ0FBQztBQUFBO0FBQUEsRUFFeEMsVUFBZ0I7QUFDdEIsUUFBSSxLQUFLLGFBQWE7QUFDckI7QUFBQSxJQUNEO0FBQ0EsU0FBSyxjQUFjO0FBQ25CLGVBQVcsS0FBSyxZQUFZO0FBQUEsRUFDN0I7QUFBQSxFQUVVLFVBQXVDLE9BQWE7QUFDN0QsUUFBSSxLQUFLLGFBQWE7QUFDckIsWUFBTSxRQUFRO0FBQUEsSUFDZixPQUFPO0FBQ04sV0FBSyxhQUFhLEtBQUssS0FBSztBQUFBLElBQzdCO0FBQ0EsV0FBTztBQUFBLEVBQ1I7QUFBQSxFQUVBLElBQWMsYUFBYTtBQUMxQixXQUFPLEtBQUs7QUFBQSxFQUNiO0FBQ0Q7IiwKICAibmFtZXMiOiBbXQp9Cg==
