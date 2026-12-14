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
var assert = __toESM(require("assert"));
var import_jsdom = require("jsdom");
var import_linkify = require("../linkify");
const dom = new import_jsdom.JSDOM();
global.document = dom.window.document;
suite("Notebook builtin output link detection", () => {
  import_linkify.LinkDetector.injectedHtmlCreator = (value) => value;
  test("no links", () => {
    const htmlWithLinks = (0, import_linkify.linkify)("hello", { linkifyFilePaths: true, trustHtml: true }, true);
    assert.equal(htmlWithLinks.innerHTML, "hello");
  });
  test("web link detection", () => {
    const htmlWithLinks = (0, import_linkify.linkify)("something www.example.com something", { linkifyFilePaths: true, trustHtml: true }, true);
    const htmlWithLinks2 = (0, import_linkify.linkify)("something www.example.com something", { linkifyFilePaths: false, trustHtml: false }, true);
    assert.equal(htmlWithLinks.innerHTML, 'something <a href="www.example.com">www.example.com</a> something');
    assert.equal(htmlWithLinks.textContent, "something www.example.com something");
    assert.equal(htmlWithLinks2.innerHTML, 'something <a href="www.example.com">www.example.com</a> something');
    assert.equal(htmlWithLinks2.textContent, "something www.example.com something");
  });
  test("html link detection", () => {
    const htmlWithLinks = (0, import_linkify.linkify)('something <a href="www.example.com">link</a> something', { linkifyFilePaths: true, trustHtml: true }, true);
    const htmlWithLinks2 = (0, import_linkify.linkify)('something <a href="www.example.com">link</a> something', { linkifyFilePaths: false, trustHtml: true }, true);
    assert.equal(htmlWithLinks.innerHTML, 'something <span><a href="www.example.com">link</a></span> something');
    assert.equal(htmlWithLinks.textContent, "something link something");
    assert.equal(htmlWithLinks2.innerHTML, 'something <span><a href="www.example.com">link</a></span> something');
    assert.equal(htmlWithLinks2.textContent, "something link something");
  });
  test("html link without trust", () => {
    const htmlWithLinks = (0, import_linkify.linkify)('something <a href="file.py">link</a> something', { linkifyFilePaths: true, trustHtml: false }, true);
    assert.equal(htmlWithLinks.innerHTML, 'something &lt;a href="file.py"&gt;link&lt;/a&gt; something');
    assert.equal(htmlWithLinks.textContent, 'something <a href="file.py">link</a> something');
  });
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcdGVzdFxcbGlua2lmeS50ZXN0LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuXHJcbmltcG9ydCAqIGFzIGFzc2VydCBmcm9tICdhc3NlcnQnO1xyXG5pbXBvcnQgeyBKU0RPTSB9IGZyb20gJ2pzZG9tJztcclxuaW1wb3J0IHsgTGlua0RldGVjdG9yLCBsaW5raWZ5IH0gZnJvbSAnLi4vbGlua2lmeSc7XHJcblxyXG5jb25zdCBkb20gPSBuZXcgSlNET00oKTtcclxuZ2xvYmFsLmRvY3VtZW50ID0gZG9tLndpbmRvdy5kb2N1bWVudDtcclxuXHJcbnN1aXRlKCdOb3RlYm9vayBidWlsdGluIG91dHB1dCBsaW5rIGRldGVjdGlvbicsICgpID0+IHtcclxuXHJcblx0TGlua0RldGVjdG9yLmluamVjdGVkSHRtbENyZWF0b3IgPSAodmFsdWU6IHN0cmluZykgPT4gdmFsdWU7XHJcblxyXG5cdHRlc3QoJ25vIGxpbmtzJywgKCkgPT4ge1xyXG5cdFx0Y29uc3QgaHRtbFdpdGhMaW5rcyA9IGxpbmtpZnkoJ2hlbGxvJywgeyBsaW5raWZ5RmlsZVBhdGhzOiB0cnVlLCB0cnVzdEh0bWw6IHRydWUgfSwgdHJ1ZSk7XHJcblx0XHRhc3NlcnQuZXF1YWwoaHRtbFdpdGhMaW5rcy5pbm5lckhUTUwsICdoZWxsbycpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCd3ZWIgbGluayBkZXRlY3Rpb24nLCAoKSA9PiB7XHJcblx0XHRjb25zdCBodG1sV2l0aExpbmtzID0gbGlua2lmeSgnc29tZXRoaW5nIHd3dy5leGFtcGxlLmNvbSBzb21ldGhpbmcnLCB7IGxpbmtpZnlGaWxlUGF0aHM6IHRydWUsIHRydXN0SHRtbDogdHJ1ZSB9LCB0cnVlKTtcclxuXHRcdGNvbnN0IGh0bWxXaXRoTGlua3MyID0gbGlua2lmeSgnc29tZXRoaW5nIHd3dy5leGFtcGxlLmNvbSBzb21ldGhpbmcnLCB7IGxpbmtpZnlGaWxlUGF0aHM6IGZhbHNlLCB0cnVzdEh0bWw6IGZhbHNlIH0sIHRydWUpO1xyXG5cclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzLmlubmVySFRNTCwgJ3NvbWV0aGluZyA8YSBocmVmPVwid3d3LmV4YW1wbGUuY29tXCI+d3d3LmV4YW1wbGUuY29tPC9hPiBzb21ldGhpbmcnKTtcclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzLnRleHRDb250ZW50LCAnc29tZXRoaW5nIHd3dy5leGFtcGxlLmNvbSBzb21ldGhpbmcnKTtcclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzMi5pbm5lckhUTUwsICdzb21ldGhpbmcgPGEgaHJlZj1cInd3dy5leGFtcGxlLmNvbVwiPnd3dy5leGFtcGxlLmNvbTwvYT4gc29tZXRoaW5nJyk7XHJcblx0XHRhc3NlcnQuZXF1YWwoaHRtbFdpdGhMaW5rczIudGV4dENvbnRlbnQsICdzb21ldGhpbmcgd3d3LmV4YW1wbGUuY29tIHNvbWV0aGluZycpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdodG1sIGxpbmsgZGV0ZWN0aW9uJywgKCkgPT4ge1xyXG5cdFx0Y29uc3QgaHRtbFdpdGhMaW5rcyA9IGxpbmtpZnkoJ3NvbWV0aGluZyA8YSBocmVmPVwid3d3LmV4YW1wbGUuY29tXCI+bGluazwvYT4gc29tZXRoaW5nJywgeyBsaW5raWZ5RmlsZVBhdGhzOiB0cnVlLCB0cnVzdEh0bWw6IHRydWUgfSwgdHJ1ZSk7XHJcblx0XHRjb25zdCBodG1sV2l0aExpbmtzMiA9IGxpbmtpZnkoJ3NvbWV0aGluZyA8YSBocmVmPVwid3d3LmV4YW1wbGUuY29tXCI+bGluazwvYT4gc29tZXRoaW5nJywgeyBsaW5raWZ5RmlsZVBhdGhzOiBmYWxzZSwgdHJ1c3RIdG1sOiB0cnVlIH0sIHRydWUpO1xyXG5cclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzLmlubmVySFRNTCwgJ3NvbWV0aGluZyA8c3Bhbj48YSBocmVmPVwid3d3LmV4YW1wbGUuY29tXCI+bGluazwvYT48L3NwYW4+IHNvbWV0aGluZycpO1xyXG5cdFx0YXNzZXJ0LmVxdWFsKGh0bWxXaXRoTGlua3MudGV4dENvbnRlbnQsICdzb21ldGhpbmcgbGluayBzb21ldGhpbmcnKTtcclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzMi5pbm5lckhUTUwsICdzb21ldGhpbmcgPHNwYW4+PGEgaHJlZj1cInd3dy5leGFtcGxlLmNvbVwiPmxpbms8L2E+PC9zcGFuPiBzb21ldGhpbmcnKTtcclxuXHRcdGFzc2VydC5lcXVhbChodG1sV2l0aExpbmtzMi50ZXh0Q29udGVudCwgJ3NvbWV0aGluZyBsaW5rIHNvbWV0aGluZycpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdodG1sIGxpbmsgd2l0aG91dCB0cnVzdCcsICgpID0+IHtcclxuXHRcdGNvbnN0IGh0bWxXaXRoTGlua3MgPSBsaW5raWZ5KCdzb21ldGhpbmcgPGEgaHJlZj1cImZpbGUucHlcIj5saW5rPC9hPiBzb21ldGhpbmcnLCB7IGxpbmtpZnlGaWxlUGF0aHM6IHRydWUsIHRydXN0SHRtbDogZmFsc2UgfSwgdHJ1ZSk7XHJcblxyXG5cdFx0YXNzZXJ0LmVxdWFsKGh0bWxXaXRoTGlua3MuaW5uZXJIVE1MLCAnc29tZXRoaW5nICZsdDthIGhyZWY9XCJmaWxlLnB5XCImZ3Q7bGluayZsdDsvYSZndDsgc29tZXRoaW5nJyk7XHJcblx0XHRhc3NlcnQuZXF1YWwoaHRtbFdpdGhMaW5rcy50ZXh0Q29udGVudCwgJ3NvbWV0aGluZyA8YSBocmVmPVwiZmlsZS5weVwiPmxpbms8L2E+IHNvbWV0aGluZycpO1xyXG5cdH0pO1xyXG59KTtcclxuXHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBS0EsYUFBd0I7QUFDeEIsbUJBQXNCO0FBQ3RCLHFCQUFzQztBQUV0QyxNQUFNLE1BQU0sSUFBSSxtQkFBTTtBQUN0QixPQUFPLFdBQVcsSUFBSSxPQUFPO0FBRTdCLE1BQU0sMENBQTBDLE1BQU07QUFFckQsOEJBQWEsc0JBQXNCLENBQUMsVUFBa0I7QUFFdEQsT0FBSyxZQUFZLE1BQU07QUFDdEIsVUFBTSxvQkFBZ0Isd0JBQVEsU0FBUyxFQUFFLGtCQUFrQixNQUFNLFdBQVcsS0FBSyxHQUFHLElBQUk7QUFDeEYsV0FBTyxNQUFNLGNBQWMsV0FBVyxPQUFPO0FBQUEsRUFDOUMsQ0FBQztBQUVELE9BQUssc0JBQXNCLE1BQU07QUFDaEMsVUFBTSxvQkFBZ0Isd0JBQVEsdUNBQXVDLEVBQUUsa0JBQWtCLE1BQU0sV0FBVyxLQUFLLEdBQUcsSUFBSTtBQUN0SCxVQUFNLHFCQUFpQix3QkFBUSx1Q0FBdUMsRUFBRSxrQkFBa0IsT0FBTyxXQUFXLE1BQU0sR0FBRyxJQUFJO0FBRXpILFdBQU8sTUFBTSxjQUFjLFdBQVcsbUVBQW1FO0FBQ3pHLFdBQU8sTUFBTSxjQUFjLGFBQWEscUNBQXFDO0FBQzdFLFdBQU8sTUFBTSxlQUFlLFdBQVcsbUVBQW1FO0FBQzFHLFdBQU8sTUFBTSxlQUFlLGFBQWEscUNBQXFDO0FBQUEsRUFDL0UsQ0FBQztBQUVELE9BQUssdUJBQXVCLE1BQU07QUFDakMsVUFBTSxvQkFBZ0Isd0JBQVEsMERBQTBELEVBQUUsa0JBQWtCLE1BQU0sV0FBVyxLQUFLLEdBQUcsSUFBSTtBQUN6SSxVQUFNLHFCQUFpQix3QkFBUSwwREFBMEQsRUFBRSxrQkFBa0IsT0FBTyxXQUFXLEtBQUssR0FBRyxJQUFJO0FBRTNJLFdBQU8sTUFBTSxjQUFjLFdBQVcscUVBQXFFO0FBQzNHLFdBQU8sTUFBTSxjQUFjLGFBQWEsMEJBQTBCO0FBQ2xFLFdBQU8sTUFBTSxlQUFlLFdBQVcscUVBQXFFO0FBQzVHLFdBQU8sTUFBTSxlQUFlLGFBQWEsMEJBQTBCO0FBQUEsRUFDcEUsQ0FBQztBQUVELE9BQUssMkJBQTJCLE1BQU07QUFDckMsVUFBTSxvQkFBZ0Isd0JBQVEsa0RBQWtELEVBQUUsa0JBQWtCLE1BQU0sV0FBVyxNQUFNLEdBQUcsSUFBSTtBQUVsSSxXQUFPLE1BQU0sY0FBYyxXQUFXLDREQUE0RDtBQUNsRyxXQUFPLE1BQU0sY0FBYyxhQUFhLGdEQUFnRDtBQUFBLEVBQ3pGLENBQUM7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
