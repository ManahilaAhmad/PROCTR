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
var webviewManager_exports = {};
__export(webviewManager_exports, {
  MermaidWebviewManager: () => MermaidWebviewManager
});
module.exports = __toCommonJS(webviewManager_exports);
class MermaidWebviewManager {
  constructor() {
    __publicField(this, "_activeWebviewId");
    __publicField(this, "_webviews", /* @__PURE__ */ new Map());
  }
  /**
   * Gets the currently active webview info.
   */
  get activeWebview() {
    return this._activeWebviewId ? this._webviews.get(this._activeWebviewId) : void 0;
  }
  registerWebview(id, webview, mermaidSource, title, type) {
    if (this._webviews.has(id)) {
      throw new Error(`Webview with id ${id} is already registered.`);
    }
    const info = {
      id,
      webview,
      mermaidSource,
      title,
      type
    };
    this._webviews.set(id, info);
    return { dispose: () => this.unregisterWebview(id) };
  }
  unregisterWebview(id) {
    this._webviews.delete(id);
    if (this._activeWebviewId === id) {
      this._activeWebviewId = void 0;
    }
  }
  setActiveWebview(id) {
    if (this._webviews.has(id)) {
      this._activeWebviewId = id;
    }
  }
  getWebview(id) {
    return this._webviews.get(id);
  }
  /**
   * Sends a reset pan/zoom message to a specific webview by ID.
   */
  resetPanZoom(id) {
    const target = id ? this._webviews.get(id) : this.activeWebview;
    target?.webview.postMessage({ type: "resetPanZoom" });
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  MermaidWebviewManager
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxtZXJtYWlkLW1hcmtkb3duLWZlYXR1cmVzXFxzcmNcXHdlYnZpZXdNYW5hZ2VyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuaW1wb3J0ICogYXMgdnNjb2RlIGZyb20gJ3ZzY29kZSc7XHJcblxyXG5leHBvcnQgaW50ZXJmYWNlIE1lcm1haWRXZWJ2aWV3SW5mbyB7XHJcblx0cmVhZG9ubHkgaWQ6IHN0cmluZztcclxuXHRyZWFkb25seSB3ZWJ2aWV3OiB2c2NvZGUuV2VidmlldztcclxuXHRyZWFkb25seSBtZXJtYWlkU291cmNlOiBzdHJpbmc7XHJcblx0cmVhZG9ubHkgdGl0bGU6IHN0cmluZyB8IHVuZGVmaW5lZDtcclxuXHRyZWFkb25seSB0eXBlOiAnY2hhdCcgfCAnZWRpdG9yJztcclxufVxyXG5cclxuZXhwb3J0IGludGVyZmFjZSBNZXJtYWlkQ29tbWFuZENvbnRleHQge1xyXG5cdHJlYWRvbmx5IG1lcm1haWRXZWJ2aWV3SWQ/OiBzdHJpbmc7XHJcblx0cmVhZG9ubHkgbWVybWFpZFNvdXJjZT86IHN0cmluZztcclxuXHRyZWFkb25seSB0aXRsZT86IHN0cmluZztcclxufVxyXG5cclxuLyoqXHJcbiAqIE1hbmFnZXMgYWxsIG1lcm1haWQgd2Vidmlld3MgKGJvdGggY2hhdCBvdXRwdXQgcmVuZGVyZXJzIGFuZCBlZGl0b3IgcHJldmlld3MpLlxyXG4gKiBUcmFja3MgdGhlIGFjdGl2ZSB3ZWJ2aWV3IGFuZCBwcm92aWRlcyBtZXRob2RzIGZvciBpbnRlcmFjdGluZyB3aXRoIHdlYnZpZXdzLlxyXG4gKi9cclxuZXhwb3J0IGNsYXNzIE1lcm1haWRXZWJ2aWV3TWFuYWdlciB7XHJcblxyXG5cdHByaXZhdGUgX2FjdGl2ZVdlYnZpZXdJZDogc3RyaW5nIHwgdW5kZWZpbmVkO1xyXG5cdHByaXZhdGUgcmVhZG9ubHkgX3dlYnZpZXdzID0gbmV3IE1hcDxzdHJpbmcsIE1lcm1haWRXZWJ2aWV3SW5mbz4oKTtcclxuXHJcblx0LyoqXHJcblx0ICogR2V0cyB0aGUgY3VycmVudGx5IGFjdGl2ZSB3ZWJ2aWV3IGluZm8uXHJcblx0ICovXHJcblx0cHVibGljIGdldCBhY3RpdmVXZWJ2aWV3KCk6IE1lcm1haWRXZWJ2aWV3SW5mbyB8IHVuZGVmaW5lZCB7XHJcblx0XHRyZXR1cm4gdGhpcy5fYWN0aXZlV2Vidmlld0lkID8gdGhpcy5fd2Vidmlld3MuZ2V0KHRoaXMuX2FjdGl2ZVdlYnZpZXdJZCkgOiB1bmRlZmluZWQ7XHJcblx0fVxyXG5cclxuXHRwdWJsaWMgcmVnaXN0ZXJXZWJ2aWV3KGlkOiBzdHJpbmcsIHdlYnZpZXc6IHZzY29kZS5XZWJ2aWV3LCBtZXJtYWlkU291cmNlOiBzdHJpbmcsIHRpdGxlOiBzdHJpbmcgfCB1bmRlZmluZWQsIHR5cGU6ICdjaGF0JyB8ICdlZGl0b3InKTogdnNjb2RlLkRpc3Bvc2FibGUge1xyXG5cdFx0aWYgKHRoaXMuX3dlYnZpZXdzLmhhcyhpZCkpIHtcclxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKGBXZWJ2aWV3IHdpdGggaWQgJHtpZH0gaXMgYWxyZWFkeSByZWdpc3RlcmVkLmApO1xyXG5cdFx0fVxyXG5cclxuXHRcdGNvbnN0IGluZm86IE1lcm1haWRXZWJ2aWV3SW5mbyA9IHtcclxuXHRcdFx0aWQsXHJcblx0XHRcdHdlYnZpZXcsXHJcblx0XHRcdG1lcm1haWRTb3VyY2UsXHJcblx0XHRcdHRpdGxlLFxyXG5cdFx0XHR0eXBlXHJcblx0XHR9O1xyXG5cdFx0dGhpcy5fd2Vidmlld3Muc2V0KGlkLCBpbmZvKTtcclxuXHRcdHJldHVybiB7IGRpc3Bvc2U6ICgpID0+IHRoaXMudW5yZWdpc3RlcldlYnZpZXcoaWQpIH07XHJcblx0fVxyXG5cclxuXHRwcml2YXRlIHVucmVnaXN0ZXJXZWJ2aWV3KGlkOiBzdHJpbmcpOiB2b2lkIHtcclxuXHRcdHRoaXMuX3dlYnZpZXdzLmRlbGV0ZShpZCk7XHJcblxyXG5cdFx0Ly8gQ2xlYXIgYWN0aXZlIGlmIHRoaXMgd2FzIHRoZSBhY3RpdmUgd2Vidmlld1xyXG5cdFx0aWYgKHRoaXMuX2FjdGl2ZVdlYnZpZXdJZCA9PT0gaWQpIHtcclxuXHRcdFx0dGhpcy5fYWN0aXZlV2Vidmlld0lkID0gdW5kZWZpbmVkO1xyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0cHVibGljIHNldEFjdGl2ZVdlYnZpZXcoaWQ6IHN0cmluZyk6IHZvaWQge1xyXG5cdFx0aWYgKHRoaXMuX3dlYnZpZXdzLmhhcyhpZCkpIHtcclxuXHRcdFx0dGhpcy5fYWN0aXZlV2Vidmlld0lkID0gaWQ7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRwdWJsaWMgZ2V0V2VidmlldyhpZDogc3RyaW5nKTogTWVybWFpZFdlYnZpZXdJbmZvIHwgdW5kZWZpbmVkIHtcclxuXHRcdHJldHVybiB0aGlzLl93ZWJ2aWV3cy5nZXQoaWQpO1xyXG5cdH1cclxuXHJcblx0LyoqXHJcblx0ICogU2VuZHMgYSByZXNldCBwYW4vem9vbSBtZXNzYWdlIHRvIGEgc3BlY2lmaWMgd2VidmlldyBieSBJRC5cclxuXHQgKi9cclxuXHRwdWJsaWMgcmVzZXRQYW5ab29tKGlkOiBzdHJpbmcgfCB1bmRlZmluZWQpOiB2b2lkIHtcclxuXHRcdGNvbnN0IHRhcmdldCA9IGlkID8gdGhpcy5fd2Vidmlld3MuZ2V0KGlkKSA6IHRoaXMuYWN0aXZlV2VidmlldztcclxuXHRcdHRhcmdldD8ud2Vidmlldy5wb3N0TWVzc2FnZSh7IHR5cGU6ICdyZXNldFBhblpvb20nIH0pO1xyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUF3Qk8sTUFBTSxzQkFBc0I7QUFBQSxFQUE1QjtBQUVOLHdCQUFRO0FBQ1Isd0JBQWlCLGFBQVksb0JBQUksSUFBZ0M7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLEVBS2pFLElBQVcsZ0JBQWdEO0FBQzFELFdBQU8sS0FBSyxtQkFBbUIsS0FBSyxVQUFVLElBQUksS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLEVBQzVFO0FBQUEsRUFFTyxnQkFBZ0IsSUFBWSxTQUF5QixlQUF1QixPQUEyQixNQUE0QztBQUN6SixRQUFJLEtBQUssVUFBVSxJQUFJLEVBQUUsR0FBRztBQUMzQixZQUFNLElBQUksTUFBTSxtQkFBbUIsRUFBRSx5QkFBeUI7QUFBQSxJQUMvRDtBQUVBLFVBQU0sT0FBMkI7QUFBQSxNQUNoQztBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNEO0FBQ0EsU0FBSyxVQUFVLElBQUksSUFBSSxJQUFJO0FBQzNCLFdBQU8sRUFBRSxTQUFTLE1BQU0sS0FBSyxrQkFBa0IsRUFBRSxFQUFFO0FBQUEsRUFDcEQ7QUFBQSxFQUVRLGtCQUFrQixJQUFrQjtBQUMzQyxTQUFLLFVBQVUsT0FBTyxFQUFFO0FBR3hCLFFBQUksS0FBSyxxQkFBcUIsSUFBSTtBQUNqQyxXQUFLLG1CQUFtQjtBQUFBLElBQ3pCO0FBQUEsRUFDRDtBQUFBLEVBRU8saUJBQWlCLElBQWtCO0FBQ3pDLFFBQUksS0FBSyxVQUFVLElBQUksRUFBRSxHQUFHO0FBQzNCLFdBQUssbUJBQW1CO0FBQUEsSUFDekI7QUFBQSxFQUNEO0FBQUEsRUFFTyxXQUFXLElBQTRDO0FBQzdELFdBQU8sS0FBSyxVQUFVLElBQUksRUFBRTtBQUFBLEVBQzdCO0FBQUE7QUFBQTtBQUFBO0FBQUEsRUFLTyxhQUFhLElBQThCO0FBQ2pELFVBQU0sU0FBUyxLQUFLLEtBQUssVUFBVSxJQUFJLEVBQUUsSUFBSSxLQUFLO0FBQ2xELFlBQVEsUUFBUSxZQUFZLEVBQUUsTUFBTSxlQUFlLENBQUM7QUFBQSxFQUNyRDtBQUNEOyIsCiAgIm5hbWVzIjogW10KfQo=
