"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var import_mocha = require("mocha");
var assert = __toESM(require("assert"));
var vscode = __toESM(require("vscode"));
var import_foldingProvider = require("../foldingProvider");
suite("GitCommitFoldingProvider", () => {
  function createMockDocument(content) {
    const lines = content.split("\n");
    return {
      lineCount: lines.length,
      lineAt: (index) => ({
        text: lines[index] || "",
        lineNumber: index
      })
    };
  }
  const mockContext = {};
  const mockToken = { isCancellationRequested: false };
  test("empty document returns no folding ranges", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const doc = createMockDocument("");
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(Array.isArray(ranges) ? ranges.length : 0, 0);
  });
  test("single line document returns no folding ranges", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const doc = createMockDocument("commit message");
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(Array.isArray(ranges) ? ranges.length : 0, 0);
  });
  test("single comment line returns no folding ranges", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const doc = createMockDocument("# Comment");
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(Array.isArray(ranges) ? ranges.length : 0, 0);
  });
  test("two comment lines create one folding range", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "# Comment 1\n# Comment 2";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 1);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
  });
  test("multiple comment lines create one folding range", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "# Comment 1\n# Comment 2\n# Comment 3\n# Comment 4";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 3);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
  });
  test("comment block followed by content", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "# Comment 1\n# Comment 2\nCommit message";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 1);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
  });
  test("comment block at end of document", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "Commit message\n\n# Comment 1\n# Comment 2";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 2);
    assert.strictEqual(ranges[0].end, 3);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
  });
  test("multiple separated comment blocks", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "# Comment 1\n# Comment 2\n\nCommit message\n\n# Comment 3\n# Comment 4";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 2);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 1);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
    assert.strictEqual(ranges[1].start, 5);
    assert.strictEqual(ranges[1].end, 6);
    assert.strictEqual(ranges[1].kind, vscode.FoldingRangeKind.Comment);
  });
  test("single diff line returns no folding ranges", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const doc = createMockDocument("diff --git a/file.txt b/file.txt");
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(Array.isArray(ranges) ? ranges.length : 0, 0);
  });
  test("diff block with content creates folding range", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = "diff --git a/file.txt b/file.txt\nindex 1234..5678\n--- a/file.txt\n+++ b/file.txt";
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 3);
    assert.strictEqual(ranges[0].kind, void 0);
  });
  test("multiple diff blocks", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = [
      "diff --git a/file1.txt b/file1.txt",
      "--- a/file1.txt",
      "+++ b/file1.txt",
      "diff --git a/file2.txt b/file2.txt",
      "--- a/file2.txt",
      "+++ b/file2.txt"
    ].join("\n");
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 2);
    assert.strictEqual(ranges[0].start, 0);
    assert.strictEqual(ranges[0].end, 2);
    assert.strictEqual(ranges[1].start, 3);
    assert.strictEqual(ranges[1].end, 5);
  });
  test("diff block at end of document", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = [
      "Commit message",
      "",
      "diff --git a/file.txt b/file.txt",
      "--- a/file.txt",
      "+++ b/file.txt"
    ].join("\n");
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].start, 2);
    assert.strictEqual(ranges[0].end, 4);
  });
  test("realistic git commit message with comments and verbose diff", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = [
      "Add folding support for git commit messages",
      "",
      "# Please enter the commit message for your changes. Lines starting",
      "# with '#' will be ignored, and an empty message aborts the commit.",
      "#",
      "# On branch main",
      "# Changes to be committed:",
      "#	modified:   extension.ts",
      "#	new file:   foldingProvider.ts",
      "#",
      "# ------------------------ >8 ------------------------",
      "# Do not modify or remove the line above.",
      "# Everything below it will be ignored.",
      "diff --git a/extensions/git-base/src/extension.ts b/extensions/git-base/src/extension.ts",
      "index 17ffb89..453d8f7 100644",
      "--- a/extensions/git-base/src/extension.ts",
      "+++ b/extensions/git-base/src/extension.ts",
      "@@ -3,14 +3,20 @@",
      " *  Licensed under the MIT License.",
      "-import { ExtensionContext } from 'vscode';",
      "+import { ExtensionContext, languages } from 'vscode';",
      "diff --git a/extensions/git-base/src/foldingProvider.ts b/extensions/git-base/src/foldingProvider.ts",
      "new file mode 100644",
      "index 0000000..2c4a9c3",
      "--- /dev/null",
      "+++ b/extensions/git-base/src/foldingProvider.ts"
    ].join("\n");
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 3);
    assert.strictEqual(ranges[0].start, 2);
    assert.strictEqual(ranges[0].end, 12);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
    assert.strictEqual(ranges[1].start, 13);
    assert.strictEqual(ranges[1].end, 20);
    assert.strictEqual(ranges[1].kind, void 0);
    assert.strictEqual(ranges[2].start, 21);
    assert.strictEqual(ranges[2].end, 25);
    assert.strictEqual(ranges[2].kind, void 0);
  });
  test("mixed comment and diff content", () => {
    const provider = new import_foldingProvider.GitCommitFoldingProvider();
    const content = [
      "Fix bug in parser",
      "",
      "# Comment 1",
      "# Comment 2",
      "",
      "diff --git a/file.txt b/file.txt",
      "--- a/file.txt",
      "+++ b/file.txt",
      "",
      "# Comment 3",
      "# Comment 4"
    ].join("\n");
    const doc = createMockDocument(content);
    const ranges = provider.provideFoldingRanges(doc, mockContext, mockToken);
    assert.strictEqual(ranges.length, 3);
    assert.strictEqual(ranges[0].start, 2);
    assert.strictEqual(ranges[0].end, 3);
    assert.strictEqual(ranges[0].kind, vscode.FoldingRangeKind.Comment);
    assert.strictEqual(ranges[1].start, 5);
    assert.strictEqual(ranges[1].end, 8);
    assert.strictEqual(ranges[1].kind, void 0);
    assert.strictEqual(ranges[2].start, 9);
    assert.strictEqual(ranges[2].end, 10);
    assert.strictEqual(ranges[2].kind, vscode.FoldingRangeKind.Comment);
  });
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxnaXQtYmFzZVxcc3JjXFx0ZXN0XFxmb2xkaW5nUHJvdmlkZXIudGVzdC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5pbXBvcnQgJ21vY2hhJztcclxuaW1wb3J0ICogYXMgYXNzZXJ0IGZyb20gJ2Fzc2VydCc7XHJcbmltcG9ydCAqIGFzIHZzY29kZSBmcm9tICd2c2NvZGUnO1xyXG5pbXBvcnQgeyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIgfSBmcm9tICcuLi9mb2xkaW5nUHJvdmlkZXInO1xyXG5cclxuc3VpdGUoJ0dpdENvbW1pdEZvbGRpbmdQcm92aWRlcicsICgpID0+IHtcclxuXHJcblx0ZnVuY3Rpb24gY3JlYXRlTW9ja0RvY3VtZW50KGNvbnRlbnQ6IHN0cmluZyk6IHZzY29kZS5UZXh0RG9jdW1lbnQge1xyXG5cdFx0Y29uc3QgbGluZXMgPSBjb250ZW50LnNwbGl0KCdcXG4nKTtcclxuXHRcdHJldHVybiB7XHJcblx0XHRcdGxpbmVDb3VudDogbGluZXMubGVuZ3RoLFxyXG5cdFx0XHRsaW5lQXQ6IChpbmRleDogbnVtYmVyKSA9PiAoe1xyXG5cdFx0XHRcdHRleHQ6IGxpbmVzW2luZGV4XSB8fCAnJyxcclxuXHRcdFx0XHRsaW5lTnVtYmVyOiBpbmRleFxyXG5cdFx0XHR9KSxcclxuXHRcdH0gYXMgdnNjb2RlLlRleHREb2N1bWVudDtcclxuXHR9XHJcblxyXG5cdGNvbnN0IG1vY2tDb250ZXh0OiB2c2NvZGUuRm9sZGluZ0NvbnRleHQgPSB7fSBhcyB2c2NvZGUuRm9sZGluZ0NvbnRleHQ7XHJcblx0Y29uc3QgbW9ja1Rva2VuOiB2c2NvZGUuQ2FuY2VsbGF0aW9uVG9rZW4gPSB7IGlzQ2FuY2VsbGF0aW9uUmVxdWVzdGVkOiBmYWxzZSB9IGFzIHZzY29kZS5DYW5jZWxsYXRpb25Ub2tlbjtcclxuXHJcblx0dGVzdCgnZW1wdHkgZG9jdW1lbnQgcmV0dXJucyBubyBmb2xkaW5nIHJhbmdlcycsICgpID0+IHtcclxuXHRcdGNvbnN0IHByb3ZpZGVyID0gbmV3IEdpdENvbW1pdEZvbGRpbmdQcm92aWRlcigpO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KCcnKTtcclxuXHRcdGNvbnN0IHJhbmdlcyA9IHByb3ZpZGVyLnByb3ZpZGVGb2xkaW5nUmFuZ2VzKGRvYywgbW9ja0NvbnRleHQsIG1vY2tUb2tlbik7XHJcblxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKEFycmF5LmlzQXJyYXkocmFuZ2VzKSA/IHJhbmdlcy5sZW5ndGggOiAwLCAwKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnc2luZ2xlIGxpbmUgZG9jdW1lbnQgcmV0dXJucyBubyBmb2xkaW5nIHJhbmdlcycsICgpID0+IHtcclxuXHRcdGNvbnN0IHByb3ZpZGVyID0gbmV3IEdpdENvbW1pdEZvbGRpbmdQcm92aWRlcigpO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KCdjb21taXQgbWVzc2FnZScpO1xyXG5cdFx0Y29uc3QgcmFuZ2VzID0gcHJvdmlkZXIucHJvdmlkZUZvbGRpbmdSYW5nZXMoZG9jLCBtb2NrQ29udGV4dCwgbW9ja1Rva2VuKTtcclxuXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwoQXJyYXkuaXNBcnJheShyYW5nZXMpID8gcmFuZ2VzLmxlbmd0aCA6IDAsIDApO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdzaW5nbGUgY29tbWVudCBsaW5lIHJldHVybnMgbm8gZm9sZGluZyByYW5nZXMnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGRvYyA9IGNyZWF0ZU1vY2tEb2N1bWVudCgnIyBDb21tZW50Jyk7XHJcblx0XHRjb25zdCByYW5nZXMgPSBwcm92aWRlci5wcm92aWRlRm9sZGluZ1Jhbmdlcyhkb2MsIG1vY2tDb250ZXh0LCBtb2NrVG9rZW4pO1xyXG5cclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChBcnJheS5pc0FycmF5KHJhbmdlcykgPyByYW5nZXMubGVuZ3RoIDogMCwgMCk7XHJcblx0fSk7XHJcblxyXG5cdHRlc3QoJ3R3byBjb21tZW50IGxpbmVzIGNyZWF0ZSBvbmUgZm9sZGluZyByYW5nZScsICgpID0+IHtcclxuXHRcdGNvbnN0IHByb3ZpZGVyID0gbmV3IEdpdENvbW1pdEZvbGRpbmdQcm92aWRlcigpO1xyXG5cdFx0Y29uc3QgY29udGVudCA9ICcjIENvbW1lbnQgMVxcbiMgQ29tbWVudCAyJztcclxuXHRcdGNvbnN0IGRvYyA9IGNyZWF0ZU1vY2tEb2N1bWVudChjb250ZW50KTtcclxuXHRcdGNvbnN0IHJhbmdlcyA9IHByb3ZpZGVyLnByb3ZpZGVGb2xkaW5nUmFuZ2VzKGRvYywgbW9ja0NvbnRleHQsIG1vY2tUb2tlbikgYXMgdnNjb2RlLkZvbGRpbmdSYW5nZVtdO1xyXG5cclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXMubGVuZ3RoLCAxKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uc3RhcnQsIDApO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5lbmQsIDEpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5raW5kLCB2c2NvZGUuRm9sZGluZ1JhbmdlS2luZC5Db21tZW50KTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnbXVsdGlwbGUgY29tbWVudCBsaW5lcyBjcmVhdGUgb25lIGZvbGRpbmcgcmFuZ2UnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGNvbnRlbnQgPSAnIyBDb21tZW50IDFcXG4jIENvbW1lbnQgMlxcbiMgQ29tbWVudCAzXFxuIyBDb21tZW50IDQnO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KGNvbnRlbnQpO1xyXG5cdFx0Y29uc3QgcmFuZ2VzID0gcHJvdmlkZXIucHJvdmlkZUZvbGRpbmdSYW5nZXMoZG9jLCBtb2NrQ29udGV4dCwgbW9ja1Rva2VuKSBhcyB2c2NvZGUuRm9sZGluZ1JhbmdlW107XHJcblxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlcy5sZW5ndGgsIDEpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5zdGFydCwgMCk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmVuZCwgMyk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdjb21tZW50IGJsb2NrIGZvbGxvd2VkIGJ5IGNvbnRlbnQnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGNvbnRlbnQgPSAnIyBDb21tZW50IDFcXG4jIENvbW1lbnQgMlxcbkNvbW1pdCBtZXNzYWdlJztcclxuXHRcdGNvbnN0IGRvYyA9IGNyZWF0ZU1vY2tEb2N1bWVudChjb250ZW50KTtcclxuXHRcdGNvbnN0IHJhbmdlcyA9IHByb3ZpZGVyLnByb3ZpZGVGb2xkaW5nUmFuZ2VzKGRvYywgbW9ja0NvbnRleHQsIG1vY2tUb2tlbikgYXMgdnNjb2RlLkZvbGRpbmdSYW5nZVtdO1xyXG5cclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXMubGVuZ3RoLCAxKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uc3RhcnQsIDApO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5lbmQsIDEpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5raW5kLCB2c2NvZGUuRm9sZGluZ1JhbmdlS2luZC5Db21tZW50KTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnY29tbWVudCBibG9jayBhdCBlbmQgb2YgZG9jdW1lbnQnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGNvbnRlbnQgPSAnQ29tbWl0IG1lc3NhZ2VcXG5cXG4jIENvbW1lbnQgMVxcbiMgQ29tbWVudCAyJztcclxuXHRcdGNvbnN0IGRvYyA9IGNyZWF0ZU1vY2tEb2N1bWVudChjb250ZW50KTtcclxuXHRcdGNvbnN0IHJhbmdlcyA9IHByb3ZpZGVyLnByb3ZpZGVGb2xkaW5nUmFuZ2VzKGRvYywgbW9ja0NvbnRleHQsIG1vY2tUb2tlbikgYXMgdnNjb2RlLkZvbGRpbmdSYW5nZVtdO1xyXG5cclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXMubGVuZ3RoLCAxKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uc3RhcnQsIDIpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5lbmQsIDMpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5raW5kLCB2c2NvZGUuRm9sZGluZ1JhbmdlS2luZC5Db21tZW50KTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnbXVsdGlwbGUgc2VwYXJhdGVkIGNvbW1lbnQgYmxvY2tzJywgKCkgPT4ge1xyXG5cdFx0Y29uc3QgcHJvdmlkZXIgPSBuZXcgR2l0Q29tbWl0Rm9sZGluZ1Byb3ZpZGVyKCk7XHJcblx0XHRjb25zdCBjb250ZW50ID0gJyMgQ29tbWVudCAxXFxuIyBDb21tZW50IDJcXG5cXG5Db21taXQgbWVzc2FnZVxcblxcbiMgQ29tbWVudCAzXFxuIyBDb21tZW50IDQnO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KGNvbnRlbnQpO1xyXG5cdFx0Y29uc3QgcmFuZ2VzID0gcHJvdmlkZXIucHJvdmlkZUZvbGRpbmdSYW5nZXMoZG9jLCBtb2NrQ29udGV4dCwgbW9ja1Rva2VuKSBhcyB2c2NvZGUuRm9sZGluZ1JhbmdlW107XHJcblxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlcy5sZW5ndGgsIDIpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5zdGFydCwgMCk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmVuZCwgMSk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5zdGFydCwgNSk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzFdLmVuZCwgNik7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzFdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdzaW5nbGUgZGlmZiBsaW5lIHJldHVybnMgbm8gZm9sZGluZyByYW5nZXMnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGRvYyA9IGNyZWF0ZU1vY2tEb2N1bWVudCgnZGlmZiAtLWdpdCBhL2ZpbGUudHh0IGIvZmlsZS50eHQnKTtcclxuXHRcdGNvbnN0IHJhbmdlcyA9IHByb3ZpZGVyLnByb3ZpZGVGb2xkaW5nUmFuZ2VzKGRvYywgbW9ja0NvbnRleHQsIG1vY2tUb2tlbik7XHJcblxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKEFycmF5LmlzQXJyYXkocmFuZ2VzKSA/IHJhbmdlcy5sZW5ndGggOiAwLCAwKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnZGlmZiBibG9jayB3aXRoIGNvbnRlbnQgY3JlYXRlcyBmb2xkaW5nIHJhbmdlJywgKCkgPT4ge1xyXG5cdFx0Y29uc3QgcHJvdmlkZXIgPSBuZXcgR2l0Q29tbWl0Rm9sZGluZ1Byb3ZpZGVyKCk7XHJcblx0XHRjb25zdCBjb250ZW50ID0gJ2RpZmYgLS1naXQgYS9maWxlLnR4dCBiL2ZpbGUudHh0XFxuaW5kZXggMTIzNC4uNTY3OFxcbi0tLSBhL2ZpbGUudHh0XFxuKysrIGIvZmlsZS50eHQnO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KGNvbnRlbnQpO1xyXG5cdFx0Y29uc3QgcmFuZ2VzID0gcHJvdmlkZXIucHJvdmlkZUZvbGRpbmdSYW5nZXMoZG9jLCBtb2NrQ29udGV4dCwgbW9ja1Rva2VuKSBhcyB2c2NvZGUuRm9sZGluZ1JhbmdlW107XHJcblxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlcy5sZW5ndGgsIDEpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5zdGFydCwgMCk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmVuZCwgMyk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmtpbmQsIHVuZGVmaW5lZCk7IC8vIERpZmYgYmxvY2tzIGRvbid0IGhhdmUgYSBzcGVjaWZpYyBraW5kXHJcblx0fSk7XHJcblxyXG5cdHRlc3QoJ211bHRpcGxlIGRpZmYgYmxvY2tzJywgKCkgPT4ge1xyXG5cdFx0Y29uc3QgcHJvdmlkZXIgPSBuZXcgR2l0Q29tbWl0Rm9sZGluZ1Byb3ZpZGVyKCk7XHJcblx0XHRjb25zdCBjb250ZW50ID0gW1xyXG5cdFx0XHQnZGlmZiAtLWdpdCBhL2ZpbGUxLnR4dCBiL2ZpbGUxLnR4dCcsXHJcblx0XHRcdCctLS0gYS9maWxlMS50eHQnLFxyXG5cdFx0XHQnKysrIGIvZmlsZTEudHh0JyxcclxuXHRcdFx0J2RpZmYgLS1naXQgYS9maWxlMi50eHQgYi9maWxlMi50eHQnLFxyXG5cdFx0XHQnLS0tIGEvZmlsZTIudHh0JyxcclxuXHRcdFx0JysrKyBiL2ZpbGUyLnR4dCdcclxuXHRcdF0uam9pbignXFxuJyk7XHJcblx0XHRjb25zdCBkb2MgPSBjcmVhdGVNb2NrRG9jdW1lbnQoY29udGVudCk7XHJcblx0XHRjb25zdCByYW5nZXMgPSBwcm92aWRlci5wcm92aWRlRm9sZGluZ1Jhbmdlcyhkb2MsIG1vY2tDb250ZXh0LCBtb2NrVG9rZW4pIGFzIHZzY29kZS5Gb2xkaW5nUmFuZ2VbXTtcclxuXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzLmxlbmd0aCwgMik7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLnN0YXJ0LCAwKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uZW5kLCAyKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMV0uc3RhcnQsIDMpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5lbmQsIDUpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdkaWZmIGJsb2NrIGF0IGVuZCBvZiBkb2N1bWVudCcsICgpID0+IHtcclxuXHRcdGNvbnN0IHByb3ZpZGVyID0gbmV3IEdpdENvbW1pdEZvbGRpbmdQcm92aWRlcigpO1xyXG5cdFx0Y29uc3QgY29udGVudCA9IFtcclxuXHRcdFx0J0NvbW1pdCBtZXNzYWdlJyxcclxuXHRcdFx0JycsXHJcblx0XHRcdCdkaWZmIC0tZ2l0IGEvZmlsZS50eHQgYi9maWxlLnR4dCcsXHJcblx0XHRcdCctLS0gYS9maWxlLnR4dCcsXHJcblx0XHRcdCcrKysgYi9maWxlLnR4dCdcclxuXHRcdF0uam9pbignXFxuJyk7XHJcblx0XHRjb25zdCBkb2MgPSBjcmVhdGVNb2NrRG9jdW1lbnQoY29udGVudCk7XHJcblx0XHRjb25zdCByYW5nZXMgPSBwcm92aWRlci5wcm92aWRlRm9sZGluZ1Jhbmdlcyhkb2MsIG1vY2tDb250ZXh0LCBtb2NrVG9rZW4pIGFzIHZzY29kZS5Gb2xkaW5nUmFuZ2VbXTtcclxuXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzLmxlbmd0aCwgMSk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLnN0YXJ0LCAyKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uZW5kLCA0KTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgncmVhbGlzdGljIGdpdCBjb21taXQgbWVzc2FnZSB3aXRoIGNvbW1lbnRzIGFuZCB2ZXJib3NlIGRpZmYnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGNvbnRlbnQgPSBbXHJcblx0XHRcdCdBZGQgZm9sZGluZyBzdXBwb3J0IGZvciBnaXQgY29tbWl0IG1lc3NhZ2VzJyxcclxuXHRcdFx0JycsXHJcblx0XHRcdCcjIFBsZWFzZSBlbnRlciB0aGUgY29tbWl0IG1lc3NhZ2UgZm9yIHlvdXIgY2hhbmdlcy4gTGluZXMgc3RhcnRpbmcnLFxyXG5cdFx0XHQnIyB3aXRoIFxcJyNcXCcgd2lsbCBiZSBpZ25vcmVkLCBhbmQgYW4gZW1wdHkgbWVzc2FnZSBhYm9ydHMgdGhlIGNvbW1pdC4nLFxyXG5cdFx0XHQnIycsXHJcblx0XHRcdCcjIE9uIGJyYW5jaCBtYWluJyxcclxuXHRcdFx0JyMgQ2hhbmdlcyB0byBiZSBjb21taXR0ZWQ6JyxcclxuXHRcdFx0JyNcXHRtb2RpZmllZDogICBleHRlbnNpb24udHMnLFxyXG5cdFx0XHQnI1xcdG5ldyBmaWxlOiAgIGZvbGRpbmdQcm92aWRlci50cycsXHJcblx0XHRcdCcjJyxcclxuXHRcdFx0JyMgLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tID44IC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLScsXHJcblx0XHRcdCcjIERvIG5vdCBtb2RpZnkgb3IgcmVtb3ZlIHRoZSBsaW5lIGFib3ZlLicsXHJcblx0XHRcdCcjIEV2ZXJ5dGhpbmcgYmVsb3cgaXQgd2lsbCBiZSBpZ25vcmVkLicsXHJcblx0XHRcdCdkaWZmIC0tZ2l0IGEvZXh0ZW5zaW9ucy9naXQtYmFzZS9zcmMvZXh0ZW5zaW9uLnRzIGIvZXh0ZW5zaW9ucy9naXQtYmFzZS9zcmMvZXh0ZW5zaW9uLnRzJyxcclxuXHRcdFx0J2luZGV4IDE3ZmZiODkuLjQ1M2Q4ZjcgMTAwNjQ0JyxcclxuXHRcdFx0Jy0tLSBhL2V4dGVuc2lvbnMvZ2l0LWJhc2Uvc3JjL2V4dGVuc2lvbi50cycsXHJcblx0XHRcdCcrKysgYi9leHRlbnNpb25zL2dpdC1iYXNlL3NyYy9leHRlbnNpb24udHMnLFxyXG5cdFx0XHQnQEAgLTMsMTQgKzMsMjAgQEAnLFxyXG5cdFx0XHQnICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4nLFxyXG5cdFx0XHQnLWltcG9ydCB7IEV4dGVuc2lvbkNvbnRleHQgfSBmcm9tIFxcJ3ZzY29kZVxcJzsnLFxyXG5cdFx0XHQnK2ltcG9ydCB7IEV4dGVuc2lvbkNvbnRleHQsIGxhbmd1YWdlcyB9IGZyb20gXFwndnNjb2RlXFwnOycsXHJcblx0XHRcdCdkaWZmIC0tZ2l0IGEvZXh0ZW5zaW9ucy9naXQtYmFzZS9zcmMvZm9sZGluZ1Byb3ZpZGVyLnRzIGIvZXh0ZW5zaW9ucy9naXQtYmFzZS9zcmMvZm9sZGluZ1Byb3ZpZGVyLnRzJyxcclxuXHRcdFx0J25ldyBmaWxlIG1vZGUgMTAwNjQ0JyxcclxuXHRcdFx0J2luZGV4IDAwMDAwMDAuLjJjNGE5YzMnLFxyXG5cdFx0XHQnLS0tIC9kZXYvbnVsbCcsXHJcblx0XHRcdCcrKysgYi9leHRlbnNpb25zL2dpdC1iYXNlL3NyYy9mb2xkaW5nUHJvdmlkZXIudHMnXHJcblx0XHRdLmpvaW4oJ1xcbicpO1xyXG5cdFx0Y29uc3QgZG9jID0gY3JlYXRlTW9ja0RvY3VtZW50KGNvbnRlbnQpO1xyXG5cdFx0Y29uc3QgcmFuZ2VzID0gcHJvdmlkZXIucHJvdmlkZUZvbGRpbmdSYW5nZXMoZG9jLCBtb2NrQ29udGV4dCwgbW9ja1Rva2VuKSBhcyB2c2NvZGUuRm9sZGluZ1JhbmdlW107XHJcblxyXG5cdFx0Ly8gU2hvdWxkIGhhdmUgb25lIGNvbW1lbnQgYmxvY2sgYW5kIHR3byBkaWZmIGJsb2Nrc1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlcy5sZW5ndGgsIDMpO1xyXG5cclxuXHRcdC8vIENvbW1lbnQgYmxvY2sgKGxpbmVzIDItMTIpXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLnN0YXJ0LCAyKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMF0uZW5kLCAxMik7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cclxuXHRcdC8vIEZpcnN0IGRpZmYgYmxvY2sgKGxpbmVzIDEzLTIwKVxyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5zdGFydCwgMTMpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5lbmQsIDIwKTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMV0ua2luZCwgdW5kZWZpbmVkKTtcclxuXHJcblx0XHQvLyBTZWNvbmQgZGlmZiBibG9jayAobGluZXMgMjEtMjUpXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzJdLnN0YXJ0LCAyMSk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzJdLmVuZCwgMjUpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1syXS5raW5kLCB1bmRlZmluZWQpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdtaXhlZCBjb21tZW50IGFuZCBkaWZmIGNvbnRlbnQnLCAoKSA9PiB7XHJcblx0XHRjb25zdCBwcm92aWRlciA9IG5ldyBHaXRDb21taXRGb2xkaW5nUHJvdmlkZXIoKTtcclxuXHRcdGNvbnN0IGNvbnRlbnQgPSBbXHJcblx0XHRcdCdGaXggYnVnIGluIHBhcnNlcicsXHJcblx0XHRcdCcnLFxyXG5cdFx0XHQnIyBDb21tZW50IDEnLFxyXG5cdFx0XHQnIyBDb21tZW50IDInLFxyXG5cdFx0XHQnJyxcclxuXHRcdFx0J2RpZmYgLS1naXQgYS9maWxlLnR4dCBiL2ZpbGUudHh0JyxcclxuXHRcdFx0Jy0tLSBhL2ZpbGUudHh0JyxcclxuXHRcdFx0JysrKyBiL2ZpbGUudHh0JyxcclxuXHRcdFx0JycsXHJcblx0XHRcdCcjIENvbW1lbnQgMycsXHJcblx0XHRcdCcjIENvbW1lbnQgNCdcclxuXHRcdF0uam9pbignXFxuJyk7XHJcblx0XHRjb25zdCBkb2MgPSBjcmVhdGVNb2NrRG9jdW1lbnQoY29udGVudCk7XHJcblx0XHRjb25zdCByYW5nZXMgPSBwcm92aWRlci5wcm92aWRlRm9sZGluZ1Jhbmdlcyhkb2MsIG1vY2tDb250ZXh0LCBtb2NrVG9rZW4pIGFzIHZzY29kZS5Gb2xkaW5nUmFuZ2VbXTtcclxuXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzLmxlbmd0aCwgMyk7XHJcblxyXG5cdFx0Ly8gRmlyc3QgY29tbWVudCBibG9ja1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1swXS5zdGFydCwgMik7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmVuZCwgMyk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzBdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cclxuXHRcdC8vIERpZmYgYmxvY2tcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMV0uc3RhcnQsIDUpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5lbmQsIDgpO1xyXG5cdFx0YXNzZXJ0LnN0cmljdEVxdWFsKHJhbmdlc1sxXS5raW5kLCB1bmRlZmluZWQpO1xyXG5cclxuXHRcdC8vIFNlY29uZCBjb21tZW50IGJsb2NrXHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzJdLnN0YXJ0LCA5KTtcclxuXHRcdGFzc2VydC5zdHJpY3RFcXVhbChyYW5nZXNbMl0uZW5kLCAxMCk7XHJcblx0XHRhc3NlcnQuc3RyaWN0RXF1YWwocmFuZ2VzWzJdLmtpbmQsIHZzY29kZS5Gb2xkaW5nUmFuZ2VLaW5kLkNvbW1lbnQpO1xyXG5cdH0pO1xyXG59KTtcclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFLQSxtQkFBTztBQUNQLGFBQXdCO0FBQ3hCLGFBQXdCO0FBQ3hCLDZCQUF5QztBQUV6QyxNQUFNLDRCQUE0QixNQUFNO0FBRXZDLFdBQVMsbUJBQW1CLFNBQXNDO0FBQ2pFLFVBQU0sUUFBUSxRQUFRLE1BQU0sSUFBSTtBQUNoQyxXQUFPO0FBQUEsTUFDTixXQUFXLE1BQU07QUFBQSxNQUNqQixRQUFRLENBQUMsV0FBbUI7QUFBQSxRQUMzQixNQUFNLE1BQU0sS0FBSyxLQUFLO0FBQUEsUUFDdEIsWUFBWTtBQUFBLE1BQ2I7QUFBQSxJQUNEO0FBQUEsRUFDRDtBQUVBLFFBQU0sY0FBcUMsQ0FBQztBQUM1QyxRQUFNLFlBQXNDLEVBQUUseUJBQXlCLE1BQU07QUFFN0UsT0FBSyw0Q0FBNEMsTUFBTTtBQUN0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
