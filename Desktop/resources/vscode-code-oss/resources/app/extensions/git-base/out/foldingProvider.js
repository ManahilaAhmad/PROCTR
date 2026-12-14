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
var foldingProvider_exports = {};
__export(foldingProvider_exports, {
  GitCommitFoldingProvider: () => GitCommitFoldingProvider
});
module.exports = __toCommonJS(foldingProvider_exports);
var vscode = __toESM(require("vscode"));
class GitCommitFoldingProvider {
  provideFoldingRanges(document, _context, _token) {
    const ranges = [];
    let commentBlockStart;
    let currentDiffStart;
    for (let i = 0; i < document.lineCount; i++) {
      const line = document.lineAt(i);
      const lineText = line.text;
      if (lineText.startsWith("#")) {
        if (currentDiffStart !== void 0) {
          if (i - currentDiffStart > 1) {
            ranges.push(new vscode.FoldingRange(currentDiffStart, i - 1));
          }
          currentDiffStart = void 0;
        }
        if (commentBlockStart === void 0) {
          commentBlockStart = i;
        }
      } else {
        if (commentBlockStart !== void 0) {
          if (i - commentBlockStart > 1) {
            ranges.push(new vscode.FoldingRange(
              commentBlockStart,
              i - 1,
              vscode.FoldingRangeKind.Comment
            ));
          }
          commentBlockStart = void 0;
        }
      }
      if (lineText.startsWith("diff --git ")) {
        if (currentDiffStart !== void 0) {
          if (i - currentDiffStart > 1) {
            ranges.push(new vscode.FoldingRange(currentDiffStart, i - 1));
          }
        }
        currentDiffStart = i;
      }
    }
    if (commentBlockStart !== void 0) {
      if (document.lineCount - commentBlockStart > 1) {
        ranges.push(new vscode.FoldingRange(
          commentBlockStart,
          document.lineCount - 1,
          vscode.FoldingRangeKind.Comment
        ));
      }
    }
    if (currentDiffStart !== void 0) {
      if (document.lineCount - currentDiffStart > 1) {
        ranges.push(new vscode.FoldingRange(
          currentDiffStart,
          document.lineCount - 1
        ));
      }
    }
    return ranges;
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  GitCommitFoldingProvider
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFxmb2xkaW5nUHJvdmlkZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0ICogYXMgdnNjb2RlIGZyb20gJ3ZzY29kZSc7XHJcblxyXG5leHBvcnQgY2xhc3MgR2l0Q29tbWl0Rm9sZGluZ1Byb3ZpZGVyIGltcGxlbWVudHMgdnNjb2RlLkZvbGRpbmdSYW5nZVByb3ZpZGVyIHtcclxuXHJcblx0cHJvdmlkZUZvbGRpbmdSYW5nZXMoXHJcblx0XHRkb2N1bWVudDogdnNjb2RlLlRleHREb2N1bWVudCxcclxuXHRcdF9jb250ZXh0OiB2c2NvZGUuRm9sZGluZ0NvbnRleHQsXHJcblx0XHRfdG9rZW46IHZzY29kZS5DYW5jZWxsYXRpb25Ub2tlblxyXG5cdCk6IHZzY29kZS5Qcm92aWRlclJlc3VsdDx2c2NvZGUuRm9sZGluZ1JhbmdlW10+IHtcclxuXHRcdGNvbnN0IHJhbmdlczogdnNjb2RlLkZvbGRpbmdSYW5nZVtdID0gW107XHJcblxyXG5cdFx0bGV0IGNvbW1lbnRCbG9ja1N0YXJ0OiBudW1iZXIgfCB1bmRlZmluZWQ7XHJcblx0XHRsZXQgY3VycmVudERpZmZTdGFydDogbnVtYmVyIHwgdW5kZWZpbmVkO1xyXG5cclxuXHRcdGZvciAobGV0IGkgPSAwOyBpIDwgZG9jdW1lbnQubGluZUNvdW50OyBpKyspIHtcclxuXHRcdFx0Y29uc3QgbGluZSA9IGRvY3VtZW50LmxpbmVBdChpKTtcclxuXHRcdFx0Y29uc3QgbGluZVRleHQgPSBsaW5lLnRleHQ7XHJcblxyXG5cdFx0XHQvLyBDaGVjayBmb3IgY29tbWVudCBsaW5lcyAobGluZXMgc3RhcnRpbmcgd2l0aCAjKVxyXG5cdFx0XHRpZiAobGluZVRleHQuc3RhcnRzV2l0aCgnIycpKSB7XHJcblx0XHRcdFx0Ly8gQ2xvc2UgYW55IGFjdGl2ZSBkaWZmIGJsb2NrIHdoZW4gd2UgZW5jb3VudGVyIGEgY29tbWVudFxyXG5cdFx0XHRcdGlmIChjdXJyZW50RGlmZlN0YXJ0ICE9PSB1bmRlZmluZWQpIHtcclxuXHRcdFx0XHRcdC8vIE9ubHkgY3JlYXRlIGZvbGQgaWYgdGhlcmUgYXJlIGF0IGxlYXN0IDIgbGluZXNcclxuXHRcdFx0XHRcdGlmIChpIC0gY3VycmVudERpZmZTdGFydCA+IDEpIHtcclxuXHRcdFx0XHRcdFx0cmFuZ2VzLnB1c2gobmV3IHZzY29kZS5Gb2xkaW5nUmFuZ2UoY3VycmVudERpZmZTdGFydCwgaSAtIDEpKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGN1cnJlbnREaWZmU3RhcnQgPSB1bmRlZmluZWQ7XHJcblx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHRpZiAoY29tbWVudEJsb2NrU3RhcnQgPT09IHVuZGVmaW5lZCkge1xyXG5cdFx0XHRcdFx0Y29tbWVudEJsb2NrU3RhcnQgPSBpO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0fSBlbHNlIHtcclxuXHRcdFx0XHQvLyBFbmQgb2YgY29tbWVudCBibG9ja1xyXG5cdFx0XHRcdGlmIChjb21tZW50QmxvY2tTdGFydCAhPT0gdW5kZWZpbmVkKSB7XHJcblx0XHRcdFx0XHQvLyBPbmx5IGNyZWF0ZSBmb2xkIGlmIHRoZXJlIGFyZSBhdCBsZWFzdCAyIGxpbmVzXHJcblx0XHRcdFx0XHRpZiAoaSAtIGNvbW1lbnRCbG9ja1N0YXJ0ID4gMSkge1xyXG5cdFx0XHRcdFx0XHRyYW5nZXMucHVzaChuZXcgdnNjb2RlLkZvbGRpbmdSYW5nZShcclxuXHRcdFx0XHRcdFx0XHRjb21tZW50QmxvY2tTdGFydCxcclxuXHRcdFx0XHRcdFx0XHRpIC0gMSxcclxuXHRcdFx0XHRcdFx0XHR2c2NvZGUuRm9sZGluZ1JhbmdlS2luZC5Db21tZW50XHJcblx0XHRcdFx0XHRcdCkpO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0Y29tbWVudEJsb2NrU3RhcnQgPSB1bmRlZmluZWQ7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHR9XHJcblxyXG5cdFx0XHQvLyBDaGVjayBmb3IgZGlmZiBzZWN0aW9ucyAobGluZXMgc3RhcnRpbmcgd2l0aCBcImRpZmYgLS1naXRcIilcclxuXHRcdFx0aWYgKGxpbmVUZXh0LnN0YXJ0c1dpdGgoJ2RpZmYgLS1naXQgJykpIHtcclxuXHRcdFx0XHQvLyBJZiB0aGVyZSdzIGEgcHJldmlvdXMgZGlmZiBibG9jaywgY2xvc2UgaXRcclxuXHRcdFx0XHRpZiAoY3VycmVudERpZmZTdGFydCAhPT0gdW5kZWZpbmVkKSB7XHJcblx0XHRcdFx0XHQvLyBPbmx5IGNyZWF0ZSBmb2xkIGlmIHRoZXJlIGFyZSBhdCBsZWFzdCAyIGxpbmVzXHJcblx0XHRcdFx0XHRpZiAoaSAtIGN1cnJlbnREaWZmU3RhcnQgPiAxKSB7XHJcblx0XHRcdFx0XHRcdHJhbmdlcy5wdXNoKG5ldyB2c2NvZGUuRm9sZGluZ1JhbmdlKGN1cnJlbnREaWZmU3RhcnQsIGkgLSAxKSk7XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdC8vIFN0YXJ0IG5ldyBkaWZmIGJsb2NrXHJcblx0XHRcdFx0Y3VycmVudERpZmZTdGFydCA9IGk7XHJcblx0XHRcdH1cclxuXHRcdH1cclxuXHJcblx0XHQvLyBIYW5kbGUgZW5kLW9mLWRvY3VtZW50IGNhc2VzXHJcblxyXG5cdFx0Ly8gSWYgY29tbWVudCBibG9jayBleHRlbmRzIHRvIGVuZCBvZiBkb2N1bWVudFxyXG5cdFx0aWYgKGNvbW1lbnRCbG9ja1N0YXJ0ICE9PSB1bmRlZmluZWQpIHtcclxuXHRcdFx0aWYgKGRvY3VtZW50LmxpbmVDb3VudCAtIGNvbW1lbnRCbG9ja1N0YXJ0ID4gMSkge1xyXG5cdFx0XHRcdHJhbmdlcy5wdXNoKG5ldyB2c2NvZGUuRm9sZGluZ1JhbmdlKFxyXG5cdFx0XHRcdFx0Y29tbWVudEJsb2NrU3RhcnQsXHJcblx0XHRcdFx0XHRkb2N1bWVudC5saW5lQ291bnQgLSAxLFxyXG5cdFx0XHRcdFx0dnNjb2RlLkZvbGRpbmdSYW5nZUtpbmQuQ29tbWVudFxyXG5cdFx0XHRcdCkpO1xyXG5cdFx0XHR9XHJcblx0XHR9XHJcblxyXG5cdFx0Ly8gSWYgZGlmZiBibG9jayBleHRlbmRzIHRvIGVuZCBvZiBkb2N1bWVudFxyXG5cdFx0aWYgKGN1cnJlbnREaWZmU3RhcnQgIT09IHVuZGVmaW5lZCkge1xyXG5cdFx0XHRpZiAoZG9jdW1lbnQubGluZUNvdW50IC0gY3VycmVudERpZmZTdGFydCA+IDEpIHtcclxuXHRcdFx0XHRyYW5nZXMucHVzaChuZXcgdnNjb2RlLkZvbGRpbmdSYW5nZShcclxuXHRcdFx0XHRcdGN1cnJlbnREaWZmU3RhcnQsXHJcblx0XHRcdFx0XHRkb2N1bWVudC5saW5lQ291bnQgLSAxXHJcblx0XHRcdFx0KSk7XHJcblx0XHRcdH1cclxuXHRcdH1cclxuXHJcblx0XHRyZXR1cm4gcmFuZ2VzO1xyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtBLGFBQXdCO0FBRWpCLE1BQU0seUJBQWdFO0FBQUEsRUFFNUUscUJBQ0MsVUFDQSxVQUNBLFFBQytDO0FBQy9DLFVBQU0sU0FBZ0MsQ0FBQztBQUV2QyxRQUFJO0FBQ0osUUFBSTtBQUVKLGFBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxXQUFXLEtBQUs7QUFDNUMsWUFBTSxPQUFPLFNBQVMsT0FBTyxDQUFDO0FBQzlCLFlBQU0sV0FBVyxLQUFLO0FBR3RCLFVBQUksU0FBUyxXQUFXLEdBQUcsR0FBRztBQUU3QixZQUFJLHFCQUFxQixRQUFXO0FBRW5DLGNBQUksSUFBSSxtQkFBbUIsR0FBRztBQUM3QixtQkFBTyxLQUFLLElBQUksT0FBTyxhQUFhLGtCQUFrQixJQUFJLENBQUMsQ0FBQztBQUFBLFVBQzdEO0FBQ0EsNkJBQW1CO0FBQUEsUUFDcEI7QUFFQSxZQUFJLHNCQUFzQixRQUFXO0FBQ3BDLDhCQUFvQjtBQUFBLFFBQ3JCO0FBQUEsTUFDRCxPQUFPO0FBRU4sWUFBSSxzQkFBc0IsUUFBVztBQUVwQyxjQUFJLElBQUksb0JBQW9CLEdBQUc7QUFDOUIsbUJBQU8sS0FBSyxJQUFJLE9BQU87QUFBQSxjQUN0QjtBQUFBLGNBQ0EsSUFBSTtBQUFBLGNBQ0osT0FBTyxpQkFBaUI7QUFBQSxZQUN6QixDQUFDO0FBQUEsVUFDRjtBQUNBLDhCQUFvQjtBQUFBLFFBQ3JCO0FBQUEsTUFDRDtBQUdBLFVBQUksU0FBUyxXQUFXLGFBQWEsR0FBRztBQUV2QyxZQUFJLHFCQUFxQixRQUFXO0FBRW5DLGNBQUksSUFBSSxtQkFBbUIsR0FBRztBQUM3QixtQkFBTyxLQUFLLElBQUksT0FBTyxhQUFhLGtCQUFrQixJQUFJLENBQUMsQ0FBQztBQUFBLFVBQzdEO0FBQUEsUUFDRDtBQUVBLDJCQUFtQjtBQUFBLE1BQ3BCO0FBQUEsSUFDRDtBQUtBLFFBQUksc0JBQXNCLFFBQVc7QUFDcEMsVUFBSSxTQUFTLFlBQVksb0JBQW9CLEdBQUc7QUFDL0MsZUFBTyxLQUFLLElBQUksT0FBTztBQUFBLFVBQ3RCO0FBQUEsVUFDQSxTQUFTLFlBQVk7QUFBQSxVQUNyQixPQUFPLGlCQUFpQjtBQUFBLFFBQ3pCLENBQUM7QUFBQSxNQUNGO0FBQUEsSUFDRDtBQUdBLFFBQUkscUJBQXFCLFFBQVc7QUFDbkMsVUFBSSxTQUFTLFlBQVksbUJBQW1CLEdBQUc7QUFDOUMsZUFBTyxLQUFLLElBQUksT0FBTztBQUFBLFVBQ3RCO0FBQUEsVUFDQSxTQUFTLFlBQVk7QUFBQSxRQUN0QixDQUFDO0FBQUEsTUFDRjtBQUFBLElBQ0Q7QUFFQSxXQUFPO0FBQUEsRUFDUjtBQUNEOyIsCiAgIm5hbWVzIjogW10KfQo=
