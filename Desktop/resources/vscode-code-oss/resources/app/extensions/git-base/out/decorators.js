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
var decorators_exports = {};
__export(decorators_exports, {
  debounce: () => debounce,
  throttle: () => throttle
});
module.exports = __toCommonJS(decorators_exports);
var import_util = require("./util");
function debounce(delay) {
  return decorate((fn, key) => {
    const timerKey = `$debounce$${key}`;
    return function(...args) {
      clearTimeout(this[timerKey]);
      this[timerKey] = setTimeout(() => fn.apply(this, args), delay);
    };
  });
}
const throttle = decorate(_throttle);
function _throttle(fn, key) {
  const currentKey = `$throttle$current$${key}`;
  const nextKey = `$throttle$next$${key}`;
  const trigger = function(...args) {
    if (this[nextKey]) {
      return this[nextKey];
    }
    if (this[currentKey]) {
      this[nextKey] = (0, import_util.done)(this[currentKey]).then(() => {
        this[nextKey] = void 0;
        return trigger.apply(this, args);
      });
      return this[nextKey];
    }
    this[currentKey] = fn.apply(this, args);
    const clear = () => this[currentKey] = void 0;
    (0, import_util.done)(this[currentKey]).then(clear, clear);
    return this[currentKey];
  };
  return trigger;
}
function decorate(decorator) {
  return (_target, key, descriptor) => {
    if (typeof descriptor.value !== "function") {
      throw new Error("not supported");
    }
    descriptor.value = decorator(descriptor.value, String(key));
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  debounce,
  throttle
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxkZWNvcmF0b3JzLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuXHJcbmltcG9ydCB7IGRvbmUgfSBmcm9tICcuL3V0aWwnO1xyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGRlYm91bmNlKGRlbGF5OiBudW1iZXIpOiBGdW5jdGlvbiB7XHJcblx0cmV0dXJuIGRlY29yYXRlKChmbiwga2V5KSA9PiB7XHJcblx0XHRjb25zdCB0aW1lcktleSA9IGAkZGVib3VuY2UkJHtrZXl9YDtcclxuXHJcblx0XHRyZXR1cm4gZnVuY3Rpb24gKHRoaXM6IGFueSwgLi4uYXJnczogYW55W10pIHtcclxuXHRcdFx0Y2xlYXJUaW1lb3V0KHRoaXNbdGltZXJLZXldKTtcclxuXHRcdFx0dGhpc1t0aW1lcktleV0gPSBzZXRUaW1lb3V0KCgpID0+IGZuLmFwcGx5KHRoaXMsIGFyZ3MpLCBkZWxheSk7XHJcblx0XHR9O1xyXG5cdH0pO1xyXG59XHJcblxyXG5leHBvcnQgY29uc3QgdGhyb3R0bGUgPSBkZWNvcmF0ZShfdGhyb3R0bGUpO1xyXG5cclxuZnVuY3Rpb24gX3Rocm90dGxlPFQ+KGZuOiBGdW5jdGlvbiwga2V5OiBzdHJpbmcpOiBGdW5jdGlvbiB7XHJcblx0Y29uc3QgY3VycmVudEtleSA9IGAkdGhyb3R0bGUkY3VycmVudCQke2tleX1gO1xyXG5cdGNvbnN0IG5leHRLZXkgPSBgJHRocm90dGxlJG5leHQkJHtrZXl9YDtcclxuXHJcblx0Y29uc3QgdHJpZ2dlciA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIC4uLmFyZ3M6IGFueVtdKSB7XHJcblx0XHRpZiAodGhpc1tuZXh0S2V5XSkge1xyXG5cdFx0XHRyZXR1cm4gdGhpc1tuZXh0S2V5XTtcclxuXHRcdH1cclxuXHJcblx0XHRpZiAodGhpc1tjdXJyZW50S2V5XSkge1xyXG5cdFx0XHR0aGlzW25leHRLZXldID0gZG9uZSh0aGlzW2N1cnJlbnRLZXldKS50aGVuKCgpID0+IHtcclxuXHRcdFx0XHR0aGlzW25leHRLZXldID0gdW5kZWZpbmVkO1xyXG5cdFx0XHRcdHJldHVybiB0cmlnZ2VyLmFwcGx5KHRoaXMsIGFyZ3MpO1xyXG5cdFx0XHR9KTtcclxuXHJcblx0XHRcdHJldHVybiB0aGlzW25leHRLZXldO1xyXG5cdFx0fVxyXG5cclxuXHRcdHRoaXNbY3VycmVudEtleV0gPSBmbi5hcHBseSh0aGlzLCBhcmdzKSBhcyBQcm9taXNlPFQ+O1xyXG5cclxuXHRcdGNvbnN0IGNsZWFyID0gKCkgPT4gdGhpc1tjdXJyZW50S2V5XSA9IHVuZGVmaW5lZDtcclxuXHRcdGRvbmUodGhpc1tjdXJyZW50S2V5XSkudGhlbihjbGVhciwgY2xlYXIpO1xyXG5cclxuXHRcdHJldHVybiB0aGlzW2N1cnJlbnRLZXldO1xyXG5cdH07XHJcblxyXG5cdHJldHVybiB0cmlnZ2VyO1xyXG59XHJcblxyXG5mdW5jdGlvbiBkZWNvcmF0ZShkZWNvcmF0b3I6IChmbjogRnVuY3Rpb24sIGtleTogc3RyaW5nKSA9PiBGdW5jdGlvbik6IE1ldGhvZERlY29yYXRvciB7XHJcblx0cmV0dXJuIChfdGFyZ2V0OiBhbnksIGtleTogc3RyaW5nIHwgc3ltYm9sLCBkZXNjcmlwdG9yOiBQcm9wZXJ0eURlc2NyaXB0b3IpOiB2b2lkID0+IHtcclxuXHRcdGlmICh0eXBlb2YgZGVzY3JpcHRvci52YWx1ZSAhPT0gJ2Z1bmN0aW9uJykge1xyXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoJ25vdCBzdXBwb3J0ZWQnKTtcclxuXHRcdH1cclxuXHRcdGRlc2NyaXB0b3IudmFsdWUgPSBkZWNvcmF0b3IoZGVzY3JpcHRvci52YWx1ZSwgU3RyaW5nKGtleSkpO1xyXG5cdH07XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBS0Esa0JBQXFCO0FBRWQsU0FBUyxTQUFTLE9BQXlCO0FBQ2pELFNBQU8sU0FBUyxDQUFDLElBQUksUUFBUTtBQUM1QixVQUFNLFdBQVcsYUFBYSxHQUFHO0FBRWpDLFdBQU8sWUFBd0IsTUFBYTtBQUMzQyxtQkFBYSxLQUFLLFFBQVEsQ0FBQztBQUMzQixXQUFLLFFBQVEsSUFBSSxXQUFXLE1BQU0sR0FBRyxNQUFNLE1BQU0sSUFBSSxHQUFHLEtBQUs7QUFBQSxJQUM5RDtBQUFBLEVBQ0QsQ0FBQztBQUNGO0FBRU8sTUFBTSxXQUFXLFNBQVMsU0FBUztBQUUxQyxTQUFTLFVBQWEsSUFBYyxLQUF1QjtBQUMxRCxRQUFNLGFBQWEscUJBQXFCLEdBQUc7QUFDM0MsUUFBTSxVQUFVLGtCQUFrQixHQUFHO0FBRXJDLFFBQU0sVUFBVSxZQUF3QixNQUFhO0FBQ3BELFFBQUksS0FBSyxPQUFPLEdBQUc7QUFDbEIsYUFBTyxLQUFLLE9BQU87QUFBQSxJQUNwQjtBQUVBLFFBQUksS0FBSyxVQUFVLEdBQUc7QUFDckIsV0FBSyxPQUFPLFFBQUksa0JBQUssS0FBSyxVQUFVLENBQUMsRUFBRSxLQUFLLE1BQU07QUFDakQsYUFBSyxPQUFPLElBQUk7QUFDaEIsZUFBTyxRQUFRLE1BQU0sTUFBTSxJQUFJO0FBQUEsTUFDaEMsQ0FBQztBQUVELGFBQU8sS0FBSyxPQUFPO0FBQUEsSUFDcEI7QUFFQSxTQUFLLFVBQVUsSUFBSSxHQUFHLE1BQU0sTUFBTSxJQUFJO0FBRXRDLFVBQU0sUUFBUSxNQUFNLEtBQUssVUFBVSxJQUFJO0FBQ3ZDLDBCQUFLLEtBQUssVUFBVSxDQUFDLEVBQUUsS0FBSyxPQUFPLEtBQUs7QUFFeEMsV0FBTyxLQUFLLFVBQVU7QUFBQSxFQUN2QjtBQUVBLFNBQU87QUFDUjtBQUVBLFNBQVMsU0FBUyxXQUFxRTtBQUN0RixTQUFPLENBQUMsU0FBYyxLQUFzQixlQUF5QztBQUNwRixRQUFJLE9BQU8sV0FBVyxVQUFVLFlBQVk7QUFDM0MsWUFBTSxJQUFJLE1BQU0sZUFBZTtBQUFBLElBQ2hDO0FBQ0EsZUFBVyxRQUFRLFVBQVUsV0FBVyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQUEsRUFDM0Q7QUFDRDsiLAogICJuYW1lcyI6IFtdCn0K
