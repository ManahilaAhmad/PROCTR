"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var assert = __toESM(require("assert"));
var import__ = require("..");
var import_jsdom = require("jsdom");
var import_linkify = require("../linkify");
const dom = new import_jsdom.JSDOM();
global.document = dom.window.document;
suite("Notebook builtin output renderer", () => {
  const error = {
    name: "TypeError",
    message: "Expected type `str`, but received type `<class 'int'>`",
    stack: "\x1B[1;31m---------------------------------------------------------------------------\x1B[0m\x1B[1;31mTypeError\x1B[0m                                 Traceback (most recent call last)\x1B[1;32mc:\\src\\test\\ws1\\testing.py\x1B[0m in \x1B[0;36mline 2\n\x1B[0;32m      <a href='file:///c%3A/src/test/ws1/testing.py?line=34'>35</a>\x1B[0m \x1B[39m# %%\x1B[39;00m\n\x1B[1;32m----> <a href='file:///c%3A/src/test/ws1/testing.py?line=35'>36</a>\x1B[0m \x1B[39mraise\x1B[39;00m \x1B[39mTypeError\x1B[39;00m(\x1B[39m'\x1B[39m\x1B[39merror = f\x1B[39m\x1B[39m\"\x1B[39m\x1B[39mExpected type `str`, but received type `\x1B[39m\x1B[39m{\x1B[39m\x1B[39mtype(name)}`\x1B[39m\x1B[39m\"\x1B[39m\x1B[39m'\x1B[39m)\n\x1B[1;31mTypeError\x1B[0m: Expected type `str`, but received type `<class 'int'>`\""
  };
  const errorMimeType = "application/vnd.code.notebook.error";
  const stdoutMimeType = "application/vnd.code.notebook.stdout";
  const stderrMimeType = "application/vnd.code.notebook.stderr";
  const textLikeMimeTypes = [
    stdoutMimeType,
    stderrMimeType,
    "text/plain"
  ];
  const settingsChangedHandlers = [];
  function fireSettingsChange(options) {
    settingsChangedHandlers.forEach((handler) => handler(options));
  }
  function createContext(settings) {
    settingsChangedHandlers.length = 0;
    return {
      setState(_value) {
      },
      getState() {
        return void 0;
      },
      async getRenderer(_id) {
        return void 0;
      },
      settings: {
        outputWordWrap: true,
        outputScrolling: true,
        lineLimit: 30,
        ...settings
      },
      onDidChangeSettings(listener, _thisArgs, disposables) {
        settingsChangedHandlers.push(listener);
        const dispose = () => {
          settingsChangedHandlers.splice(settingsChangedHandlers.indexOf(listener), 1);
        };
        disposables?.push({ dispose });
        return {
          dispose
        };
      },
      workspace: {
        isTrusted: true
      }
    };
  }
  function createElement(elementType, classes) {
    const el = global.document.createElement(elementType);
    classes.forEach((c) => el.classList.add(c));
    return el;
  }
  class OutputHtml {
    constructor() {
      __publicField(this, "cell", createElement("div", ["cell_container"]));
      __publicField(this, "firstOutput");
      const outputContainer = createElement("div", ["output_container"]);
      const outputElement = createElement("div", ["output"]);
      this.cell.appendChild(outputContainer);
      outputContainer.appendChild(outputElement);
      this.firstOutput = outputElement;
    }
    get cellElement() {
      return this.cell;
    }
    getFirstOuputElement() {
      return this.firstOutput;
    }
    appendOutputElement() {
      const outputElement = createElement("div", ["output"]);
      const outputContainer = createElement("div", ["output_container"]);
      this.cell.appendChild(outputContainer);
      outputContainer.appendChild(outputElement);
      return outputElement;
    }
  }
  function createOutputItem(text, mime, id = "123", appendedText) {
    return {
      id,
      mime,
      appendedText() {
        return appendedText;
      },
      text() {
        return text;
      },
      blob() {
        return new Blob([text], { type: mime });
      },
      json() {
        return "{ }";
      },
      data() {
        return new Uint8Array();
      },
      metadata: {}
    };
  }
  textLikeMimeTypes.forEach((mimeType) => {
    test(`Render with wordwrap and scrolling for mimetype ${mimeType}`, async () => {
      const context = createContext({ outputWordWrap: true, outputScrolling: true });
      const renderer = await (0, import__.activate)(context);
      assert.ok(renderer, "Renderer not created");
      const outputElement = new OutputHtml().getFirstOuputElement();
      const outputItem = createOutputItem("content", mimeType);
      await renderer.renderOutputItem(outputItem, outputElement);
      const inserted = outputElement.firstChild;
      assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
      assert.ok(outputElement.classList.contains("remove-padding"), `Padding should be removed for scrollable outputs ${outputElement.classList}`);
      if (mimeType === "text/plain") {
        assert.ok(inserted.classList.contains("word-wrap"), `Word wrap should be enabled for text/plain ${outputElement.classList}`);
      } else {
        assert.ok(
          outputElement.classList.contains("word-wrap") && inserted.classList.contains("scrollable"),
          `output content classList should contain word-wrap and scrollable ${inserted.classList}`
        );
      }
      assert.ok(inserted.innerHTML.indexOf(">content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    });
    test(`Render without wordwrap or scrolling for mimetype ${mimeType}`, async () => {
      const context = createContext({ outputWordWrap: false, outputScrolling: false });
      const renderer = await (0, import__.activate)(context);
      assert.ok(renderer, "Renderer not created");
      const outputElement = new OutputHtml().getFirstOuputElement();
      const outputItem = createOutputItem("content", mimeType);
      await renderer.renderOutputItem(outputItem, outputElement);
      const inserted = outputElement.firstChild;
      assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
      assert.ok(outputElement.classList.contains("remove-padding"), `Padding should be removed for non-scrollable outputs: ${outputElement.classList}`);
      assert.ok(
        !outputElement.classList.contains("word-wrap") && !inserted.classList.contains("scrollable"),
        `output content classList should not contain word-wrap and scrollable ${inserted.classList}`
      );
      assert.ok(inserted.innerHTML.indexOf(">content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    });
    test(`Replace content in element for mimetype ${mimeType}`, async () => {
      const context = createContext();
      const renderer = await (0, import__.activate)(context);
      assert.ok(renderer, "Renderer not created");
      const outputElement = new OutputHtml().getFirstOuputElement();
      const outputItem = createOutputItem("content", mimeType);
      await renderer.renderOutputItem(outputItem, outputElement);
      const outputItem2 = createOutputItem("replaced content", mimeType);
      await renderer.renderOutputItem(outputItem2, outputElement);
      const inserted = outputElement.firstChild;
      assert.ok(inserted.innerHTML.indexOf(">content</") === -1, `Old content was not removed to output element: ${outputElement.innerHTML}`);
      assert.ok(inserted.innerHTML.indexOf(">replaced content</") !== -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    });
  });
  test("Append streaming output", async () => {
    const context = createContext({ outputWordWrap: false, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem("content", stdoutMimeType, "123", "ignoredAppend");
    await renderer.renderOutputItem(outputItem, outputElement);
    const outputItem2 = createOutputItem("content\nappended", stdoutMimeType, "123", "\nappended");
    await renderer.renderOutputItem(outputItem2, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted.innerHTML.indexOf(">content</") !== -1, `Previous content should still exist: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf("ignoredAppend") === -1, `Append value should not be used on first render: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">appended</") !== -1, `Content was not appended to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">content</") === inserted.innerHTML.lastIndexOf(">content</"), `Original content should not be duplicated: ${outputElement.innerHTML}`);
  });
  test(`Appending multiple streaming outputs`, async () => {
    const context = createContext({ outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const firstOutputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem(JSON.stringify(error), errorMimeType, "2");
    const outputItem3 = createOutputItem("second stream content", stdoutMimeType, "3");
    await renderer.renderOutputItem(outputItem1, firstOutputElement);
    const secondOutputElement = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem2, secondOutputElement);
    const thirdOutputElement = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem3, thirdOutputElement);
    const appendedItem1 = createOutputItem("", stdoutMimeType, "1", " appended1");
    await renderer.renderOutputItem(appendedItem1, firstOutputElement);
    const appendedItem3 = createOutputItem("", stdoutMimeType, "3", " appended3");
    await renderer.renderOutputItem(appendedItem3, thirdOutputElement);
    assert.ok(firstOutputElement.innerHTML.indexOf(">first stream content") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(firstOutputElement.innerHTML.indexOf("appended1") > -1, `Content was not appended to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(secondOutputElement.innerHTML.indexOf(">TypeError</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(thirdOutputElement.innerHTML.indexOf(">second stream content") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(thirdOutputElement.innerHTML.indexOf("appended3") > -1, `Content was not appended to output element: ${outputHtml.cellElement.innerHTML}`);
  });
  test("Append large streaming outputs", async () => {
    const context = createContext({ outputWordWrap: false, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const lotsOfLines = new Array(4998).fill("line").join("\n");
    const firstOuput = lotsOfLines + "expected1";
    const outputItem = createOutputItem(firstOuput, stdoutMimeType, "123");
    await renderer.renderOutputItem(outputItem, outputElement);
    const appended = "\n" + lotsOfLines + "expectedAppend";
    const outputItem2 = createOutputItem(firstOuput + appended, stdoutMimeType, "123", appended);
    await renderer.renderOutputItem(outputItem2, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted.innerHTML.indexOf("expected1") !== -1, `Last bit of previous content should still exist`);
    assert.ok(inserted.innerHTML.indexOf("expectedAppend") !== -1, `Content was not appended to output element`);
  });
  test("Streaming outputs larger than the line limit are truncated", async () => {
    const context = createContext({ outputWordWrap: false, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const lotsOfLines = new Array(11e3).fill("line").join("\n");
    const firstOuput = "shouldBeTruncated" + lotsOfLines + "expected1";
    const outputItem = createOutputItem(firstOuput, stdoutMimeType, "123");
    await renderer.renderOutputItem(outputItem, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted.innerHTML.indexOf("expected1") !== -1, `Last bit of content should exist`);
    assert.ok(inserted.innerHTML.indexOf("shouldBeTruncated") === -1, `Beginning content should be truncated`);
  });
  test(`Render filepath links in text output when enabled`, async () => {
    import_linkify.LinkDetector.injectedHtmlCreator = (value) => value;
    const context = createContext({ outputWordWrap: true, outputScrolling: true, linkifyFilePaths: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem("./dir/file.txt", stdoutMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(outputElement.innerHTML.indexOf('<a href="./dir/file.txt">') !== -1, `inner HTML:
 ${outputElement.innerHTML}`);
  });
  test(`No filepath links in text output when disabled`, async () => {
    import_linkify.LinkDetector.injectedHtmlCreator = (value) => value;
    const context = createContext({ outputWordWrap: true, outputScrolling: true, linkifyFilePaths: false });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem("./dir/file.txt", stdoutMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(outputElement.innerHTML.indexOf('<a href="./dir/file.txt">') === -1, `inner HTML:
 ${outputElement.innerHTML}`);
  });
  test(`Render with wordwrap and scrolling for error output`, async () => {
    import_linkify.LinkDetector.injectedHtmlCreator = (value) => value;
    const context = createContext({ outputWordWrap: true, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem(JSON.stringify(error), errorMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(outputElement.classList.contains("remove-padding"), "Padding should be removed for scrollable outputs");
    assert.ok(
      outputElement.classList.contains("word-wrap") && inserted.classList.contains("scrollable"),
      `output content classList should contain word-wrap and scrollable ${inserted.classList}`
    );
    assert.ok(inserted.innerHTML.indexOf(">Expected type `str`, but received type") > -1, `Content was not added to output element:
 ${outputElement.innerHTML}`);
    assert.ok(inserted.textContent.indexOf("Expected type `str`, but received type `<class 'int'>`") > -1, `Content was not added to output element:
 ${outputElement.textContent}`);
    assert.ok(inserted.textContent.indexOf("<a href") === -1, "HTML links should be rendered");
  });
  test(`Replace content in element for error output`, async () => {
    const context = createContext();
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem(JSON.stringify(error), errorMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    const error2 = { ...error, message: "new message", stack: "replaced content" };
    const outputItem2 = createOutputItem(JSON.stringify(error2), errorMimeType);
    await renderer.renderOutputItem(outputItem2, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted.innerHTML.indexOf("Expected type `str`, but received type") === -1, `Content was not removed from output element:
 ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">replaced content</") !== -1, `Content was not added to output element:
 ${outputElement.innerHTML}`);
  });
  test(`Multiple adjacent streaming outputs should be consolidated one element`, async () => {
    const context = createContext();
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const outputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem("second stream content", stdoutMimeType, "2");
    const outputItem3 = createOutputItem("third stream content", stderrMimeType, "3");
    await renderer.renderOutputItem(outputItem1, outputElement);
    await renderer.renderOutputItem(outputItem2, outputHtml.appendOutputElement());
    await renderer.renderOutputItem(outputItem3, outputHtml.appendOutputElement());
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">first stream content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">second stream content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">third stream content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
  });
  test(`Consolidated streaming outputs should replace matching outputs correctly`, async () => {
    const context = createContext({ outputScrolling: false });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const outputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem("second stream content", stdoutMimeType, "2");
    await renderer.renderOutputItem(outputItem1, outputElement);
    const secondOutput = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem2, secondOutput);
    const newOutputItem1 = createOutputItem("replaced content", stdoutMimeType, "2");
    await renderer.renderOutputItem(newOutputItem1, secondOutput);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">first stream content</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">replaced content</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">second stream content</") === -1, `Content was not replaced in output element: ${outputHtml.cellElement.innerHTML}`);
  });
  test(`Consolidated streaming outputs should append matching outputs correctly`, async () => {
    const context = createContext({ outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const outputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem("second stream content", stdoutMimeType, "2");
    await renderer.renderOutputItem(outputItem1, outputElement);
    const secondOutput = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem2, secondOutput);
    const appendingOutput = createOutputItem("", stdoutMimeType, "2", " appended");
    await renderer.renderOutputItem(appendingOutput, secondOutput);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">first stream content</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">second stream content") > -1, `Second content was not added to ouptut element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf("appended") > -1, `Content was not appended to ouptut element: ${outputHtml.cellElement.innerHTML}`);
  });
  test(`Streaming outputs interleaved with other mime types will produce separate outputs`, async () => {
    const context = createContext({ outputScrolling: false });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const firstOutputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem(JSON.stringify(error), errorMimeType, "2");
    const outputItem3 = createOutputItem("second stream content", stdoutMimeType, "3");
    await renderer.renderOutputItem(outputItem1, firstOutputElement);
    const secondOutputElement = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem2, secondOutputElement);
    const thirdOutputElement = outputHtml.appendOutputElement();
    await renderer.renderOutputItem(outputItem3, thirdOutputElement);
    assert.ok(firstOutputElement.innerHTML.indexOf(">first stream content</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(secondOutputElement.innerHTML.indexOf(">TypeError</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
    assert.ok(thirdOutputElement.innerHTML.indexOf(">second stream content</") > -1, `Content was not added to output element: ${outputHtml.cellElement.innerHTML}`);
  });
  test(`Multiple adjacent streaming outputs, rerendering the first should erase the rest`, async () => {
    const context = createContext();
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputHtml = new OutputHtml();
    const outputElement = outputHtml.getFirstOuputElement();
    const outputItem1 = createOutputItem("first stream content", stdoutMimeType, "1");
    const outputItem2 = createOutputItem("second stream content", stdoutMimeType, "2");
    const outputItem3 = createOutputItem("third stream content", stderrMimeType, "3");
    await renderer.renderOutputItem(outputItem1, outputElement);
    await renderer.renderOutputItem(outputItem2, outputHtml.appendOutputElement());
    await renderer.renderOutputItem(outputItem3, outputHtml.appendOutputElement());
    const newOutputItem1 = createOutputItem("replaced content", stderrMimeType, "1");
    await renderer.renderOutputItem(newOutputItem1, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">replaced content</") > -1, `Content was not added to output element: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">first stream content</") === -1, `Content was not cleared: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">second stream content</") === -1, `Content was not cleared: ${outputElement.innerHTML}`);
    assert.ok(inserted.innerHTML.indexOf(">third stream content</") === -1, `Content was not cleared: ${outputElement.innerHTML}`);
  });
  test(`Rendered output will wrap on settings change event`, async () => {
    const context = createContext({ outputWordWrap: false, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem("content", stdoutMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    fireSettingsChange({ outputWordWrap: true, outputScrolling: true });
    const inserted = outputElement.firstChild;
    assert.ok(
      outputElement.classList.contains("word-wrap") && inserted.classList.contains("scrollable"),
      `output content classList should contain word-wrap and scrollable ${inserted.classList}`
    );
  });
  test(`Settings event change listeners should not grow if output is re-rendered`, async () => {
    const context = createContext({ outputWordWrap: false });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    await renderer.renderOutputItem(createOutputItem("content", stdoutMimeType), outputElement);
    const handlerCount = settingsChangedHandlers.length;
    await renderer.renderOutputItem(createOutputItem("content", stdoutMimeType), outputElement);
    assert.equal(settingsChangedHandlers.length, handlerCount);
  });
  const rawIPythonError = {
    name: "NameError",
    message: `name 'x' is not defined`,
    stack: `\x1B[1;31m---------------------------------------------------------------------------\x1B[0m\x1B[1;31mNameError\x1B[0m                                 Traceback (most recent call last)Cell \x1B[1;32mIn[2], line 1\x1B[0m
\x1B[1;32m----> 1\x1B[0m \x1B[43mmyfunc\x1B[49m\x1B[43m(\x1B[49m\x1B[43m)\x1B[49m
Cell \x1B[1;32mIn[1], line 2\x1B[0m, in \x1B[0;36mmyfunc\x1B[1;34m()\x1B[0m
\x1B[0;32m      1\x1B[0m \x1B[38;5;28;01mdef\x1B[39;00m \x1B[38;5;21mmyfunc\x1B[39m():
\x1B[1;32m----> 2\x1B[0m     \x1B[38;5;28mprint\x1B[39m(\x1B[43mx\x1B[49m)
\x1B[1;31mNameError\x1B[0m: name 'x' is not defined`
  };
  test(`Should clean up raw IPython error stack traces`, async () => {
    import_linkify.LinkDetector.injectedHtmlCreator = (value) => value;
    const context = createContext({ outputWordWrap: true, outputScrolling: true });
    const renderer = await (0, import__.activate)(context);
    assert.ok(renderer, "Renderer not created");
    const outputElement = new OutputHtml().getFirstOuputElement();
    const outputItem = createOutputItem(JSON.stringify(rawIPythonError), errorMimeType);
    await renderer.renderOutputItem(outputItem, outputElement);
    const inserted = outputElement.firstChild;
    assert.ok(inserted, `nothing appended to output element: ${outputElement.innerHTML}`);
    assert.ok(outputElement.innerHTML.indexOf('class="code-background-colored"') === -1, `inner HTML:
 ${outputElement.innerHTML}`);
  });
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcdGVzdFxcbm90ZWJvb2tSZW5kZXJlci50ZXN0LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gKiAgQ29weXJpZ2h0IChjKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQuXHJcbiAqICBMaWNlbnNlZCB1bmRlciB0aGUgTUlUIExpY2Vuc2UuIFNlZSBMaWNlbnNlLnR4dCBpbiB0aGUgcHJvamVjdCByb290IGZvciBsaWNlbnNlIGluZm9ybWF0aW9uLlxyXG4gKi0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tKi9cclxuXHJcbmltcG9ydCAqIGFzIGFzc2VydCBmcm9tICdhc3NlcnQnO1xyXG5pbXBvcnQgeyBhY3RpdmF0ZSB9IGZyb20gJy4uJztcclxuaW1wb3J0IHsgUmVuZGVyZXJBcGkgfSBmcm9tICd2c2NvZGUtbm90ZWJvb2stcmVuZGVyZXInO1xyXG5pbXBvcnQgeyBJRGlzcG9zYWJsZSwgSVJpY2hSZW5kZXJDb250ZXh0LCBPdXRwdXRXaXRoQXBwZW5kLCBSZW5kZXJPcHRpb25zIH0gZnJvbSAnLi4vcmVuZGVyZXJUeXBlcyc7XHJcbmltcG9ydCB7IEpTRE9NIH0gZnJvbSAnanNkb20nO1xyXG5pbXBvcnQgeyBMaW5rRGV0ZWN0b3IgfSBmcm9tICcuLi9saW5raWZ5JztcclxuXHJcbmNvbnN0IGRvbSA9IG5ldyBKU0RPTSgpO1xyXG5nbG9iYWwuZG9jdW1lbnQgPSBkb20ud2luZG93LmRvY3VtZW50O1xyXG5cclxuc3VpdGUoJ05vdGVib29rIGJ1aWx0aW4gb3V0cHV0IHJlbmRlcmVyJywgKCkgPT4ge1xyXG5cclxuXHRjb25zdCBlcnJvciA9IHtcclxuXHRcdG5hbWU6ICdUeXBlRXJyb3InLFxyXG5cdFx0bWVzc2FnZTogJ0V4cGVjdGVkIHR5cGUgYHN0cmAsIGJ1dCByZWNlaXZlZCB0eXBlIGA8Y2xhc3MgXFwnaW50XFwnPmAnLFxyXG5cdFx0c3RhY2s6ICdcXHUwMDFiWzE7MzFtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXFx1MDAxYlswbScgK1xyXG5cdFx0XHQnXFx1MDAxYlsxOzMxbVR5cGVFcnJvclxcdTAwMWJbMG0gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBUcmFjZWJhY2sgKG1vc3QgcmVjZW50IGNhbGwgbGFzdCknICtcclxuXHRcdFx0J1xcdTAwMWJbMTszMm1jOlxcXFxzcmNcXFxcdGVzdFxcXFx3czFcXFxcdGVzdGluZy5weVxcdTAwMWJbMG0gaW4gXFx1MDAxYlswOzM2bWxpbmUgMlxcblxcdTAwMWJbMDszMm0gICAgICA8YSBocmVmPVxcJ2ZpbGU6Ly8vYyUzQS9zcmMvdGVzdC93czEvdGVzdGluZy5weT9saW5lPTM0XFwnPjM1PC9hPlxcdTAwMWJbMG0gXFx1MDAxYlszOW0jICUlXFx1MDAxYlszOTswMG1cXG5cXHUwMDFiWzE7MzJtLS0tLT4gPGEgaHJlZj1cXCdmaWxlOi8vL2MlM0Evc3JjL3Rlc3Qvd3MxL3Rlc3RpbmcucHk/bGluZT0zNVxcJz4zNjwvYT5cXHUwMDFiWzBtIFxcdTAwMWJbMzltcmFpc2VcXHUwMDFiWzM5OzAwbSBcXHUwMDFiWzM5bVR5cGVFcnJvclxcdTAwMWJbMzk7MDBtKFxcdTAwMWJbMzltXFwnXFx1MDAxYlszOW1cXHUwMDFiWzM5bWVycm9yID0gZlxcdTAwMWJbMzltXFx1MDAxYlszOW1cIlxcdTAwMWJbMzltXFx1MDAxYlszOW1FeHBlY3RlZCB0eXBlIGBzdHJgLCBidXQgcmVjZWl2ZWQgdHlwZSBgXFx1MDAxYlszOW1cXHUwMDFiWzM5bXtcXHUwMDFiWzM5bVxcdTAwMWJbMzltdHlwZShuYW1lKX1gXFx1MDAxYlszOW1cXHUwMDFiWzM5bVwiXFx1MDAxYlszOW1cXHUwMDFiWzM5bVxcJ1xcdTAwMWJbMzltKVxcbicgK1xyXG5cdFx0XHQnXFx1MDAxYlsxOzMxbVR5cGVFcnJvclxcdTAwMWJbMG06IEV4cGVjdGVkIHR5cGUgYHN0cmAsIGJ1dCByZWNlaXZlZCB0eXBlIGA8Y2xhc3MgXFwnaW50XFwnPmBcIidcclxuXHR9O1xyXG5cclxuXHRjb25zdCBlcnJvck1pbWVUeXBlID0gJ2FwcGxpY2F0aW9uL3ZuZC5jb2RlLm5vdGVib29rLmVycm9yJztcclxuXHJcblx0Y29uc3Qgc3Rkb3V0TWltZVR5cGUgPSAnYXBwbGljYXRpb24vdm5kLmNvZGUubm90ZWJvb2suc3Rkb3V0JztcclxuXHRjb25zdCBzdGRlcnJNaW1lVHlwZSA9ICdhcHBsaWNhdGlvbi92bmQuY29kZS5ub3RlYm9vay5zdGRlcnInO1xyXG5cclxuXHRjb25zdCB0ZXh0TGlrZU1pbWVUeXBlcyA9IFtcclxuXHRcdHN0ZG91dE1pbWVUeXBlLFxyXG5cdFx0c3RkZXJyTWltZVR5cGUsXHJcblx0XHQndGV4dC9wbGFpbidcclxuXHRdO1xyXG5cclxuXHR0eXBlIG9wdGlvbmFsUmVuZGVyT3B0aW9ucyA9IHsgW2sgaW4ga2V5b2YgUmVuZGVyT3B0aW9uc10/OiBSZW5kZXJPcHRpb25zW2tdIH07XHJcblxyXG5cdHR5cGUgaGFuZGxlciA9IChlOiBSZW5kZXJPcHRpb25zKSA9PiBhbnk7XHJcblxyXG5cdGNvbnN0IHNldHRpbmdzQ2hhbmdlZEhhbmRsZXJzOiBoYW5kbGVyW10gPSBbXTtcclxuXHRmdW5jdGlvbiBmaXJlU2V0dGluZ3NDaGFuZ2Uob3B0aW9uczogb3B0aW9uYWxSZW5kZXJPcHRpb25zKSB7XHJcblx0XHRzZXR0aW5nc0NoYW5nZWRIYW5kbGVycy5mb3JFYWNoKChoYW5kbGVyKSA9PiBoYW5kbGVyKG9wdGlvbnMgYXMgUmVuZGVyT3B0aW9ucykpO1xyXG5cdH1cclxuXHJcblx0ZnVuY3Rpb24gY3JlYXRlQ29udGV4dChzZXR0aW5ncz86IG9wdGlvbmFsUmVuZGVyT3B0aW9ucyk6IElSaWNoUmVuZGVyQ29udGV4dCB7XHJcblx0XHRzZXR0aW5nc0NoYW5nZWRIYW5kbGVycy5sZW5ndGggPSAwO1xyXG5cdFx0cmV0dXJuIHtcclxuXHRcdFx0c2V0U3RhdGUoX3ZhbHVlOiB2b2lkKSB7IH0sXHJcblx0XHRcdGdldFN0YXRlKCkgeyByZXR1cm4gdW5kZWZpbmVkOyB9LFxyXG5cdFx0XHRhc3luYyBnZXRSZW5kZXJlcihfaWQpOiBQcm9taXNlPFJlbmRlcmVyQXBpIHwgdW5kZWZpbmVkPiB7IHJldHVybiB1bmRlZmluZWQ7IH0sXHJcblx0XHRcdHNldHRpbmdzOiB7XHJcblx0XHRcdFx0b3V0cHV0V29yZFdyYXA6IHRydWUsXHJcblx0XHRcdFx0b3V0cHV0U2Nyb2xsaW5nOiB0cnVlLFxyXG5cdFx0XHRcdGxpbmVMaW1pdDogMzAsXHJcblx0XHRcdFx0Li4uc2V0dGluZ3NcclxuXHRcdFx0fSBhcyBSZW5kZXJPcHRpb25zLFxyXG5cdFx0XHRvbkRpZENoYW5nZVNldHRpbmdzKGxpc3RlbmVyOiBoYW5kbGVyLCBfdGhpc0FyZ3M/OiBhbnksIGRpc3Bvc2FibGVzPzogSURpc3Bvc2FibGVbXSkge1xyXG5cdFx0XHRcdHNldHRpbmdzQ2hhbmdlZEhhbmRsZXJzLnB1c2gobGlzdGVuZXIpO1xyXG5cclxuXHRcdFx0XHRjb25zdCBkaXNwb3NlID0gKCkgPT4ge1xyXG5cdFx0XHRcdFx0c2V0dGluZ3NDaGFuZ2VkSGFuZGxlcnMuc3BsaWNlKHNldHRpbmdzQ2hhbmdlZEhhbmRsZXJzLmluZGV4T2YobGlzdGVuZXIpLCAxKTtcclxuXHRcdFx0XHR9O1xyXG5cclxuXHRcdFx0XHRkaXNwb3NhYmxlcz8ucHVzaCh7IGRpc3Bvc2UgfSk7XHJcblx0XHRcdFx0cmV0dXJuIHtcclxuXHRcdFx0XHRcdGRpc3Bvc2VcclxuXHRcdFx0XHR9O1xyXG5cdFx0XHR9LFxyXG5cdFx0XHR3b3Jrc3BhY2U6IHtcclxuXHRcdFx0XHRpc1RydXN0ZWQ6IHRydWVcclxuXHRcdFx0fVxyXG5cdFx0fTtcclxuXHR9XHJcblxyXG5cdGZ1bmN0aW9uIGNyZWF0ZUVsZW1lbnQoZWxlbWVudFR5cGU6ICdkaXYnIHwgJ3NwYW4nLCBjbGFzc2VzOiBzdHJpbmdbXSkge1xyXG5cdFx0Y29uc3QgZWwgPSBnbG9iYWwuZG9jdW1lbnQuY3JlYXRlRWxlbWVudChlbGVtZW50VHlwZSk7XHJcblx0XHRjbGFzc2VzLmZvckVhY2goKGMpID0+IGVsLmNsYXNzTGlzdC5hZGQoYykpO1xyXG5cdFx0cmV0dXJuIGVsO1xyXG5cdH1cclxuXHJcblx0Ly8gSGVscGVyIHRvIGdlbmVyYXRlIEhUTUwgc2ltaWxhciB0byB3aGF0IGlzIHBhc3NlZCB0byB0aGUgcmVuZGVyZXJcclxuXHQvLyA8ZGl2IGNsYXNzPVwiY2VsbF9jb250YWluZXJcIiA+XHJcblx0Ly8gICA8ZGl2IGNsYXNzPVwib3V0cHV0X2NvbnRhaW5lclwiID5cclxuXHQvLyAgICAgPGRpdiBjbGFzcz1cIm91dHB1dFwiID5cclxuXHRjbGFzcyBPdXRwdXRIdG1sIHtcclxuXHRcdHByaXZhdGUgcmVhZG9ubHkgY2VsbCA9IGNyZWF0ZUVsZW1lbnQoJ2RpdicsIFsnY2VsbF9jb250YWluZXInXSk7XHJcblx0XHRwcml2YXRlIHJlYWRvbmx5IGZpcnN0T3V0cHV0OiBIVE1MRWxlbWVudDtcclxuXHJcblx0XHRjb25zdHJ1Y3RvcigpIHtcclxuXHRcdFx0Y29uc3Qgb3V0cHV0Q29udGFpbmVyID0gY3JlYXRlRWxlbWVudCgnZGl2JywgWydvdXRwdXRfY29udGFpbmVyJ10pO1xyXG5cdFx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gY3JlYXRlRWxlbWVudCgnZGl2JywgWydvdXRwdXQnXSk7XHJcblxyXG5cdFx0XHR0aGlzLmNlbGwuYXBwZW5kQ2hpbGQob3V0cHV0Q29udGFpbmVyKTtcclxuXHRcdFx0b3V0cHV0Q29udGFpbmVyLmFwcGVuZENoaWxkKG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdFx0dGhpcy5maXJzdE91dHB1dCA9IG91dHB1dEVsZW1lbnQ7XHJcblx0XHR9XHJcblxyXG5cdFx0cHVibGljIGdldCBjZWxsRWxlbWVudCgpIHtcclxuXHRcdFx0cmV0dXJuIHRoaXMuY2VsbDtcclxuXHRcdH1cclxuXHJcblx0XHRwdWJsaWMgZ2V0Rmlyc3RPdXB1dEVsZW1lbnQoKSB7XHJcblx0XHRcdHJldHVybiB0aGlzLmZpcnN0T3V0cHV0O1xyXG5cdFx0fVxyXG5cclxuXHRcdHB1YmxpYyBhcHBlbmRPdXRwdXRFbGVtZW50KCkge1xyXG5cdFx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gY3JlYXRlRWxlbWVudCgnZGl2JywgWydvdXRwdXQnXSk7XHJcblx0XHRcdGNvbnN0IG91dHB1dENvbnRhaW5lciA9IGNyZWF0ZUVsZW1lbnQoJ2RpdicsIFsnb3V0cHV0X2NvbnRhaW5lciddKTtcclxuXHRcdFx0dGhpcy5jZWxsLmFwcGVuZENoaWxkKG91dHB1dENvbnRhaW5lcik7XHJcblx0XHRcdG91dHB1dENvbnRhaW5lci5hcHBlbmRDaGlsZChvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRcdHJldHVybiBvdXRwdXRFbGVtZW50O1xyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0ZnVuY3Rpb24gY3JlYXRlT3V0cHV0SXRlbSh0ZXh0OiBzdHJpbmcsIG1pbWU6IHN0cmluZywgaWQ6IHN0cmluZyA9ICcxMjMnLCBhcHBlbmRlZFRleHQ/OiBzdHJpbmcpOiBPdXRwdXRXaXRoQXBwZW5kIHtcclxuXHRcdHJldHVybiB7XHJcblx0XHRcdGlkOiBpZCxcclxuXHRcdFx0bWltZTogbWltZSxcclxuXHRcdFx0YXBwZW5kZWRUZXh0KCkge1xyXG5cdFx0XHRcdHJldHVybiBhcHBlbmRlZFRleHQ7XHJcblx0XHRcdH0sXHJcblx0XHRcdHRleHQoKSB7XHJcblx0XHRcdFx0cmV0dXJuIHRleHQ7XHJcblx0XHRcdH0sXHJcblx0XHRcdGJsb2IoKSB7XHJcblx0XHRcdFx0cmV0dXJuIG5ldyBCbG9iKFt0ZXh0XSwgeyB0eXBlOiBtaW1lIH0pO1xyXG5cdFx0XHR9LFxyXG5cdFx0XHRqc29uKCkge1xyXG5cdFx0XHRcdHJldHVybiAneyB9JztcclxuXHRcdFx0fSxcclxuXHRcdFx0ZGF0YSgpIHtcclxuXHRcdFx0XHRyZXR1cm4gbmV3IFVpbnQ4QXJyYXkoKTtcclxuXHRcdFx0fSxcclxuXHRcdFx0bWV0YWRhdGE6IHt9XHJcblx0XHR9O1xyXG5cdH1cclxuXHJcblx0dGV4dExpa2VNaW1lVHlwZXMuZm9yRWFjaCgobWltZVR5cGUpID0+IHtcclxuXHRcdHRlc3QoYFJlbmRlciB3aXRoIHdvcmR3cmFwIGFuZCBzY3JvbGxpbmcgZm9yIG1pbWV0eXBlICR7bWltZVR5cGV9YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0XHRjb25zdCBjb250ZXh0ID0gY3JlYXRlQ29udGV4dCh7IG91dHB1dFdvcmRXcmFwOiB0cnVlLCBvdXRwdXRTY3JvbGxpbmc6IHRydWUgfSk7XHJcblx0XHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRcdGFzc2VydC5vayhyZW5kZXJlciwgJ1JlbmRlcmVyIG5vdCBjcmVhdGVkJyk7XHJcblxyXG5cdFx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gbmV3IE91dHB1dEh0bWwoKS5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbSgnY29udGVudCcsIG1pbWVUeXBlKTtcclxuXHRcdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbSwgb3V0cHV0RWxlbWVudCk7XHJcblxyXG5cdFx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdFx0YXNzZXJ0Lm9rKGluc2VydGVkLCBgbm90aGluZyBhcHBlbmRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdFx0YXNzZXJ0Lm9rKG91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKCdyZW1vdmUtcGFkZGluZycpLCBgUGFkZGluZyBzaG91bGQgYmUgcmVtb3ZlZCBmb3Igc2Nyb2xsYWJsZSBvdXRwdXRzICR7b3V0cHV0RWxlbWVudC5jbGFzc0xpc3R9YCk7XHJcblx0XHRcdGlmIChtaW1lVHlwZSA9PT0gJ3RleHQvcGxhaW4nKSB7XHJcblx0XHRcdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmNsYXNzTGlzdC5jb250YWlucygnd29yZC13cmFwJyksIGBXb3JkIHdyYXAgc2hvdWxkIGJlIGVuYWJsZWQgZm9yIHRleHQvcGxhaW4gJHtvdXRwdXRFbGVtZW50LmNsYXNzTGlzdH1gKTtcclxuXHRcdFx0fSBlbHNlIHtcclxuXHRcdFx0XHRhc3NlcnQub2sob3V0cHV0RWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoJ3dvcmQtd3JhcCcpICYmIGluc2VydGVkLmNsYXNzTGlzdC5jb250YWlucygnc2Nyb2xsYWJsZScpLFxyXG5cdFx0XHRcdFx0YG91dHB1dCBjb250ZW50IGNsYXNzTGlzdCBzaG91bGQgY29udGFpbiB3b3JkLXdyYXAgYW5kIHNjcm9sbGFibGUgJHtpbnNlcnRlZC5jbGFzc0xpc3R9YCk7XHJcblx0XHRcdH1cclxuXHRcdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+Y29udGVudDwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdH0pO1xyXG5cclxuXHRcdHRlc3QoYFJlbmRlciB3aXRob3V0IHdvcmR3cmFwIG9yIHNjcm9sbGluZyBmb3IgbWltZXR5cGUgJHttaW1lVHlwZX1gLCBhc3luYyAoKSA9PiB7XHJcblx0XHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0V29yZFdyYXA6IGZhbHNlLCBvdXRwdXRTY3JvbGxpbmc6IGZhbHNlIH0pO1xyXG5cdFx0XHRjb25zdCByZW5kZXJlciA9IGF3YWl0IGFjdGl2YXRlKGNvbnRleHQpO1xyXG5cdFx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdFx0Y29uc3Qgb3V0cHV0RWxlbWVudCA9IG5ldyBPdXRwdXRIdG1sKCkuZ2V0Rmlyc3RPdXB1dEVsZW1lbnQoKTtcclxuXHRcdFx0Y29uc3Qgb3V0cHV0SXRlbSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ2NvbnRlbnQnLCBtaW1lVHlwZSk7XHJcblx0XHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0sIG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdFx0Y29uc3QgaW5zZXJ0ZWQgPSBvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRcdGFzc2VydC5vayhpbnNlcnRlZCwgYG5vdGhpbmcgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRcdGFzc2VydC5vayhvdXRwdXRFbGVtZW50LmNsYXNzTGlzdC5jb250YWlucygncmVtb3ZlLXBhZGRpbmcnKSwgYFBhZGRpbmcgc2hvdWxkIGJlIHJlbW92ZWQgZm9yIG5vbi1zY3JvbGxhYmxlIG91dHB1dHM6ICR7b3V0cHV0RWxlbWVudC5jbGFzc0xpc3R9YCk7XHJcblx0XHRcdGFzc2VydC5vayghb3V0cHV0RWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoJ3dvcmQtd3JhcCcpICYmICFpbnNlcnRlZC5jbGFzc0xpc3QuY29udGFpbnMoJ3Njcm9sbGFibGUnKSxcclxuXHRcdFx0XHRgb3V0cHV0IGNvbnRlbnQgY2xhc3NMaXN0IHNob3VsZCBub3QgY29udGFpbiB3b3JkLXdyYXAgYW5kIHNjcm9sbGFibGUgJHtpbnNlcnRlZC5jbGFzc0xpc3R9YCk7XHJcblx0XHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPmNvbnRlbnQ8LycpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHR9KTtcclxuXHJcblx0XHR0ZXN0KGBSZXBsYWNlIGNvbnRlbnQgaW4gZWxlbWVudCBmb3IgbWltZXR5cGUgJHttaW1lVHlwZX1gLCBhc3luYyAoKSA9PiB7XHJcblx0XHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KCk7XHJcblx0XHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRcdGFzc2VydC5vayhyZW5kZXJlciwgJ1JlbmRlcmVyIG5vdCBjcmVhdGVkJyk7XHJcblxyXG5cdFx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gbmV3IE91dHB1dEh0bWwoKS5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbSgnY29udGVudCcsIG1pbWVUeXBlKTtcclxuXHRcdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbSwgb3V0cHV0RWxlbWVudCk7XHJcblx0XHRcdGNvbnN0IG91dHB1dEl0ZW0yID0gY3JlYXRlT3V0cHV0SXRlbSgncmVwbGFjZWQgY29udGVudCcsIG1pbWVUeXBlKTtcclxuXHRcdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTIsIG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdFx0Y29uc3QgaW5zZXJ0ZWQgPSBvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPmNvbnRlbnQ8LycpID09PSAtMSwgYE9sZCBjb250ZW50IHdhcyBub3QgcmVtb3ZlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+cmVwbGFjZWQgY29udGVudDwvJykgIT09IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0fSk7XHJcblxyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KCdBcHBlbmQgc3RyZWFtaW5nIG91dHB1dCcsIGFzeW5jICgpID0+IHtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0V29yZFdyYXA6IGZhbHNlLCBvdXRwdXRTY3JvbGxpbmc6IHRydWUgfSk7XHJcblx0XHRjb25zdCByZW5kZXJlciA9IGF3YWl0IGFjdGl2YXRlKGNvbnRleHQpO1xyXG5cdFx0YXNzZXJ0Lm9rKHJlbmRlcmVyLCAnUmVuZGVyZXIgbm90IGNyZWF0ZWQnKTtcclxuXHJcblx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gbmV3IE91dHB1dEh0bWwoKS5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ2NvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzEyMycsICdpZ25vcmVkQXBwZW5kJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtLCBvdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0yID0gY3JlYXRlT3V0cHV0SXRlbSgnY29udGVudFxcbmFwcGVuZGVkJywgc3Rkb3V0TWltZVR5cGUsICcxMjMnLCAnXFxuYXBwZW5kZWQnKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0yLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPmNvbnRlbnQ8LycpICE9PSAtMSwgYFByZXZpb3VzIGNvbnRlbnQgc2hvdWxkIHN0aWxsIGV4aXN0OiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCdpZ25vcmVkQXBwZW5kJykgPT09IC0xLCBgQXBwZW5kIHZhbHVlIHNob3VsZCBub3QgYmUgdXNlZCBvbiBmaXJzdCByZW5kZXI6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5hcHBlbmRlZDwvJykgIT09IC0xLCBgQ29udGVudCB3YXMgbm90IGFwcGVuZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+Y29udGVudDwvJykgPT09IGluc2VydGVkLmlubmVySFRNTC5sYXN0SW5kZXhPZignPmNvbnRlbnQ8LycpLCBgT3JpZ2luYWwgY29udGVudCBzaG91bGQgbm90IGJlIGR1cGxpY2F0ZWQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0fSk7XHJcblxyXG5cdHRlc3QoYEFwcGVuZGluZyBtdWx0aXBsZSBzdHJlYW1pbmcgb3V0cHV0c2AsIGFzeW5jICgpID0+IHtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0U2Nyb2xsaW5nOiB0cnVlIH0pO1xyXG5cdFx0Y29uc3QgcmVuZGVyZXIgPSBhd2FpdCBhY3RpdmF0ZShjb250ZXh0KTtcclxuXHRcdGFzc2VydC5vayhyZW5kZXJlciwgJ1JlbmRlcmVyIG5vdCBjcmVhdGVkJyk7XHJcblxyXG5cdFx0Y29uc3Qgb3V0cHV0SHRtbCA9IG5ldyBPdXRwdXRIdG1sKCk7XHJcblx0XHRjb25zdCBmaXJzdE91dHB1dEVsZW1lbnQgPSBvdXRwdXRIdG1sLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ2ZpcnN0IHN0cmVhbSBjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUsICcxJyk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMiA9IGNyZWF0ZU91dHB1dEl0ZW0oSlNPTi5zdHJpbmdpZnkoZXJyb3IpLCBlcnJvck1pbWVUeXBlLCAnMicpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTMgPSBjcmVhdGVPdXRwdXRJdGVtKCdzZWNvbmQgc3RyZWFtIGNvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzMnKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0xLCBmaXJzdE91dHB1dEVsZW1lbnQpO1xyXG5cdFx0Y29uc3Qgc2Vjb25kT3V0cHV0RWxlbWVudCA9IG91dHB1dEh0bWwuYXBwZW5kT3V0cHV0RWxlbWVudCgpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTIsIHNlY29uZE91dHB1dEVsZW1lbnQpO1xyXG5cdFx0Y29uc3QgdGhpcmRPdXRwdXRFbGVtZW50ID0gb3V0cHV0SHRtbC5hcHBlbmRPdXRwdXRFbGVtZW50KCk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtMywgdGhpcmRPdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBhcHBlbmRlZEl0ZW0xID0gY3JlYXRlT3V0cHV0SXRlbSgnJywgc3Rkb3V0TWltZVR5cGUsICcxJywgJyBhcHBlbmRlZDEnKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKGFwcGVuZGVkSXRlbTEsIGZpcnN0T3V0cHV0RWxlbWVudCk7XHJcblx0XHRjb25zdCBhcHBlbmRlZEl0ZW0zID0gY3JlYXRlT3V0cHV0SXRlbSgnJywgc3Rkb3V0TWltZVR5cGUsICczJywgJyBhcHBlbmRlZDMnKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKGFwcGVuZGVkSXRlbTMsIHRoaXJkT3V0cHV0RWxlbWVudCk7XHJcblxyXG5cdFx0YXNzZXJ0Lm9rKGZpcnN0T3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignPmZpcnN0IHN0cmVhbSBjb250ZW50JykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhmaXJzdE91dHB1dEVsZW1lbnQuaW5uZXJIVE1MLmluZGV4T2YoJ2FwcGVuZGVkMScpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0SHRtbC5jZWxsRWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soc2Vjb25kT3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignPlR5cGVFcnJvcjwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayh0aGlyZE91dHB1dEVsZW1lbnQuaW5uZXJIVE1MLmluZGV4T2YoJz5zZWNvbmQgc3RyZWFtIGNvbnRlbnQnKSA+IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEh0bWwuY2VsbEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKHRoaXJkT3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignYXBwZW5kZWQzJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhcHBlbmRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnQXBwZW5kIGxhcmdlIHN0cmVhbWluZyBvdXRwdXRzJywgYXN5bmMgKCkgPT4ge1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoeyBvdXRwdXRXb3JkV3JhcDogZmFsc2UsIG91dHB1dFNjcm9sbGluZzogdHJ1ZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBsb3RzT2ZMaW5lcyA9IG5ldyBBcnJheSg0OTk4KS5maWxsKCdsaW5lJykuam9pbignXFxuJyk7XHJcblx0XHRjb25zdCBmaXJzdE91cHV0ID0gbG90c09mTGluZXMgKyAnZXhwZWN0ZWQxJztcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0gPSBjcmVhdGVPdXRwdXRJdGVtKGZpcnN0T3VwdXQsIHN0ZG91dE1pbWVUeXBlLCAnMTIzJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtLCBvdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IGFwcGVuZGVkID0gJ1xcbicgKyBsb3RzT2ZMaW5lcyArICdleHBlY3RlZEFwcGVuZCc7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMiA9IGNyZWF0ZU91dHB1dEl0ZW0oZmlyc3RPdXB1dCArIGFwcGVuZGVkLCBzdGRvdXRNaW1lVHlwZSwgJzEyMycsIGFwcGVuZGVkKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0yLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignZXhwZWN0ZWQxJykgIT09IC0xLCBgTGFzdCBiaXQgb2YgcHJldmlvdXMgY29udGVudCBzaG91bGQgc3RpbGwgZXhpc3RgKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignZXhwZWN0ZWRBcHBlbmQnKSAhPT0gLTEsIGBDb250ZW50IHdhcyBub3QgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnRgKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdCgnU3RyZWFtaW5nIG91dHB1dHMgbGFyZ2VyIHRoYW4gdGhlIGxpbmUgbGltaXQgYXJlIHRydW5jYXRlZCcsIGFzeW5jICgpID0+IHtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0V29yZFdyYXA6IGZhbHNlLCBvdXRwdXRTY3JvbGxpbmc6IHRydWUgfSk7XHJcblx0XHRjb25zdCByZW5kZXJlciA9IGF3YWl0IGFjdGl2YXRlKGNvbnRleHQpO1xyXG5cdFx0YXNzZXJ0Lm9rKHJlbmRlcmVyLCAnUmVuZGVyZXIgbm90IGNyZWF0ZWQnKTtcclxuXHJcblx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gbmV3IE91dHB1dEh0bWwoKS5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0Y29uc3QgbG90c09mTGluZXMgPSBuZXcgQXJyYXkoMTEwMDApLmZpbGwoJ2xpbmUnKS5qb2luKCdcXG4nKTtcclxuXHRcdGNvbnN0IGZpcnN0T3VwdXQgPSAnc2hvdWxkQmVUcnVuY2F0ZWQnICsgbG90c09mTGluZXMgKyAnZXhwZWN0ZWQxJztcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0gPSBjcmVhdGVPdXRwdXRJdGVtKGZpcnN0T3VwdXQsIHN0ZG91dE1pbWVUeXBlLCAnMTIzJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignZXhwZWN0ZWQxJykgIT09IC0xLCBgTGFzdCBiaXQgb2YgY29udGVudCBzaG91bGQgZXhpc3RgKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignc2hvdWxkQmVUcnVuY2F0ZWQnKSA9PT0gLTEsIGBCZWdpbm5pbmcgY29udGVudCBzaG91bGQgYmUgdHJ1bmNhdGVkYCk7XHJcblx0fSk7XHJcblxyXG5cdHRlc3QoYFJlbmRlciBmaWxlcGF0aCBsaW5rcyBpbiB0ZXh0IG91dHB1dCB3aGVuIGVuYWJsZWRgLCBhc3luYyAoKSA9PiB7XHJcblx0XHRMaW5rRGV0ZWN0b3IuaW5qZWN0ZWRIdG1sQ3JlYXRvciA9ICh2YWx1ZTogc3RyaW5nKSA9PiB2YWx1ZTtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0V29yZFdyYXA6IHRydWUsIG91dHB1dFNjcm9sbGluZzogdHJ1ZSwgbGlua2lmeUZpbGVQYXRoczogdHJ1ZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbSgnLi9kaXIvZmlsZS50eHQnLCBzdGRvdXRNaW1lVHlwZSk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZCwgYG5vdGhpbmcgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2sob3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignPGEgaHJlZj1cIi4vZGlyL2ZpbGUudHh0XCI+JykgIT09IC0xLCBgaW5uZXIgSFRNTDpcXG4gJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdChgTm8gZmlsZXBhdGggbGlua3MgaW4gdGV4dCBvdXRwdXQgd2hlbiBkaXNhYmxlZGAsIGFzeW5jICgpID0+IHtcclxuXHRcdExpbmtEZXRlY3Rvci5pbmplY3RlZEh0bWxDcmVhdG9yID0gKHZhbHVlOiBzdHJpbmcpID0+IHZhbHVlO1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoeyBvdXRwdXRXb3JkV3JhcDogdHJ1ZSwgb3V0cHV0U2Nyb2xsaW5nOiB0cnVlLCBsaW5raWZ5RmlsZVBhdGhzOiBmYWxzZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbSgnLi9kaXIvZmlsZS50eHQnLCBzdGRvdXRNaW1lVHlwZSk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZCwgYG5vdGhpbmcgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2sob3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignPGEgaHJlZj1cIi4vZGlyL2ZpbGUudHh0XCI+JykgPT09IC0xLCBgaW5uZXIgSFRNTDpcXG4gJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdChgUmVuZGVyIHdpdGggd29yZHdyYXAgYW5kIHNjcm9sbGluZyBmb3IgZXJyb3Igb3V0cHV0YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0TGlua0RldGVjdG9yLmluamVjdGVkSHRtbENyZWF0b3IgPSAodmFsdWU6IHN0cmluZykgPT4gdmFsdWU7XHJcblx0XHRjb25zdCBjb250ZXh0ID0gY3JlYXRlQ29udGV4dCh7IG91dHB1dFdvcmRXcmFwOiB0cnVlLCBvdXRwdXRTY3JvbGxpbmc6IHRydWUgfSk7XHJcblx0XHRjb25zdCByZW5kZXJlciA9IGF3YWl0IGFjdGl2YXRlKGNvbnRleHQpO1xyXG5cdFx0YXNzZXJ0Lm9rKHJlbmRlcmVyLCAnUmVuZGVyZXIgbm90IGNyZWF0ZWQnKTtcclxuXHJcblx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gbmV3IE91dHB1dEh0bWwoKS5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbSA9IGNyZWF0ZU91dHB1dEl0ZW0oSlNPTi5zdHJpbmdpZnkoZXJyb3IpLCBlcnJvck1pbWVUeXBlKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0sIG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdGNvbnN0IGluc2VydGVkID0gb3V0cHV0RWxlbWVudC5maXJzdENoaWxkIGFzIEhUTUxFbGVtZW50O1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLCBgbm90aGluZyBhcHBlbmRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhvdXRwdXRFbGVtZW50LmNsYXNzTGlzdC5jb250YWlucygncmVtb3ZlLXBhZGRpbmcnKSwgJ1BhZGRpbmcgc2hvdWxkIGJlIHJlbW92ZWQgZm9yIHNjcm9sbGFibGUgb3V0cHV0cycpO1xyXG5cdFx0YXNzZXJ0Lm9rKG91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKCd3b3JkLXdyYXAnKSAmJiBpbnNlcnRlZC5jbGFzc0xpc3QuY29udGFpbnMoJ3Njcm9sbGFibGUnKSxcclxuXHRcdFx0YG91dHB1dCBjb250ZW50IGNsYXNzTGlzdCBzaG91bGQgY29udGFpbiB3b3JkLXdyYXAgYW5kIHNjcm9sbGFibGUgJHtpbnNlcnRlZC5jbGFzc0xpc3R9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5FeHBlY3RlZCB0eXBlIGBzdHJgLCBidXQgcmVjZWl2ZWQgdHlwZScpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6XFxuICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQudGV4dENvbnRlbnQhLmluZGV4T2YoJ0V4cGVjdGVkIHR5cGUgYHN0cmAsIGJ1dCByZWNlaXZlZCB0eXBlIGA8Y2xhc3MgXFwnaW50XFwnPmAnKSA+IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OlxcbiAke291dHB1dEVsZW1lbnQudGV4dENvbnRlbnR9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQudGV4dENvbnRlbnQhLmluZGV4T2YoJzxhIGhyZWYnKSA9PT0gLTEsICdIVE1MIGxpbmtzIHNob3VsZCBiZSByZW5kZXJlZCcpO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KGBSZXBsYWNlIGNvbnRlbnQgaW4gZWxlbWVudCBmb3IgZXJyb3Igb3V0cHV0YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoKTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbShKU09OLnN0cmluZ2lmeShlcnJvciksIGVycm9yTWltZVR5cGUpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbSwgb3V0cHV0RWxlbWVudCk7XHJcblx0XHRjb25zdCBlcnJvcjI6IHR5cGVvZiBlcnJvciA9IHsgLi4uZXJyb3IsIG1lc3NhZ2U6ICduZXcgbWVzc2FnZScsIHN0YWNrOiAncmVwbGFjZWQgY29udGVudCcgfTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0yID0gY3JlYXRlT3V0cHV0SXRlbShKU09OLnN0cmluZ2lmeShlcnJvcjIpLCBlcnJvck1pbWVUeXBlKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0yLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignRXhwZWN0ZWQgdHlwZSBgc3RyYCwgYnV0IHJlY2VpdmVkIHR5cGUnKSA9PT0gLTEsIGBDb250ZW50IHdhcyBub3QgcmVtb3ZlZCBmcm9tIG91dHB1dCBlbGVtZW50OlxcbiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+cmVwbGFjZWQgY29udGVudDwvJykgIT09IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OlxcbiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KGBNdWx0aXBsZSBhZGphY2VudCBzdHJlYW1pbmcgb3V0cHV0cyBzaG91bGQgYmUgY29uc29saWRhdGVkIG9uZSBlbGVtZW50YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoKTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEh0bWwgPSBuZXcgT3V0cHV0SHRtbCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0RWxlbWVudCA9IG91dHB1dEh0bWwuZ2V0Rmlyc3RPdXB1dEVsZW1lbnQoKTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0xID0gY3JlYXRlT3V0cHV0SXRlbSgnZmlyc3Qgc3RyZWFtIGNvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzEnKTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0yID0gY3JlYXRlT3V0cHV0SXRlbSgnc2Vjb25kIHN0cmVhbSBjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUsICcyJyk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMyA9IGNyZWF0ZU91dHB1dEl0ZW0oJ3RoaXJkIHN0cmVhbSBjb250ZW50Jywgc3RkZXJyTWltZVR5cGUsICczJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtMSwgb3V0cHV0RWxlbWVudCk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtMiwgb3V0cHV0SHRtbC5hcHBlbmRPdXRwdXRFbGVtZW50KCkpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTMsIG91dHB1dEh0bWwuYXBwZW5kT3V0cHV0RWxlbWVudCgpKTtcclxuXHJcblxyXG5cdFx0Y29uc3QgaW5zZXJ0ZWQgPSBvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQsIGBub3RoaW5nIGFwcGVuZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+Zmlyc3Qgc3RyZWFtIGNvbnRlbnQ8LycpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5zZWNvbmQgc3RyZWFtIGNvbnRlbnQ8LycpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz50aGlyZCBzdHJlYW0gY29udGVudDwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdChgQ29uc29saWRhdGVkIHN0cmVhbWluZyBvdXRwdXRzIHNob3VsZCByZXBsYWNlIG1hdGNoaW5nIG91dHB1dHMgY29ycmVjdGx5YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoeyBvdXRwdXRTY3JvbGxpbmc6IGZhbHNlIH0pO1xyXG5cdFx0Y29uc3QgcmVuZGVyZXIgPSBhd2FpdCBhY3RpdmF0ZShjb250ZXh0KTtcclxuXHRcdGFzc2VydC5vayhyZW5kZXJlciwgJ1JlbmRlcmVyIG5vdCBjcmVhdGVkJyk7XHJcblxyXG5cdFx0Y29uc3Qgb3V0cHV0SHRtbCA9IG5ldyBPdXRwdXRIdG1sKCk7XHJcblx0XHRjb25zdCBvdXRwdXRFbGVtZW50ID0gb3V0cHV0SHRtbC5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTEgPSBjcmVhdGVPdXRwdXRJdGVtKCdmaXJzdCBzdHJlYW0gY29udGVudCcsIHN0ZG91dE1pbWVUeXBlLCAnMScpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTIgPSBjcmVhdGVPdXRwdXRJdGVtKCdzZWNvbmQgc3RyZWFtIGNvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzInKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0xLCBvdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IHNlY29uZE91dHB1dCA9IG91dHB1dEh0bWwuYXBwZW5kT3V0cHV0RWxlbWVudCgpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTIsIHNlY29uZE91dHB1dCk7XHJcblx0XHRjb25zdCBuZXdPdXRwdXRJdGVtMSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ3JlcGxhY2VkIGNvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzInKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG5ld091dHB1dEl0ZW0xLCBzZWNvbmRPdXRwdXQpO1xyXG5cclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZCwgYG5vdGhpbmcgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5maXJzdCBzdHJlYW0gY29udGVudDwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPnJlcGxhY2VkIGNvbnRlbnQ8LycpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0SHRtbC5jZWxsRWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5zZWNvbmQgc3RyZWFtIGNvbnRlbnQ8LycpID09PSAtMSwgYENvbnRlbnQgd2FzIG5vdCByZXBsYWNlZCBpbiBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHR9KTtcclxuXHJcblx0dGVzdChgQ29uc29saWRhdGVkIHN0cmVhbWluZyBvdXRwdXRzIHNob3VsZCBhcHBlbmQgbWF0Y2hpbmcgb3V0cHV0cyBjb3JyZWN0bHlgLCBhc3luYyAoKSA9PiB7XHJcblx0XHRjb25zdCBjb250ZXh0ID0gY3JlYXRlQ29udGV4dCh7IG91dHB1dFNjcm9sbGluZzogdHJ1ZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEh0bWwgPSBuZXcgT3V0cHV0SHRtbCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0RWxlbWVudCA9IG91dHB1dEh0bWwuZ2V0Rmlyc3RPdXB1dEVsZW1lbnQoKTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0xID0gY3JlYXRlT3V0cHV0SXRlbSgnZmlyc3Qgc3RyZWFtIGNvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSwgJzEnKTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0yID0gY3JlYXRlT3V0cHV0SXRlbSgnc2Vjb25kIHN0cmVhbSBjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUsICcyJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtMSwgb3V0cHV0RWxlbWVudCk7XHJcblx0XHRjb25zdCBzZWNvbmRPdXRwdXQgPSBvdXRwdXRIdG1sLmFwcGVuZE91dHB1dEVsZW1lbnQoKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0yLCBzZWNvbmRPdXRwdXQpO1xyXG5cdFx0Y29uc3QgYXBwZW5kaW5nT3V0cHV0ID0gY3JlYXRlT3V0cHV0SXRlbSgnJywgc3Rkb3V0TWltZVR5cGUsICcyJywgJyBhcHBlbmRlZCcpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0oYXBwZW5kaW5nT3V0cHV0LCBzZWNvbmRPdXRwdXQpO1xyXG5cclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZCwgYG5vdGhpbmcgYXBwZW5kZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz5maXJzdCBzdHJlYW0gY29udGVudDwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRIdG1sLmNlbGxFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPnNlY29uZCBzdHJlYW0gY29udGVudCcpID4gLTEsIGBTZWNvbmQgY29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91cHR1dCBlbGVtZW50OiAke291dHB1dEh0bWwuY2VsbEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCdhcHBlbmRlZCcpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYXBwZW5kZWQgdG8gb3VwdHV0IGVsZW1lbnQ6ICR7b3V0cHV0SHRtbC5jZWxsRWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0fSk7XHJcblxyXG5cdHRlc3QoYFN0cmVhbWluZyBvdXRwdXRzIGludGVybGVhdmVkIHdpdGggb3RoZXIgbWltZSB0eXBlcyB3aWxsIHByb2R1Y2Ugc2VwYXJhdGUgb3V0cHV0c2AsIGFzeW5jICgpID0+IHtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0U2Nyb2xsaW5nOiBmYWxzZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEh0bWwgPSBuZXcgT3V0cHV0SHRtbCgpO1xyXG5cdFx0Y29uc3QgZmlyc3RPdXRwdXRFbGVtZW50ID0gb3V0cHV0SHRtbC5nZXRGaXJzdE91cHV0RWxlbWVudCgpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTEgPSBjcmVhdGVPdXRwdXRJdGVtKCdmaXJzdCBzdHJlYW0gY29udGVudCcsIHN0ZG91dE1pbWVUeXBlLCAnMScpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTIgPSBjcmVhdGVPdXRwdXRJdGVtKEpTT04uc3RyaW5naWZ5KGVycm9yKSwgZXJyb3JNaW1lVHlwZSwgJzInKTtcclxuXHRcdGNvbnN0IG91dHB1dEl0ZW0zID0gY3JlYXRlT3V0cHV0SXRlbSgnc2Vjb25kIHN0cmVhbSBjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUsICczJyk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShvdXRwdXRJdGVtMSwgZmlyc3RPdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IHNlY29uZE91dHB1dEVsZW1lbnQgPSBvdXRwdXRIdG1sLmFwcGVuZE91dHB1dEVsZW1lbnQoKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0yLCBzZWNvbmRPdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IHRoaXJkT3V0cHV0RWxlbWVudCA9IG91dHB1dEh0bWwuYXBwZW5kT3V0cHV0RWxlbWVudCgpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTMsIHRoaXJkT3V0cHV0RWxlbWVudCk7XHJcblxyXG5cdFx0YXNzZXJ0Lm9rKGZpcnN0T3V0cHV0RWxlbWVudC5pbm5lckhUTUwuaW5kZXhPZignPmZpcnN0IHN0cmVhbSBjb250ZW50PC8nKSA+IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEh0bWwuY2VsbEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKHNlY29uZE91dHB1dEVsZW1lbnQuaW5uZXJIVE1MLmluZGV4T2YoJz5UeXBlRXJyb3I8LycpID4gLTEsIGBDb250ZW50IHdhcyBub3QgYWRkZWQgdG8gb3V0cHV0IGVsZW1lbnQ6ICR7b3V0cHV0SHRtbC5jZWxsRWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2sodGhpcmRPdXRwdXRFbGVtZW50LmlubmVySFRNTC5pbmRleE9mKCc+c2Vjb25kIHN0cmVhbSBjb250ZW50PC8nKSA+IC0xLCBgQ29udGVudCB3YXMgbm90IGFkZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEh0bWwuY2VsbEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KGBNdWx0aXBsZSBhZGphY2VudCBzdHJlYW1pbmcgb3V0cHV0cywgcmVyZW5kZXJpbmcgdGhlIGZpcnN0IHNob3VsZCBlcmFzZSB0aGUgcmVzdGAsIGFzeW5jICgpID0+IHtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KCk7XHJcblx0XHRjb25zdCByZW5kZXJlciA9IGF3YWl0IGFjdGl2YXRlKGNvbnRleHQpO1xyXG5cdFx0YXNzZXJ0Lm9rKHJlbmRlcmVyLCAnUmVuZGVyZXIgbm90IGNyZWF0ZWQnKTtcclxuXHJcblx0XHRjb25zdCBvdXRwdXRIdG1sID0gbmV3IE91dHB1dEh0bWwoKTtcclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBvdXRwdXRIdG1sLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ2ZpcnN0IHN0cmVhbSBjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUsICcxJyk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtMiA9IGNyZWF0ZU91dHB1dEl0ZW0oJ3NlY29uZCBzdHJlYW0gY29udGVudCcsIHN0ZG91dE1pbWVUeXBlLCAnMicpO1xyXG5cdFx0Y29uc3Qgb3V0cHV0SXRlbTMgPSBjcmVhdGVPdXRwdXRJdGVtKCd0aGlyZCBzdHJlYW0gY29udGVudCcsIHN0ZGVyck1pbWVUeXBlLCAnMycpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTEsIG91dHB1dEVsZW1lbnQpO1xyXG5cdFx0YXdhaXQgcmVuZGVyZXIhLnJlbmRlck91dHB1dEl0ZW0ob3V0cHV0SXRlbTIsIG91dHB1dEh0bWwuYXBwZW5kT3V0cHV0RWxlbWVudCgpKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0zLCBvdXRwdXRIdG1sLmFwcGVuZE91dHB1dEVsZW1lbnQoKSk7XHJcblx0XHRjb25zdCBuZXdPdXRwdXRJdGVtMSA9IGNyZWF0ZU91dHB1dEl0ZW0oJ3JlcGxhY2VkIGNvbnRlbnQnLCBzdGRlcnJNaW1lVHlwZSwgJzEnKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG5ld091dHB1dEl0ZW0xLCBvdXRwdXRFbGVtZW50KTtcclxuXHJcblxyXG5cdFx0Y29uc3QgaW5zZXJ0ZWQgPSBvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQsIGBub3RoaW5nIGFwcGVuZGVkIHRvIG91dHB1dCBlbGVtZW50OiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLmlubmVySFRNTC5pbmRleE9mKCc+cmVwbGFjZWQgY29udGVudDwvJykgPiAtMSwgYENvbnRlbnQgd2FzIG5vdCBhZGRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPmZpcnN0IHN0cmVhbSBjb250ZW50PC8nKSA9PT0gLTEsIGBDb250ZW50IHdhcyBub3QgY2xlYXJlZDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhpbnNlcnRlZC5pbm5lckhUTUwuaW5kZXhPZignPnNlY29uZCBzdHJlYW0gY29udGVudDwvJykgPT09IC0xLCBgQ29udGVudCB3YXMgbm90IGNsZWFyZWQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0XHRhc3NlcnQub2soaW5zZXJ0ZWQuaW5uZXJIVE1MLmluZGV4T2YoJz50aGlyZCBzdHJlYW0gY29udGVudDwvJykgPT09IC0xLCBgQ29udGVudCB3YXMgbm90IGNsZWFyZWQ6ICR7b3V0cHV0RWxlbWVudC5pbm5lckhUTUx9YCk7XHJcblx0fSk7XHJcblxyXG5cdHRlc3QoYFJlbmRlcmVkIG91dHB1dCB3aWxsIHdyYXAgb24gc2V0dGluZ3MgY2hhbmdlIGV2ZW50YCwgYXN5bmMgKCkgPT4ge1xyXG5cdFx0Y29uc3QgY29udGV4dCA9IGNyZWF0ZUNvbnRleHQoeyBvdXRwdXRXb3JkV3JhcDogZmFsc2UsIG91dHB1dFNjcm9sbGluZzogdHJ1ZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbSgnY29udGVudCcsIHN0ZG91dE1pbWVUeXBlKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0sIG91dHB1dEVsZW1lbnQpO1xyXG5cdFx0ZmlyZVNldHRpbmdzQ2hhbmdlKHsgb3V0cHV0V29yZFdyYXA6IHRydWUsIG91dHB1dFNjcm9sbGluZzogdHJ1ZSB9KTtcclxuXHJcblx0XHRjb25zdCBpbnNlcnRlZCA9IG91dHB1dEVsZW1lbnQuZmlyc3RDaGlsZCBhcyBIVE1MRWxlbWVudDtcclxuXHRcdGFzc2VydC5vayhvdXRwdXRFbGVtZW50LmNsYXNzTGlzdC5jb250YWlucygnd29yZC13cmFwJykgJiYgaW5zZXJ0ZWQuY2xhc3NMaXN0LmNvbnRhaW5zKCdzY3JvbGxhYmxlJyksXHJcblx0XHRcdGBvdXRwdXQgY29udGVudCBjbGFzc0xpc3Qgc2hvdWxkIGNvbnRhaW4gd29yZC13cmFwIGFuZCBzY3JvbGxhYmxlICR7aW5zZXJ0ZWQuY2xhc3NMaXN0fWApO1xyXG5cdH0pO1xyXG5cclxuXHR0ZXN0KGBTZXR0aW5ncyBldmVudCBjaGFuZ2UgbGlzdGVuZXJzIHNob3VsZCBub3QgZ3JvdyBpZiBvdXRwdXQgaXMgcmUtcmVuZGVyZWRgLCBhc3luYyAoKSA9PiB7XHJcblx0XHRjb25zdCBjb250ZXh0ID0gY3JlYXRlQ29udGV4dCh7IG91dHB1dFdvcmRXcmFwOiBmYWxzZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRhd2FpdCByZW5kZXJlciEucmVuZGVyT3V0cHV0SXRlbShjcmVhdGVPdXRwdXRJdGVtKCdjb250ZW50Jywgc3Rkb3V0TWltZVR5cGUpLCBvdXRwdXRFbGVtZW50KTtcclxuXHRcdGNvbnN0IGhhbmRsZXJDb3VudCA9IHNldHRpbmdzQ2hhbmdlZEhhbmRsZXJzLmxlbmd0aDtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKGNyZWF0ZU91dHB1dEl0ZW0oJ2NvbnRlbnQnLCBzdGRvdXRNaW1lVHlwZSksIG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdGFzc2VydC5lcXVhbChzZXR0aW5nc0NoYW5nZWRIYW5kbGVycy5sZW5ndGgsIGhhbmRsZXJDb3VudCk7XHJcblx0fSk7XHJcblxyXG5cdGNvbnN0IHJhd0lQeXRob25FcnJvciA9IHtcclxuXHRcdG5hbWU6ICdOYW1lRXJyb3InLFxyXG5cdFx0bWVzc2FnZTogYG5hbWUgJ3gnIGlzIG5vdCBkZWZpbmVkYCxcclxuXHRcdHN0YWNrOiAnXFx1MDAxYlsxOzMxbS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxcdTAwMWJbMG0nICtcclxuXHRcdFx0J1xcdTAwMWJbMTszMW1OYW1lRXJyb3JcXHUwMDFiWzBtICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgVHJhY2ViYWNrIChtb3N0IHJlY2VudCBjYWxsIGxhc3QpJyArXHJcblx0XHRcdCdDZWxsIFxcdTAwMWJbMTszMm1JblsyXSwgbGluZSAxXFx1MDAxYlswbVxcblxcdTAwMWJbMTszMm0tLS0tPiAxXFx1MDAxYlswbSBcXHUwMDFiWzQzbW15ZnVuY1xcdTAwMWJbNDltXFx1MDAxYls0M20oXFx1MDAxYls0OW1cXHUwMDFiWzQzbSlcXHUwMDFiWzQ5bVxcbicgK1xyXG5cdFx0XHQnQ2VsbCBcXHUwMDFiWzE7MzJtSW5bMV0sIGxpbmUgMlxcdTAwMWJbMG0sIGluIFxcdTAwMWJbMDszNm1teWZ1bmNcXHUwMDFiWzE7MzRtKClcXHUwMDFiWzBtXFxuXFx1MDAxYlswOzMybSAgICAgIDFcXHUwMDFiWzBtIFxcdTAwMWJbMzg7NTsyODswMW1kZWZcXHUwMDFiWzM5OzAwbSBcXHUwMDFiWzM4OzU7MjFtbXlmdW5jXFx1MDAxYlszOW0oKTpcXG5cXHUwMDFiWzE7MzJtLS0tLT4gMlxcdTAwMWJbMG0gICAgIFxcdTAwMWJbMzg7NTsyOG1wcmludFxcdTAwMWJbMzltKFxcdTAwMWJbNDNteFxcdTAwMWJbNDltKVxcbicgK1xyXG5cdFx0XHRgXFx1MDAxYlsxOzMxbU5hbWVFcnJvclxcdTAwMWJbMG06IG5hbWUgJ3gnIGlzIG5vdCBkZWZpbmVkYFxyXG5cdH07XHJcblxyXG5cdHRlc3QoYFNob3VsZCBjbGVhbiB1cCByYXcgSVB5dGhvbiBlcnJvciBzdGFjayB0cmFjZXNgLCBhc3luYyAoKSA9PiB7XHJcblx0XHRMaW5rRGV0ZWN0b3IuaW5qZWN0ZWRIdG1sQ3JlYXRvciA9ICh2YWx1ZTogc3RyaW5nKSA9PiB2YWx1ZTtcclxuXHRcdGNvbnN0IGNvbnRleHQgPSBjcmVhdGVDb250ZXh0KHsgb3V0cHV0V29yZFdyYXA6IHRydWUsIG91dHB1dFNjcm9sbGluZzogdHJ1ZSB9KTtcclxuXHRcdGNvbnN0IHJlbmRlcmVyID0gYXdhaXQgYWN0aXZhdGUoY29udGV4dCk7XHJcblx0XHRhc3NlcnQub2socmVuZGVyZXIsICdSZW5kZXJlciBub3QgY3JlYXRlZCcpO1xyXG5cclxuXHRcdGNvbnN0IG91dHB1dEVsZW1lbnQgPSBuZXcgT3V0cHV0SHRtbCgpLmdldEZpcnN0T3VwdXRFbGVtZW50KCk7XHJcblx0XHRjb25zdCBvdXRwdXRJdGVtID0gY3JlYXRlT3V0cHV0SXRlbShKU09OLnN0cmluZ2lmeShyYXdJUHl0aG9uRXJyb3IpLCBlcnJvck1pbWVUeXBlKTtcclxuXHRcdGF3YWl0IHJlbmRlcmVyIS5yZW5kZXJPdXRwdXRJdGVtKG91dHB1dEl0ZW0sIG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHRcdGNvbnN0IGluc2VydGVkID0gb3V0cHV0RWxlbWVudC5maXJzdENoaWxkIGFzIEhUTUxFbGVtZW50O1xyXG5cdFx0YXNzZXJ0Lm9rKGluc2VydGVkLCBgbm90aGluZyBhcHBlbmRlZCB0byBvdXRwdXQgZWxlbWVudDogJHtvdXRwdXRFbGVtZW50LmlubmVySFRNTH1gKTtcclxuXHRcdGFzc2VydC5vayhvdXRwdXRFbGVtZW50LmlubmVySFRNTC5pbmRleE9mKCdjbGFzcz1cImNvZGUtYmFja2dyb3VuZC1jb2xvcmVkXCInKSA9PT0gLTEsIGBpbm5lciBIVE1MOlxcbiAke291dHB1dEVsZW1lbnQuaW5uZXJIVE1MfWApO1xyXG5cdH0pO1xyXG5cclxufSk7XHJcblxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBS0EsYUFBd0I7QUFDeEIsZUFBeUI7QUFHekIsbUJBQXNCO0FBQ3RCLHFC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QW1CLEVBQUUsZ0JBQWdCLE1BQU0saUJBQWlCLEtBQUssQ0FBQztBQUVsRSxVQUFNLFdBQVcsY0FBYztBQUMvQixXQUFPO0FBQUEsTUFBRyxjQUFjLFVBQVUsU0FBUyxXQUFXLEtBQUssU0FBUyxVQUFVLFNBQVMsWUFBWTtBQUFBLE1BQ2xHLG9FQUFvRSxTQUFTLFNBQVM7QUFBQSxJQUFFO0FBQUEsRUFDMUYsQ0FBQztBQUVELE9BQUssNEVBQTRFLFlBQVk7QUFDNUYsVUFBTSxVQUFVLGNBQWMsRUFBRSxnQkFBZ0IsTUFBTSxDQUFDO0FBQ3ZELFVBQU0sV0FBVyxVQUFNLG1CQUFTLE9BQU87QUFDdkMsV0FBTyxHQUFHLFVBQVUsc0JBQXNCO0FBRTFDLFVBQU0sZ0JBQWdCLElBQUksV0FBVyxFQUFFLHFCQUFxQjtBQUM1RCxVQUFNLFNBQVUsaUJBQWlCLGlCQUFpQixXQUFXLGNBQWMsR0FBRyxhQUFhO0FBQzNGLFVBQU0sZUFBZSx3QkFBd0I7QUFDN0MsVUFBTSxTQUFVLGlCQUFpQixpQkFBaUIsV0FBVyxjQUFjLEdBQUcsYUFBYTtBQUUzRixXQUFPLE1BQU0sd0JBQXdCLFFBQVEsWUFBWTtBQUFBLEVBQzFELENBQUM7QUFFRCxRQUFNLGtCQUFrQjtBQUFBLElBQ3ZCLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULE9BQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsRUFLUjtBQUVBLE9BQUssa0RBQWtELFlBQVk7QUFDbEUsZ0NBQWEsc0JBQXNCLENBQUMsVUFBa0I7QUFDdEQsVUFBTSxVQUFVLGNBQWMsRUFBRSxnQkFBZ0IsTUFBTSxpQkFBaUIsS0FBSyxDQUFDO0FBQzdFLFVBQU0sV0FBVyxVQUFNLG1CQUFTLE9BQU87QUFDdkMsV0FBTyxHQUFHLFVBQVUsc0JBQXNCO0FBRTFDLFVBQU0sZ0JBQWdCLElBQUksV0FBVyxFQUFFLHFCQUFxQjtBQUM1RCxVQUFNLGFBQWEsaUJBQWlCLEtBQUssVUFBVSxlQUFlLEdBQUcsYUFBYTtBQUNsRixVQUFNLFNBQVUsaUJBQWlCLFlBQVksYUFBYTtBQUUxRCxVQUFNLFdBQVcsY0FBYztBQUMvQixXQUFPLEdBQUcsVUFBVSx1Q0FBdUMsY0FBYyxTQUFTLEVBQUU7QUFDcEYsV0FBTyxHQUFHLGNBQWMsVUFBVSxRQUFRLGlDQUFpQyxNQUFNLElBQUk7QUFBQSxHQUFpQixjQUFjLFNBQVMsRUFBRTtBQUFBLEVBQ2hJLENBQUM7QUFFRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
