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
var util_exports = {};
__export(util_exports, {
  Versions: () => Versions,
  done: () => done,
  toDisposable: () => toDisposable
});
module.exports = __toCommonJS(util_exports);
function toDisposable(dispose) {
  return { dispose };
}
function done(promise) {
  return promise.then(() => void 0);
}
var Versions;
((Versions2) => {
  function compare(v1, v2) {
    if (typeof v1 === "string") {
      v1 = fromString(v1);
    }
    if (typeof v2 === "string") {
      v2 = fromString(v2);
    }
    if (v1.major > v2.major) {
      return 1;
    }
    if (v1.major < v2.major) {
      return -1;
    }
    if (v1.minor > v2.minor) {
      return 1;
    }
    if (v1.minor < v2.minor) {
      return -1;
    }
    if (v1.patch > v2.patch) {
      return 1;
    }
    if (v1.patch < v2.patch) {
      return -1;
    }
    if (v1.pre === void 0 && v2.pre !== void 0) {
      return 1;
    }
    if (v1.pre !== void 0 && v2.pre === void 0) {
      return -1;
    }
    if (v1.pre !== void 0 && v2.pre !== void 0) {
      return v1.pre.localeCompare(v2.pre);
    }
    return 0;
  }
  Versions2.compare = compare;
  function from(major, minor, patch, pre) {
    return {
      major: typeof major === "string" ? parseInt(major, 10) : major,
      minor: typeof minor === "string" ? parseInt(minor, 10) : minor,
      patch: patch === void 0 || patch === null ? 0 : typeof patch === "string" ? parseInt(patch, 10) : patch,
      pre
    };
  }
  Versions2.from = from;
  function fromString(version) {
    const [ver, pre] = version.split("-");
    const [major, minor, patch] = ver.split(".");
    return from(major, minor, patch, pre);
  }
  Versions2.fromString = fromString;
})(Versions || (Versions = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Versions,
  done,
  toDisposable
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFx1dGlsLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuXHJcbmV4cG9ydCBpbnRlcmZhY2UgSURpc3Bvc2FibGUge1xyXG5cdGRpc3Bvc2UoKTogdm9pZDtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIHRvRGlzcG9zYWJsZShkaXNwb3NlOiAoKSA9PiB2b2lkKTogSURpc3Bvc2FibGUge1xyXG5cdHJldHVybiB7IGRpc3Bvc2UgfTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGRvbmU8VD4ocHJvbWlzZTogUHJvbWlzZTxUPik6IFByb21pc2U8dm9pZD4ge1xyXG5cdHJldHVybiBwcm9taXNlLnRoZW48dm9pZD4oKCkgPT4gdW5kZWZpbmVkKTtcclxufVxyXG5cclxuZXhwb3J0IG5hbWVzcGFjZSBWZXJzaW9ucyB7XHJcblx0ZGVjbGFyZSB0eXBlIFZlcnNpb25Db21wYXJpc29uUmVzdWx0ID0gLTEgfCAwIHwgMTtcclxuXHJcblx0ZXhwb3J0IGludGVyZmFjZSBWZXJzaW9uIHtcclxuXHRcdG1ham9yOiBudW1iZXI7XHJcblx0XHRtaW5vcjogbnVtYmVyO1xyXG5cdFx0cGF0Y2g6IG51bWJlcjtcclxuXHRcdHByZT86IHN0cmluZztcclxuXHR9XHJcblxyXG5cdGV4cG9ydCBmdW5jdGlvbiBjb21wYXJlKHYxOiBzdHJpbmcgfCBWZXJzaW9uLCB2Mjogc3RyaW5nIHwgVmVyc2lvbik6IFZlcnNpb25Db21wYXJpc29uUmVzdWx0IHtcclxuXHRcdGlmICh0eXBlb2YgdjEgPT09ICdzdHJpbmcnKSB7XHJcblx0XHRcdHYxID0gZnJvbVN0cmluZyh2MSk7XHJcblx0XHR9XHJcblx0XHRpZiAodHlwZW9mIHYyID09PSAnc3RyaW5nJykge1xyXG5cdFx0XHR2MiA9IGZyb21TdHJpbmcodjIpO1xyXG5cdFx0fVxyXG5cclxuXHRcdGlmICh2MS5tYWpvciA+IHYyLm1ham9yKSB7IHJldHVybiAxOyB9XHJcblx0XHRpZiAodjEubWFqb3IgPCB2Mi5tYWpvcikgeyByZXR1cm4gLTE7IH1cclxuXHJcblx0XHRpZiAodjEubWlub3IgPiB2Mi5taW5vcikgeyByZXR1cm4gMTsgfVxyXG5cdFx0aWYgKHYxLm1pbm9yIDwgdjIubWlub3IpIHsgcmV0dXJuIC0xOyB9XHJcblxyXG5cdFx0aWYgKHYxLnBhdGNoID4gdjIucGF0Y2gpIHsgcmV0dXJuIDE7IH1cclxuXHRcdGlmICh2MS5wYXRjaCA8IHYyLnBhdGNoKSB7IHJldHVybiAtMTsgfVxyXG5cclxuXHRcdGlmICh2MS5wcmUgPT09IHVuZGVmaW5lZCAmJiB2Mi5wcmUgIT09IHVuZGVmaW5lZCkgeyByZXR1cm4gMTsgfVxyXG5cdFx0aWYgKHYxLnByZSAhPT0gdW5kZWZpbmVkICYmIHYyLnByZSA9PT0gdW5kZWZpbmVkKSB7IHJldHVybiAtMTsgfVxyXG5cclxuXHRcdGlmICh2MS5wcmUgIT09IHVuZGVmaW5lZCAmJiB2Mi5wcmUgIT09IHVuZGVmaW5lZCkge1xyXG5cdFx0XHRyZXR1cm4gdjEucHJlLmxvY2FsZUNvbXBhcmUodjIucHJlKSBhcyBWZXJzaW9uQ29tcGFyaXNvblJlc3VsdDtcclxuXHRcdH1cclxuXHJcblx0XHRyZXR1cm4gMDtcclxuXHR9XHJcblxyXG5cdGV4cG9ydCBmdW5jdGlvbiBmcm9tKG1ham9yOiBzdHJpbmcgfCBudW1iZXIsIG1pbm9yOiBzdHJpbmcgfCBudW1iZXIsIHBhdGNoPzogc3RyaW5nIHwgbnVtYmVyLCBwcmU/OiBzdHJpbmcpOiBWZXJzaW9uIHtcclxuXHRcdHJldHVybiB7XHJcblx0XHRcdG1ham9yOiB0eXBlb2YgbWFqb3IgPT09ICdzdHJpbmcnID8gcGFyc2VJbnQobWFqb3IsIDEwKSA6IG1ham9yLFxyXG5cdFx0XHRtaW5vcjogdHlwZW9mIG1pbm9yID09PSAnc3RyaW5nJyA/IHBhcnNlSW50KG1pbm9yLCAxMCkgOiBtaW5vcixcclxuXHRcdFx0cGF0Y2g6IHBhdGNoID09PSB1bmRlZmluZWQgfHwgcGF0Y2ggPT09IG51bGwgPyAwIDogdHlwZW9mIHBhdGNoID09PSAnc3RyaW5nJyA/IHBhcnNlSW50KHBhdGNoLCAxMCkgOiBwYXRjaCxcclxuXHRcdFx0cHJlOiBwcmUsXHJcblx0XHR9O1xyXG5cdH1cclxuXHJcblx0ZXhwb3J0IGZ1bmN0aW9uIGZyb21TdHJpbmcodmVyc2lvbjogc3RyaW5nKTogVmVyc2lvbiB7XHJcblx0XHRjb25zdCBbdmVyLCBwcmVdID0gdmVyc2lvbi5zcGxpdCgnLScpO1xyXG5cdFx0Y29uc3QgW21ham9yLCBtaW5vciwgcGF0Y2hdID0gdmVyLnNwbGl0KCcuJyk7XHJcblx0XHRyZXR1cm4gZnJvbShtYWpvciwgbWlub3IsIHBhdGNoLCBwcmUpO1xyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQVNPLFNBQVMsYUFBYSxTQUFrQztBQUM5RCxTQUFPLEVBQUUsUUFBUTtBQUNsQjtBQUVPLFNBQVMsS0FBUSxTQUFvQztBQUMzRCxTQUFPLFFBQVEsS0FBVyxNQUFNLE1BQVM7QUFDMUM7QUFFTyxJQUFVO0FBQUEsQ0FBVixDQUFVQSxjQUFWO0FBVUMsV0FBUyxRQUFRLElBQXNCLElBQStDO0FBQzVGLFFBQUksT0FBTyxPQUFPLFVBQVU7QUFDM0IsV0FBSyxXQUFXLEVBQUU7QUFBQSxJQUNuQjtBQUNBLFFBQUksT0FBTyxPQUFPLFVBQVU7QUFDM0IsV0FBSyxXQUFXLEVBQUU7QUFBQSxJQUNuQjtBQUVBLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFHO0FBQ3JDLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFJO0FBRXRDLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFHO0FBQ3JDLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFJO0FBRXRDLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFHO0FBQ3JDLFFBQUksR0FBRyxRQUFRLEdBQUcsT0FBTztBQUFFLGFBQU87QUFBQSxJQUFJO0FBRXRDLFFBQUksR0FBRyxRQUFRLFVBQWEsR0FBRyxRQUFRLFFBQVc7QUFBRSxhQUFPO0FBQUEsSUFBRztBQUM5RCxRQUFJLEdBQUcsUUFBUSxVQUFhLEdBQUcsUUFBUSxRQUFXO0FBQUUsYUFBTztBQUFBLElBQUk7QUFFL0QsUUFBSSxHQUFHLFFBQVEsVUFBYSxHQUFHLFFBQVEsUUFBVztBQUNqRCxhQUFPLEdBQUcsSUFBSSxjQUFjLEdBQUcsR0FBRztBQUFBLElBQ25DO0FBRUEsV0FBTztBQUFBLEVBQ1I7QUF6Qk8sRUFBQUEsVUFBUztBQTJCVCxXQUFTLEtBQUssT0FBd0IsT0FBd0IsT0FBeUIsS0FBdUI7QUFDcEgsV0FBTztBQUFBLE1BQ04sT0FBTyxPQUFPLFVBQVUsV0FBVyxTQUFTLE9BQU8sRUFBRSxJQUFJO0FBQUEsTUFDekQsT0FBTyxPQUFPLFVBQVUsV0FBVyxTQUFTLE9BQU8sRUFBRSxJQUFJO0FBQUEsTUFDekQsT0FBTyxVQUFVLFVBQWEsVUFBVSxPQUFPLElBQUksT0FBTyxVQUFVLFdBQVcsU0FBUyxPQUFPLEVBQUUsSUFBSTtBQUFBLE1BQ3JHO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFQTyxFQUFBQSxVQUFTO0FBU1QsV0FBUyxXQUFXLFNBQTBCO0FBQ3BELFVBQU0sQ0FBQyxLQUFLLEdBQUcsSUFBSSxRQUFRLE1BQU0sR0FBRztBQUNwQyxVQUFNLENBQUMsT0FBTyxPQUFPLEtBQUssSUFBSSxJQUFJLE1BQU0sR0FBRztBQUMzQyxXQUFPLEtBQUssT0FBTyxPQUFPLE9BQU8sR0FBRztBQUFBLEVBQ3JDO0FBSk8sRUFBQUEsVUFBUztBQUFBLEdBOUNBOyIsCiAgIm5hbWVzIjogWyJWZXJzaW9ucyJdCn0K
