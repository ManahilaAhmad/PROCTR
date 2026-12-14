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
var htmlHelper_exports = {};
__export(htmlHelper_exports, {
  ttPolicy: () => ttPolicy
});
module.exports = __toCommonJS(htmlHelper_exports);
const ttPolicy = typeof window !== "undefined" ? window.trustedTypes?.createPolicy("notebookRenderer", {
  createHTML: (value) => value,
  createScript: (value) => value
}) : void 0;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ttPolicy
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcaHRtbEhlbHBlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5leHBvcnQgY29uc3QgdHRQb2xpY3kgPSAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpID9cclxuXHQod2luZG93IGFzIFdpbmRvdyAmIHsgdHJ1c3RlZFR5cGVzPzogYW55IH0pLnRydXN0ZWRUeXBlcz8uY3JlYXRlUG9saWN5KCdub3RlYm9va1JlbmRlcmVyJywge1xyXG5cdFx0Y3JlYXRlSFRNTDogKHZhbHVlOiBzdHJpbmcpID0+IHZhbHVlLFxyXG5cdFx0Y3JlYXRlU2NyaXB0OiAodmFsdWU6IHN0cmluZykgPT4gdmFsdWUsXHJcblx0fSkgOiB1bmRlZmluZWQ7XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFLTyxNQUFNLFdBQVksT0FBTyxXQUFXLGNBQ3pDLE9BQTJDLGNBQWMsYUFBYSxvQkFBb0I7QUFBQSxFQUMxRixZQUFZLENBQUMsVUFBa0I7QUFBQSxFQUMvQixjQUFjLENBQUMsVUFBa0I7QUFDbEMsQ0FBQyxJQUFJOyIsCiAgIm5hbWVzIjogW10KfQo=
