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
var src_exports = {};
__export(src_exports, {
  activate: () => activate
});
module.exports = __toCommonJS(src_exports);
var import_textHelper = require("./textHelper");
var import_htmlHelper = require("./htmlHelper");
var import_stackTraceHelper = require("./stackTraceHelper");
function clearContainer(container) {
  while (container.firstChild) {
    container.firstChild.remove();
  }
}
function renderImage(outputInfo, element) {
  const blob = new Blob([outputInfo.data()], { type: outputInfo.mime });
  const src = URL.createObjectURL(blob);
  const disposable = {
    dispose: () => {
      URL.revokeObjectURL(src);
    }
  };
  if (element.firstChild) {
    const display2 = element.firstChild;
    if (display2.firstChild && display2.firstChild.nodeName === "IMG" && display2.firstChild instanceof HTMLImageElement) {
      display2.firstChild.src = src;
      return disposable;
    }
  }
  const image = document.createElement("img");
  image.src = src;
  const alt = getAltText(outputInfo);
  if (alt) {
    image.alt = alt;
  }
  image.setAttribute("data-vscode-context", JSON.stringify({
    webviewSection: "image",
    outputId: outputInfo.id,
    "preventDefaultContextMenuItems": true
  }));
  const display = document.createElement("div");
  display.classList.add("display");
  display.appendChild(image);
  element.appendChild(display);
  return disposable;
}
const preservedScriptAttributes = [
  "type",
  "src",
  "nonce",
  "noModule",
  "async"
];
const domEval = (container) => {
  const arr = Array.from(container.getElementsByTagName("script"));
  for (let n = 0; n < arr.length; n++) {
    const node = arr[n];
    const scriptTag = document.createElement("script");
    const trustedScript = import_htmlHelper.ttPolicy?.createScript(node.innerText) ?? node.innerText;
    scriptTag.text = trustedScript;
    for (const key of preservedScriptAttributes) {
      const val = node[key] || node.getAttribute && node.getAttribute(key);
      if (val) {
        scriptTag.setAttribute(key, val);
      }
    }
    container.appendChild(scriptTag).parentNode.removeChild(scriptTag);
  }
};
function getAltText(outputInfo) {
  const metadata = outputInfo.metadata;
  if (typeof metadata === "object" && metadata && typeof metadata.vscode_altText === "string") {
    return metadata.vscode_altText;
  }
  return void 0;
}
function fixUpSvgElement(outputInfo, element) {
  if (outputInfo.mime.indexOf("svg") > -1) {
    const svgElement = element.querySelector("svg");
    const altText = getAltText(outputInfo);
    if (svgElement && altText) {
      const title = document.createElement("title");
      title.innerText = altText;
      svgElement.prepend(title);
    }
    if (svgElement) {
      svgElement.classList.add("output-image");
      svgElement.setAttribute("data-vscode-context", JSON.stringify({
        webviewSection: "image",
        outputId: outputInfo.id,
        "preventDefaultContextMenuItems": true
      }));
    }
  }
}
async function renderHTML(outputInfo, container, signal, hooks) {
  clearContainer(container);
  let element = document.createElement("div");
  const htmlContent = outputInfo.text();
  const trustedHtml = import_htmlHelper.ttPolicy?.createHTML(htmlContent) ?? htmlContent;
  element.innerHTML = trustedHtml;
  fixUpSvgElement(outputInfo, element);
  for (const hook of hooks) {
    element = await hook.postRender(outputInfo, element, signal) ?? element;
    if (signal.aborted) {
      return;
    }
  }
  container.appendChild(element);
  domEval(element);
}
async function renderJavascript(outputInfo, container, signal, hooks) {
  let scriptText = outputInfo.text();
  for (const hook of hooks) {
    scriptText = await hook.preEvaluate(outputInfo, container, scriptText, signal) ?? scriptText;
    if (signal.aborted) {
      return;
    }
  }
  const script = document.createElement("script");
  script.type = "module";
  script.textContent = scriptText;
  const element = document.createElement("div");
  const trustedHtml = import_htmlHelper.ttPolicy?.createHTML(script.outerHTML) ?? script.outerHTML;
  element.innerHTML = trustedHtml;
  container.appendChild(element);
  domEval(element);
}
function createDisposableStore() {
  const localDisposables = [];
  const disposable = {
    push: (...disposables) => {
      localDisposables.push(...disposables);
    },
    dispose: () => {
      localDisposables.forEach((d) => d.dispose());
    }
  };
  return disposable;
}
function renderError(outputInfo, outputElement, ctx, trustHtml) {
  const disposableStore = createDisposableStore();
  clearContainer(outputElement);
  let err;
  try {
    err = JSON.parse(outputInfo.text());
  } catch (e) {
    console.log(e);
    return disposableStore;
  }
  const headerMessage = err.name && err.message ? `${err.name}: ${err.message}` : err.name || err.message;
  if (err.stack) {
    const minimalError = ctx.settings.minimalError && !!headerMessage?.length;
    outputElement.classList.add("traceback");
    const { formattedStack, errorLocation } = (0, import_stackTraceHelper.formatStackTrace)(err.stack, trustHtml);
    const outputScrolling = !minimalError && scrollingEnabled(outputInfo, ctx.settings);
    const lineLimit = minimalError ? 1e3 : ctx.settings.lineLimit;
    const outputOptions = { linesLimit: lineLimit, scrollable: outputScrolling, trustHtml, linkifyFilePaths: false };
    const content = (0, import_textHelper.createOutputContent)(outputInfo.id, formattedStack, outputOptions);
    const stackTraceElement = document.createElement("div");
    stackTraceElement.appendChild(content);
    outputElement.classList.toggle("word-wrap", ctx.settings.outputWordWrap);
    disposableStore.push(ctx.onDidChangeSettings((e) => {
      outputElement.classList.toggle("word-wrap", e.outputWordWrap);
    }));
    if (minimalError) {
      createMinimalError(errorLocation, headerMessage, stackTraceElement, outputElement);
    } else {
      stackTraceElement.classList.toggle("scrollable", outputScrolling);
      outputElement.appendChild(stackTraceElement);
      initializeScroll(stackTraceElement, disposableStore);
    }
  } else {
    const header = document.createElement("div");
    if (headerMessage) {
      header.innerText = headerMessage;
      outputElement.appendChild(header);
    }
  }
  outputElement.classList.add("error");
  return disposableStore;
}
function createMinimalError(errorLocation, headerMessage, stackTrace, outputElement) {
  const outputDiv = document.createElement("div");
  const headerSection = document.createElement("div");
  headerSection.classList.add("error-output-header");
  if (errorLocation && errorLocation.indexOf("<a") === 0) {
    headerSection.innerHTML = errorLocation;
  }
  const header = document.createElement("span");
  header.innerText = headerMessage;
  headerSection.appendChild(header);
  outputDiv.appendChild(headerSection);
  function addButton(linkElement) {
    const button = document.createElement("li");
    button.appendChild(linkElement);
    button.onmouseover = function() {
      button.classList.add("hover");
    };
    button.onmouseout = function() {
      button.classList.remove("hover");
    };
    return button;
  }
  const buttons = document.createElement("ul");
  buttons.classList.add("error-output-actions");
  outputDiv.appendChild(buttons);
  const toggleStackLink = document.createElement("a");
  toggleStackLink.innerText = "Show Details";
  toggleStackLink.href = "#!";
  buttons.appendChild(addButton(toggleStackLink));
  toggleStackLink.onclick = (e) => {
    e.preventDefault();
    const hidden = stackTrace.style.display === "none";
    stackTrace.style.display = hidden ? "" : "none";
    toggleStackLink.innerText = hidden ? "Hide Details" : "Show Details";
  };
  outputDiv.appendChild(stackTrace);
  stackTrace.style.display = "none";
  outputElement.appendChild(outputDiv);
}
function getPreviousMatchingContentGroup(outputElement) {
  const outputContainer = outputElement.parentElement;
  let match = void 0;
  let previous = outputContainer?.previousSibling;
  while (previous) {
    const outputElement2 = previous.firstChild;
    if (!outputElement2 || !outputElement2.classList.contains("output-stream")) {
      break;
    }
    match = outputElement2.firstChild;
    previous = previous?.previousSibling;
  }
  return match;
}
function onScrollHandler(e) {
  const target = e.target;
  if (target.scrollTop === 0) {
    target.classList.remove("more-above");
  } else {
    target.classList.add("more-above");
  }
}
function onKeypressHandler(e) {
  if (e.ctrlKey || e.shiftKey) {
    return;
  }
  if (e.code === "ArrowDown" || e.code === "ArrowUp" || e.code === "End" || e.code === "Home" || e.code === "PageUp" || e.code === "PageDown") {
    e.stopPropagation();
  }
}
function initializeScroll(scrollableElement, disposables, scrollTop) {
  if (scrollableElement.classList.contains(import_textHelper.scrollableClass)) {
    const scrollbarVisible = scrollableElement.scrollHeight > scrollableElement.clientHeight;
    scrollableElement.classList.toggle("scrollbar-visible", scrollbarVisible);
    scrollableElement.scrollTop = scrollTop !== void 0 ? scrollTop : scrollableElement.scrollHeight;
    if (scrollbarVisible) {
      scrollableElement.addEventListener("scroll", onScrollHandler);
      disposables.push({ dispose: () => scrollableElement.removeEventListener("scroll", onScrollHandler) });
      scrollableElement.addEventListener("keydown", onKeypressHandler);
      disposables.push({ dispose: () => scrollableElement.removeEventListener("keydown", onKeypressHandler) });
    }
  }
}
function findScrolledHeight(container) {
  const scrollableElement = container.querySelector("." + import_textHelper.scrollableClass);
  if (scrollableElement && scrollableElement.scrollHeight - scrollableElement.scrollTop - scrollableElement.clientHeight > 2) {
    return scrollableElement.scrollTop;
  }
  return void 0;
}
function scrollingEnabled(output, options) {
  const metadata = output.metadata;
  return typeof metadata === "object" && metadata && typeof metadata.scrollable === "boolean" ? metadata.scrollable : options.outputScrolling;
}
function renderStream(outputInfo, outputElement, error, ctx) {
  const disposableStore = createDisposableStore();
  const outputScrolling = scrollingEnabled(outputInfo, ctx.settings);
  const outputOptions = { linesLimit: ctx.settings.lineLimit, scrollable: outputScrolling, trustHtml: false, error, linkifyFilePaths: ctx.settings.linkifyFilePaths };
  outputElement.classList.add("output-stream");
  const scrollTop = outputScrolling ? findScrolledHeight(outputElement) : void 0;
  const previousOutputParent = getPreviousMatchingContentGroup(outputElement);
  if (previousOutputParent) {
    const existingContent = previousOutputParent.querySelector(`[output-item-id="${outputInfo.id}"]`);
    if (existingContent) {
      (0, import_textHelper.appendOutput)(outputInfo, existingContent, outputOptions);
    } else {
      const newContent = (0, import_textHelper.createOutputContent)(outputInfo.id, outputInfo.text(), outputOptions);
      previousOutputParent.appendChild(newContent);
    }
    previousOutputParent.classList.toggle("scrollbar-visible", previousOutputParent.scrollHeight > previousOutputParent.clientHeight);
    previousOutputParent.scrollTop = scrollTop !== void 0 ? scrollTop : previousOutputParent.scrollHeight;
  } else {
    const existingContent = outputElement.querySelector(`[output-item-id="${outputInfo.id}"]`);
    let contentParent = existingContent?.parentElement;
    if (existingContent && contentParent) {
      (0, import_textHelper.appendOutput)(outputInfo, existingContent, outputOptions);
    } else {
      const newContent = (0, import_textHelper.createOutputContent)(outputInfo.id, outputInfo.text(), outputOptions);
      contentParent = document.createElement("div");
      contentParent.appendChild(newContent);
      while (outputElement.firstChild) {
        outputElement.firstChild.remove();
      }
      outputElement.appendChild(contentParent);
    }
    contentParent.classList.toggle("scrollable", outputScrolling);
    outputElement.classList.toggle("word-wrap", ctx.settings.outputWordWrap);
    disposableStore.push(ctx.onDidChangeSettings((e) => {
      outputElement.classList.toggle("word-wrap", e.outputWordWrap);
    }));
    initializeScroll(contentParent, disposableStore, scrollTop);
  }
  return disposableStore;
}
function renderText(outputInfo, outputElement, ctx) {
  const disposableStore = createDisposableStore();
  clearContainer(outputElement);
  const text = outputInfo.text();
  const outputScrolling = scrollingEnabled(outputInfo, ctx.settings);
  const outputOptions = { linesLimit: ctx.settings.lineLimit, scrollable: outputScrolling, trustHtml: false, linkifyFilePaths: ctx.settings.linkifyFilePaths };
  const content = (0, import_textHelper.createOutputContent)(outputInfo.id, text, outputOptions);
  content.classList.add("output-plaintext");
  content.classList.toggle("word-wrap", ctx.settings.outputWordWrap);
  disposableStore.push(ctx.onDidChangeSettings((e) => {
    content.classList.toggle("word-wrap", e.outputWordWrap);
  }));
  content.classList.toggle("scrollable", outputScrolling);
  outputElement.appendChild(content);
  initializeScroll(content, disposableStore);
  return disposableStore;
}
const activate = (ctx) => {
  const disposables = /* @__PURE__ */ new Map();
  const htmlHooks = /* @__PURE__ */ new Set();
  const jsHooks = /* @__PURE__ */ new Set();
  const latestContext = ctx;
  const style = document.createElement("style");
  style.textContent = `
	#container div.output.remove-padding {
		padding-left: 0;
		padding-right: 0;
	}
	.output-plaintext,
	.output-stream,
	.traceback {
		display: inline-block;
		width: 100%;
		line-height: var(--notebook-cell-output-line-height);
		font-family: var(--notebook-cell-output-font-family);
		font-size: var(--notebook-cell-output-font-size);
		user-select: text;
		-webkit-user-select: text;
		-ms-user-select: text;
		cursor: auto;
		word-wrap: break-word;
		/* text/stream output container should scroll but preserve newline character */
		white-space: pre;
	}
	/* When wordwrap turned on, force it to pre-wrap */
	#container div.output_container .word-wrap {
		white-space: pre-wrap;
	}
	#container div.output>div {
		padding-left: var(--notebook-output-node-left-padding);
		padding-right: var(--notebook-output-node-padding);
		box-sizing: border-box;
		border-width: 1px;
		border-style: solid;
		border-color: transparent;
	}
	#container div.output>div:focus {
		outline: 0;
		border-color: var(--theme-input-focus-border-color);
	}
	#container div.output .scrollable {
		overflow-y: auto;
		max-height: var(--notebook-cell-output-max-height);
	}
	#container div.output .scrollable.scrollbar-visible {
		border-color: var(--vscode-editorWidget-border);
	}
	#container div.output .scrollable.scrollbar-visible:focus {
		border-color: var(--theme-input-focus-border-color);
	}
	#container div.truncation-message {
		font-style: italic;
		font-family: var(--theme-font-family);
		padding-top: 4px;
	}
	#container div.output .scrollable div {
		cursor: text;
	}
	#container div.output .scrollable div a {
		cursor: pointer;
	}
	#container div.output .scrollable.more-above {
		box-shadow: var(--vscode-scrollbar-shadow) 0 6px 6px -6px inset
	}
	.output-plaintext .code-bold,
	.output-stream .code-bold,
	.traceback .code-bold {
		font-weight: bold;
	}
	.output-plaintext .code-italic,
	.output-stream .code-italic,
	.traceback .code-italic {
		font-style: italic;
	}
	.output-plaintext .code-strike-through,
	.output-stream .code-strike-through,
	.traceback .code-strike-through {
		text-decoration: line-through;
	}
	.output-plaintext .code-underline,
	.output-stream .code-underline,
	.traceback .code-underline {
		text-decoration: underline;
	}
	#container ul.error-output-actions {
		margin: 0px;
		padding: 6px 0px 0px 6px;
		padding-inline-start: 0px;
	}
	#container .error-output-actions li {
		padding: 0px 4px 0px 4px;
		border-radius: 5px;
		height: 20px;
		display: inline-flex;
		cursor: pointer;
		border: solid 1px var(--vscode-notebook-cellToolbarSeparator);
	}
	#container .error-output-actions li.hover {
		background-color: var(--vscode-toolbar-hoverBackground);
	}
	#container .error-output-actions li:focus-within {
		border-color: var(--theme-input-focus-border-color);
	}
	#container .error-output-actions a:focus {
		outline: 0;
	}
	#container .error-output-actions li a {
		color: var(--vscode-foreground);
		text-decoration: none;
	}
	#container .error-output-header a {
		padding-right: 12px;
	}
	`;
  document.body.appendChild(style);
  return {
    renderOutputItem: async (outputInfo, element, signal) => {
      element.classList.add("remove-padding");
      switch (outputInfo.mime) {
        case "text/html":
        case "image/svg+xml": {
          if (!ctx.workspace.isTrusted) {
            return;
          }
          await renderHTML(outputInfo, element, signal, htmlHooks);
          break;
        }
        case "application/javascript": {
          if (!ctx.workspace.isTrusted) {
            return;
          }
          renderJavascript(outputInfo, element, signal, jsHooks);
          break;
        }
        case "image/gif":
        case "image/png":
        case "image/jpeg":
        case "image/git":
          {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderImage(outputInfo, element);
            disposables.set(outputInfo.id, disposable);
          }
          break;
        case "application/vnd.code.notebook.error":
          {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderError(outputInfo, element, latestContext, ctx.workspace.isTrusted);
            disposables.set(outputInfo.id, disposable);
          }
          break;
        case "application/vnd.code.notebook.stdout":
        case "application/x.notebook.stdout":
        case "application/x.notebook.stream":
          {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderStream(outputInfo, element, false, latestContext);
            disposables.set(outputInfo.id, disposable);
          }
          break;
        case "application/vnd.code.notebook.stderr":
        case "application/x.notebook.stderr":
          {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderStream(outputInfo, element, true, latestContext);
            disposables.set(outputInfo.id, disposable);
          }
          break;
        case "text/plain":
          {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderText(outputInfo, element, latestContext);
            disposables.set(outputInfo.id, disposable);
          }
          break;
        default:
          if (outputInfo.mime.indexOf("text/") > -1) {
            disposables.get(outputInfo.id)?.dispose();
            const disposable = renderText(outputInfo, element, latestContext);
            disposables.set(outputInfo.id, disposable);
          }
          break;
      }
      if (element.querySelector("div")) {
        element.querySelector("div").tabIndex = 0;
      }
    },
    disposeOutputItem: (id) => {
      if (id) {
        disposables.get(id)?.dispose();
      } else {
        disposables.forEach((d) => d.dispose());
      }
    },
    experimental_registerHtmlRenderingHook: (hook) => {
      htmlHooks.add(hook);
      return {
        dispose: () => {
          htmlHooks.delete(hook);
        }
      };
    },
    experimental_registerJavaScriptRenderingHook: (hook) => {
      jsHooks.add(hook);
      return {
        dispose: () => {
          jsHooks.delete(hook);
        }
      };
    }
  };
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcaW5kZXgudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0IHR5cGUgeyBBY3RpdmF0aW9uRnVuY3Rpb24sIE91dHB1dEl0ZW0sIFJlbmRlcmVyQ29udGV4dCB9IGZyb20gJ3ZzY29kZS1ub3RlYm9vay1yZW5kZXJlcic7XHJcbmltcG9ydCB7IGNyZWF0ZU91dHB1dENvbnRlbnQsIGFwcGVuZE91dHB1dCwgc2Nyb2xsYWJsZUNsYXNzIH0gZnJvbSAnLi90ZXh0SGVscGVyJztcclxuaW1wb3J0IHsgSHRtbFJlbmRlcmluZ0hvb2ssIElEaXNwb3NhYmxlLCBJUmljaFJlbmRlckNvbnRleHQsIEphdmFTY3JpcHRSZW5kZXJpbmdIb29rLCBPdXRwdXRXaXRoQXBwZW5kLCBSZW5kZXJPcHRpb25zIH0gZnJvbSAnLi9yZW5kZXJlclR5cGVzJztcclxuaW1wb3J0IHsgdHRQb2xpY3kgfSBmcm9tICcuL2h0bWxIZWxwZXInO1xyXG5pbXBvcnQgeyBmb3JtYXRTdGFja1RyYWNlIH0gZnJvbSAnLi9zdGFja1RyYWNlSGVscGVyJztcclxuXHJcbmZ1bmN0aW9uIGNsZWFyQ29udGFpbmVyKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpIHtcclxuXHR3aGlsZSAoY29udGFpbmVyLmZpcnN0Q2hpbGQpIHtcclxuXHRcdGNvbnRhaW5lci5maXJzdENoaWxkLnJlbW92ZSgpO1xyXG5cdH1cclxufVxyXG5cclxuZnVuY3Rpb24gcmVuZGVySW1hZ2Uob3V0cHV0SW5mbzogT3V0cHV0SXRlbSwgZWxlbWVudDogSFRNTEVsZW1lbnQpOiBJRGlzcG9zYWJsZSB7XHJcblx0Y29uc3QgYmxvYiA9IG5ldyBCbG9iKFtvdXRwdXRJbmZvLmRhdGEoKSBhcyBVaW50OEFycmF5PEFycmF5QnVmZmVyPl0sIHsgdHlwZTogb3V0cHV0SW5mby5taW1lIH0pO1xyXG5cdGNvbnN0IHNyYyA9IFVSTC5jcmVhdGVPYmplY3RVUkwoYmxvYik7XHJcblx0Y29uc3QgZGlzcG9zYWJsZSA9IHtcclxuXHRcdGRpc3Bvc2U6ICgpID0+IHtcclxuXHRcdFx0VVJMLnJldm9rZU9iamVjdFVSTChzcmMpO1xyXG5cdFx0fVxyXG5cdH07XHJcblxyXG5cdGlmIChlbGVtZW50LmZpcnN0Q2hpbGQpIHtcclxuXHRcdGNvbnN0IGRpc3BsYXkgPSBlbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRpZiAoZGlzcGxheS5maXJzdENoaWxkICYmIGRpc3BsYXkuZmlyc3RDaGlsZC5ub2RlTmFtZSA9PT0gJ0lNRycgJiYgZGlzcGxheS5maXJzdENoaWxkIGluc3RhbmNlb2YgSFRNTEltYWdlRWxlbWVudCkge1xyXG5cdFx0XHRkaXNwbGF5LmZpcnN0Q2hpbGQuc3JjID0gc3JjO1xyXG5cdFx0XHRyZXR1cm4gZGlzcG9zYWJsZTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdGNvbnN0IGltYWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW1nJyk7XHJcblx0aW1hZ2Uuc3JjID0gc3JjO1xyXG5cdGNvbnN0IGFsdCA9IGdldEFsdFRleHQob3V0cHV0SW5mbyk7XHJcblx0aWYgKGFsdCkge1xyXG5cdFx0aW1hZ2UuYWx0ID0gYWx0O1xyXG5cdH1cclxuXHRpbWFnZS5zZXRBdHRyaWJ1dGUoJ2RhdGEtdnNjb2RlLWNvbnRleHQnLCBKU09OLnN0cmluZ2lmeSh7XHJcblx0XHR3ZWJ2aWV3U2VjdGlvbjogJ2ltYWdlJyxcclxuXHRcdG91dHB1dElkOiBvdXRwdXRJbmZvLmlkLFxyXG5cdFx0J3ByZXZlbnREZWZhdWx0Q29udGV4dE1lbnVJdGVtcyc6IHRydWVcclxuXHR9KSk7XHJcblx0Y29uc3QgZGlzcGxheSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xyXG5cdGRpc3BsYXkuY2xhc3NMaXN0LmFkZCgnZGlzcGxheScpO1xyXG5cdGRpc3BsYXkuYXBwZW5kQ2hpbGQoaW1hZ2UpO1xyXG5cdGVsZW1lbnQuYXBwZW5kQ2hpbGQoZGlzcGxheSk7XHJcblxyXG5cdHJldHVybiBkaXNwb3NhYmxlO1xyXG59XHJcblxyXG5jb25zdCBwcmVzZXJ2ZWRTY3JpcHRBdHRyaWJ1dGVzOiAoa2V5b2YgSFRNTFNjcmlwdEVsZW1lbnQpW10gPSBbXHJcblx0J3R5cGUnLCAnc3JjJywgJ25vbmNlJywgJ25vTW9kdWxlJywgJ2FzeW5jJyxcclxuXTtcclxuXHJcbmNvbnN0IGRvbUV2YWwgPSAoY29udGFpbmVyOiBFbGVtZW50KSA9PiB7XHJcblx0Y29uc3QgYXJyID0gQXJyYXkuZnJvbShjb250YWluZXIuZ2V0RWxlbWVudHNCeVRhZ05hbWUoJ3NjcmlwdCcpKTtcclxuXHRmb3IgKGxldCBuID0gMDsgbiA8IGFyci5sZW5ndGg7IG4rKykge1xyXG5cdFx0Y29uc3Qgbm9kZSA9IGFycltuXTtcclxuXHRcdGNvbnN0IHNjcmlwdFRhZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NjcmlwdCcpO1xyXG5cdFx0Y29uc3QgdHJ1c3RlZFNjcmlwdCA9IHR0UG9saWN5Py5jcmVhdGVTY3JpcHQobm9kZS5pbm5lclRleHQpID8/IG5vZGUuaW5uZXJUZXh0O1xyXG5cdFx0c2NyaXB0VGFnLnRleHQgPSB0cnVzdGVkU2NyaXB0IGFzIHN0cmluZztcclxuXHRcdGZvciAoY29uc3Qga2V5IG9mIHByZXNlcnZlZFNjcmlwdEF0dHJpYnV0ZXMpIHtcclxuXHRcdFx0Y29uc3QgdmFsID0gbm9kZVtrZXldIHx8IG5vZGUuZ2V0QXR0cmlidXRlICYmIG5vZGUuZ2V0QXR0cmlidXRlKGtleSk7XHJcblx0XHRcdGlmICh2YWwpIHtcclxuXHRcdFx0XHRzY3JpcHRUYWcuc2V0QXR0cmlidXRlKGtleSwgdmFsIGFzIHVua25vd24gYXMgc3RyaW5nKTtcclxuXHRcdFx0fVxyXG5cdFx0fVxyXG5cclxuXHRcdC8vIFRPRE9AY29ubm9yNDMxMjogc2hvdWxkIHNjcmlwdCB3aXRoIHNyYyBub3QgYmUgcmVtb3ZlZD9cclxuXHRcdGNvbnRhaW5lci5hcHBlbmRDaGlsZChzY3JpcHRUYWcpLnBhcmVudE5vZGUhLnJlbW92ZUNoaWxkKHNjcmlwdFRhZyk7XHJcblx0fVxyXG59O1xyXG5cclxuZnVuY3Rpb24gZ2V0QWx0VGV4dChvdXRwdXRJbmZvOiBPdXRwdXRJdGVtKSB7XHJcblx0Y29uc3QgbWV0YWRhdGEgPSBvdXRwdXRJbmZvLm1ldGFkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5kZWZpbmVkO1xyXG5cdGlmICh0eXBlb2YgbWV0YWRhdGEgPT09ICdvYmplY3QnICYmIG1ldGFkYXRhICYmIHR5cGVvZiBtZXRhZGF0YS52c2NvZGVfYWx0VGV4dCA9PT0gJ3N0cmluZycpIHtcclxuXHRcdHJldHVybiBtZXRhZGF0YS52c2NvZGVfYWx0VGV4dDtcclxuXHR9XHJcblx0cmV0dXJuIHVuZGVmaW5lZDtcclxufVxyXG5cclxuZnVuY3Rpb24gZml4VXBTdmdFbGVtZW50KG91dHB1dEluZm86IE91dHB1dEl0ZW0sIGVsZW1lbnQ6IEhUTUxFbGVtZW50KSB7XHJcblx0aWYgKG91dHB1dEluZm8ubWltZS5pbmRleE9mKCdzdmcnKSA+IC0xKSB7XHJcblx0XHRjb25zdCBzdmdFbGVtZW50ID0gZWxlbWVudC5xdWVyeVNlbGVjdG9yKCdzdmcnKTtcclxuXHRcdGNvbnN0IGFsdFRleHQgPSBnZXRBbHRUZXh0KG91dHB1dEluZm8pO1xyXG5cdFx0aWYgKHN2Z0VsZW1lbnQgJiYgYWx0VGV4dCkge1xyXG5cdFx0XHRjb25zdCB0aXRsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RpdGxlJyk7XHJcblx0XHRcdHRpdGxlLmlubmVyVGV4dCA9IGFsdFRleHQ7XHJcblx0XHRcdHN2Z0VsZW1lbnQucHJlcGVuZCh0aXRsZSk7XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKHN2Z0VsZW1lbnQpIHtcclxuXHRcdFx0c3ZnRWxlbWVudC5jbGFzc0xpc3QuYWRkKCdvdXRwdXQtaW1hZ2UnKTtcclxuXHJcblx0XHRcdHN2Z0VsZW1lbnQuc2V0QXR0cmlidXRlKCdkYXRhLXZzY29kZS1jb250ZXh0JywgSlNPTi5zdHJpbmdpZnkoe1xyXG5cdFx0XHRcdHdlYnZpZXdTZWN0aW9uOiAnaW1hZ2UnLFxyXG5cdFx0XHRcdG91dHB1dElkOiBvdXRwdXRJbmZvLmlkLFxyXG5cdFx0XHRcdCdwcmV2ZW50RGVmYXVsdENvbnRleHRNZW51SXRlbXMnOiB0cnVlXHJcblx0XHRcdH0pKTtcclxuXHRcdH1cclxuXHR9XHJcbn1cclxuXHJcbmFzeW5jIGZ1bmN0aW9uIHJlbmRlckhUTUwob3V0cHV0SW5mbzogT3V0cHV0SXRlbSwgY29udGFpbmVyOiBIVE1MRWxlbWVudCwgc2lnbmFsOiBBYm9ydFNpZ25hbCwgaG9va3M6IEl0ZXJhYmxlPEh0bWxSZW5kZXJpbmdIb29rPik6IFByb21pc2U8dm9pZD4ge1xyXG5cdGNsZWFyQ29udGFpbmVyKGNvbnRhaW5lcik7XHJcblx0bGV0IGVsZW1lbnQ6IEhUTUxFbGVtZW50ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XHJcblx0Y29uc3QgaHRtbENvbnRlbnQgPSBvdXRwdXRJbmZvLnRleHQoKTtcclxuXHRjb25zdCB0cnVzdGVkSHRtbCA9IHR0UG9saWN5Py5jcmVhdGVIVE1MKGh0bWxDb250ZW50KSA/PyBodG1sQ29udGVudDtcclxuXHRlbGVtZW50LmlubmVySFRNTCA9IHRydXN0ZWRIdG1sIGFzIHN0cmluZztcclxuXHRmaXhVcFN2Z0VsZW1lbnQob3V0cHV0SW5mbywgZWxlbWVudCk7XHJcblxyXG5cdGZvciAoY29uc3QgaG9vayBvZiBob29rcykge1xyXG5cdFx0ZWxlbWVudCA9IChhd2FpdCBob29rLnBvc3RSZW5kZXIob3V0cHV0SW5mbywgZWxlbWVudCwgc2lnbmFsKSkgPz8gZWxlbWVudDtcclxuXHRcdGlmIChzaWduYWwuYWJvcnRlZCkge1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRjb250YWluZXIuYXBwZW5kQ2hpbGQoZWxlbWVudCk7XHJcblx0ZG9tRXZhbChlbGVtZW50KTtcclxufVxyXG5cclxuYXN5bmMgZnVuY3Rpb24gcmVuZGVySmF2YXNjcmlwdChvdXRwdXRJbmZvOiBPdXRwdXRJdGVtLCBjb250YWluZXI6IEhUTUxFbGVtZW50LCBzaWduYWw6IEFib3J0U2lnbmFsLCBob29rczogSXRlcmFibGU8SmF2YVNjcmlwdFJlbmRlcmluZ0hvb2s+KTogUHJvbWlzZTx2b2lkPiB7XHJcblx0bGV0IHNjcmlwdFRleHQgPSBvdXRwdXRJbmZvLnRleHQoKTtcclxuXHJcblx0Zm9yIChjb25zdCBob29rIG9mIGhvb2tzKSB7XHJcblx0XHRzY3JpcHRUZXh0ID0gKGF3YWl0IGhvb2sucHJlRXZhbHVhdGUob3V0cHV0SW5mbywgY29udGFpbmVyLCBzY3JpcHRUZXh0LCBzaWduYWwpKSA/PyBzY3JpcHRUZXh0O1xyXG5cdFx0aWYgKHNpZ25hbC5hYm9ydGVkKSB7XHJcblx0XHRcdHJldHVybjtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdGNvbnN0IHNjcmlwdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NjcmlwdCcpO1xyXG5cdHNjcmlwdC50eXBlID0gJ21vZHVsZSc7XHJcblx0c2NyaXB0LnRleHRDb250ZW50ID0gc2NyaXB0VGV4dDtcclxuXHJcblx0Y29uc3QgZWxlbWVudCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xyXG5cdGNvbnN0IHRydXN0ZWRIdG1sID0gdHRQb2xpY3k/LmNyZWF0ZUhUTUwoc2NyaXB0Lm91dGVySFRNTCkgPz8gc2NyaXB0Lm91dGVySFRNTDtcclxuXHRlbGVtZW50LmlubmVySFRNTCA9IHRydXN0ZWRIdG1sIGFzIHN0cmluZztcclxuXHRjb250YWluZXIuYXBwZW5kQ2hpbGQoZWxlbWVudCk7XHJcblx0ZG9tRXZhbChlbGVtZW50KTtcclxufVxyXG5cclxuaW50ZXJmYWNlIEV2ZW50PFQ+IHtcclxuXHQobGlzdGVuZXI6IChlOiBUKSA9PiBhbnksIHRoaXNBcmdzPzogYW55LCBkaXNwb3NhYmxlcz86IElEaXNwb3NhYmxlW10pOiBJRGlzcG9zYWJsZTtcclxufVxyXG5cclxuZnVuY3Rpb24gY3JlYXRlRGlzcG9zYWJsZVN0b3JlKCk6IHsgcHVzaCguLi5kaXNwb3NhYmxlczogSURpc3Bvc2FibGVbXSk6IHZvaWQ7IGRpc3Bvc2UoKTogdm9pZCB9IHtcclxuXHRjb25zdCBsb2NhbERpc3Bvc2FibGVzOiBJRGlzcG9zYWJsZVtdID0gW107XHJcblx0Y29uc3QgZGlzcG9zYWJsZSA9IHtcclxuXHRcdHB1c2g6ICguLi5kaXNwb3NhYmxlczogSURpc3Bvc2FibGVbXSkgPT4ge1xyXG5cdFx0XHRsb2NhbERpc3Bvc2FibGVzLnB1c2goLi4uZGlzcG9zYWJsZXMpO1xyXG5cdFx0fSxcclxuXHRcdGRpc3Bvc2U6ICgpID0+IHtcclxuXHRcdFx0bG9jYWxEaXNwb3NhYmxlcy5mb3JFYWNoKGQgPT4gZC5kaXNwb3NlKCkpO1xyXG5cdFx0fVxyXG5cdH07XHJcblxyXG5cdHJldHVybiBkaXNwb3NhYmxlO1xyXG59XHJcblxyXG50eXBlIERpc3Bvc2FibGVTdG9yZSA9IFJldHVyblR5cGU8dHlwZW9mIGNyZWF0ZURpc3Bvc2FibGVTdG9yZT47XHJcblxyXG5mdW5jdGlvbiByZW5kZXJFcnJvcihcclxuXHRvdXRwdXRJbmZvOiBPdXRwdXRJdGVtLFxyXG5cdG91dHB1dEVsZW1lbnQ6IEhUTUxFbGVtZW50LFxyXG5cdGN0eDogSVJpY2hSZW5kZXJDb250ZXh0LFxyXG5cdHRydXN0SHRtbDogYm9vbGVhblxyXG4pOiBJRGlzcG9zYWJsZSB7XHJcblx0Y29uc3QgZGlzcG9zYWJsZVN0b3JlID0gY3JlYXRlRGlzcG9zYWJsZVN0b3JlKCk7XHJcblxyXG5cdGNsZWFyQ29udGFpbmVyKG91dHB1dEVsZW1lbnQpO1xyXG5cclxuXHR0eXBlIEVycm9yTGlrZSA9IFBhcnRpYWw8RXJyb3I+O1xyXG5cclxuXHRsZXQgZXJyOiBFcnJvckxpa2U7XHJcblx0dHJ5IHtcclxuXHRcdGVyciA9IDxFcnJvckxpa2U+SlNPTi5wYXJzZShvdXRwdXRJbmZvLnRleHQoKSk7XHJcblx0fSBjYXRjaCAoZSkge1xyXG5cdFx0Y29uc29sZS5sb2coZSk7XHJcblx0XHRyZXR1cm4gZGlzcG9zYWJsZVN0b3JlO1xyXG5cdH1cclxuXHJcblx0Y29uc3QgaGVhZGVyTWVzc2FnZSA9IGVyci5uYW1lICYmIGVyci5tZXNzYWdlID8gYCR7ZXJyLm5hbWV9OiAke2Vyci5tZXNzYWdlfWAgOiBlcnIubmFtZSB8fCBlcnIubWVzc2FnZTtcclxuXHJcblx0aWYgKGVyci5zdGFjaykge1xyXG5cdFx0Y29uc3QgbWluaW1hbEVycm9yID0gY3R4LnNldHRpbmdzLm1pbmltYWxFcnJvciAmJiAhIWhlYWRlck1lc3NhZ2U/Lmxlbmd0aDtcclxuXHRcdG91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LmFkZCgndHJhY2ViYWNrJyk7XHJcblxyXG5cdFx0Y29uc3QgeyBmb3JtYXR0ZWRTdGFjaywgZXJyb3JMb2NhdGlvbiB9ID0gZm9ybWF0U3RhY2tUcmFjZShlcnIuc3RhY2ssIHRydXN0SHRtbCk7XHJcblxyXG5cdFx0Y29uc3Qgb3V0cHV0U2Nyb2xsaW5nID0gIW1pbmltYWxFcnJvciAmJiBzY3JvbGxpbmdFbmFibGVkKG91dHB1dEluZm8sIGN0eC5zZXR0aW5ncyk7XHJcblx0XHRjb25zdCBsaW5lTGltaXQgPSBtaW5pbWFsRXJyb3IgPyAxMDAwIDogY3R4LnNldHRpbmdzLmxpbmVMaW1pdDtcclxuXHRcdGNvbnN0IG91dHB1dE9wdGlvbnMgPSB7IGxpbmVzTGltaXQ6IGxpbmVMaW1pdCwgc2Nyb2xsYWJsZTogb3V0cHV0U2Nyb2xsaW5nLCB0cnVzdEh0bWwsIGxpbmtpZnlGaWxlUGF0aHM6IGZhbHNlIH07XHJcblxyXG5cdFx0Y29uc3QgY29udGVudCA9IGNyZWF0ZU91dHB1dENvbnRlbnQob3V0cHV0SW5mby5pZCwgZm9ybWF0dGVkU3RhY2ssIG91dHB1dE9wdGlvbnMpO1xyXG5cdFx0Y29uc3Qgc3RhY2tUcmFjZUVsZW1lbnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcclxuXHRcdHN0YWNrVHJhY2VFbGVtZW50LmFwcGVuZENoaWxkKGNvbnRlbnQpO1xyXG5cdFx0b3V0cHV0RWxlbWVudC5jbGFzc0xpc3QudG9nZ2xlKCd3b3JkLXdyYXAnLCBjdHguc2V0dGluZ3Mub3V0cHV0V29yZFdyYXApO1xyXG5cdFx0ZGlzcG9zYWJsZVN0b3JlLnB1c2goY3R4Lm9uRGlkQ2hhbmdlU2V0dGluZ3MoZSA9PiB7XHJcblx0XHRcdG91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LnRvZ2dsZSgnd29yZC13cmFwJywgZS5vdXRwdXRXb3JkV3JhcCk7XHJcblx0XHR9KSk7XHJcblxyXG5cdFx0aWYgKG1pbmltYWxFcnJvcikge1xyXG5cdFx0XHRjcmVhdGVNaW5pbWFsRXJyb3IoZXJyb3JMb2NhdGlvbiwgaGVhZGVyTWVzc2FnZSwgc3RhY2tUcmFjZUVsZW1lbnQsIG91dHB1dEVsZW1lbnQpO1xyXG5cdFx0fSBlbHNlIHtcclxuXHRcdFx0c3RhY2tUcmFjZUVsZW1lbnQuY2xhc3NMaXN0LnRvZ2dsZSgnc2Nyb2xsYWJsZScsIG91dHB1dFNjcm9sbGluZyk7XHJcblx0XHRcdG91dHB1dEVsZW1lbnQuYXBwZW5kQ2hpbGQoc3RhY2tUcmFjZUVsZW1lbnQpO1xyXG5cdFx0XHRpbml0aWFsaXplU2Nyb2xsKHN0YWNrVHJhY2VFbGVtZW50LCBkaXNwb3NhYmxlU3RvcmUpO1xyXG5cdFx0fVxyXG5cdH0gZWxzZSB7XHJcblx0XHRjb25zdCBoZWFkZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcclxuXHRcdGlmIChoZWFkZXJNZXNzYWdlKSB7XHJcblx0XHRcdGhlYWRlci5pbm5lclRleHQgPSBoZWFkZXJNZXNzYWdlO1xyXG5cdFx0XHRvdXRwdXRFbGVtZW50LmFwcGVuZENoaWxkKGhlYWRlcik7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHRvdXRwdXRFbGVtZW50LmNsYXNzTGlzdC5hZGQoJ2Vycm9yJyk7XHJcblx0cmV0dXJuIGRpc3Bvc2FibGVTdG9yZTtcclxufVxyXG5cclxuZnVuY3Rpb24gY3JlYXRlTWluaW1hbEVycm9yKGVycm9yTG9jYXRpb246IHN0cmluZyB8IHVuZGVmaW5lZCwgaGVhZGVyTWVzc2FnZTogc3RyaW5nLCBzdGFja1RyYWNlOiBIVE1MRGl2RWxlbWVudCwgb3V0cHV0RWxlbWVudDogSFRNTEVsZW1lbnQpIHtcclxuXHRjb25zdCBvdXRwdXREaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcclxuXHRjb25zdCBoZWFkZXJTZWN0aW9uID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XHJcblx0aGVhZGVyU2VjdGlvbi5jbGFzc0xpc3QuYWRkKCdlcnJvci1vdXRwdXQtaGVhZGVyJyk7XHJcblxyXG5cdGlmIChlcnJvckxvY2F0aW9uICYmIGVycm9yTG9jYXRpb24uaW5kZXhPZignPGEnKSA9PT0gMCkge1xyXG5cdFx0aGVhZGVyU2VjdGlvbi5pbm5lckhUTUwgPSBlcnJvckxvY2F0aW9uO1xyXG5cdH1cclxuXHRjb25zdCBoZWFkZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XHJcblx0aGVhZGVyLmlubmVyVGV4dCA9IGhlYWRlck1lc3NhZ2U7XHJcblx0aGVhZGVyU2VjdGlvbi5hcHBlbmRDaGlsZChoZWFkZXIpO1xyXG5cdG91dHB1dERpdi5hcHBlbmRDaGlsZChoZWFkZXJTZWN0aW9uKTtcclxuXHJcblx0ZnVuY3Rpb24gYWRkQnV0dG9uKGxpbmtFbGVtZW50OiBIVE1MRWxlbWVudCkge1xyXG5cdFx0Y29uc3QgYnV0dG9uID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGknKTtcclxuXHRcdGJ1dHRvbi5hcHBlbmRDaGlsZChsaW5rRWxlbWVudCk7XHJcblx0XHQvLyB0aGUgOmhvdmVyIGNzcyBzZWxlY3RvciBkb2Vzbid0IHdvcmsgaW4gdGhlIHdlYnZpZXcsXHJcblx0XHQvLyBzbyB3ZSBuZWVkIHRvIGFkZCB0aGUgaG92ZXIgY2xhc3MgbWFudWFsbHlcclxuXHRcdGJ1dHRvbi5vbm1vdXNlb3ZlciA9IGZ1bmN0aW9uICgpIHtcclxuXHRcdFx0YnV0dG9uLmNsYXNzTGlzdC5hZGQoJ2hvdmVyJyk7XHJcblx0XHR9O1xyXG5cdFx0YnV0dG9uLm9ubW91c2VvdXQgPSBmdW5jdGlvbiAoKSB7XHJcblx0XHRcdGJ1dHRvbi5jbGFzc0xpc3QucmVtb3ZlKCdob3ZlcicpO1xyXG5cdFx0fTtcclxuXHRcdHJldHVybiBidXR0b247XHJcblx0fVxyXG5cclxuXHRjb25zdCBidXR0b25zID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndWwnKTtcclxuXHRidXR0b25zLmNsYXNzTGlzdC5hZGQoJ2Vycm9yLW91dHB1dC1hY3Rpb25zJyk7XHJcblx0b3V0cHV0RGl2LmFwcGVuZENoaWxkKGJ1dHRvbnMpO1xyXG5cclxuXHRjb25zdCB0b2dnbGVTdGFja0xpbmsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhJyk7XHJcblx0dG9nZ2xlU3RhY2tMaW5rLmlubmVyVGV4dCA9ICdTaG93IERldGFpbHMnO1xyXG5cdHRvZ2dsZVN0YWNrTGluay5ocmVmID0gJyMhJztcclxuXHRidXR0b25zLmFwcGVuZENoaWxkKGFkZEJ1dHRvbih0b2dnbGVTdGFja0xpbmspKTtcclxuXHJcblx0dG9nZ2xlU3RhY2tMaW5rLm9uY2xpY2sgPSAoZSkgPT4ge1xyXG5cdFx0ZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG5cdFx0Y29uc3QgaGlkZGVuID0gc3RhY2tUcmFjZS5zdHlsZS5kaXNwbGF5ID09PSAnbm9uZSc7XHJcblx0XHRzdGFja1RyYWNlLnN0eWxlLmRpc3BsYXkgPSBoaWRkZW4gPyAnJyA6ICdub25lJztcclxuXHRcdHRvZ2dsZVN0YWNrTGluay5pbm5lclRleHQgPSBoaWRkZW4gPyAnSGlkZSBEZXRhaWxzJyA6ICdTaG93IERldGFpbHMnO1xyXG5cdH07XHJcblxyXG5cdG91dHB1dERpdi5hcHBlbmRDaGlsZChzdGFja1RyYWNlKTtcclxuXHRzdGFja1RyYWNlLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XHJcblx0b3V0cHV0RWxlbWVudC5hcHBlbmRDaGlsZChvdXRwdXREaXYpO1xyXG59XHJcblxyXG5mdW5jdGlvbiBnZXRQcmV2aW91c01hdGNoaW5nQ29udGVudEdyb3VwKG91dHB1dEVsZW1lbnQ6IEhUTUxFbGVtZW50KSB7XHJcblx0Y29uc3Qgb3V0cHV0Q29udGFpbmVyID0gb3V0cHV0RWxlbWVudC5wYXJlbnRFbGVtZW50O1xyXG5cdGxldCBtYXRjaDogSFRNTEVsZW1lbnQgfCB1bmRlZmluZWQgPSB1bmRlZmluZWQ7XHJcblxyXG5cdGxldCBwcmV2aW91cyA9IG91dHB1dENvbnRhaW5lcj8ucHJldmlvdXNTaWJsaW5nO1xyXG5cdHdoaWxlIChwcmV2aW91cykge1xyXG5cdFx0Y29uc3Qgb3V0cHV0RWxlbWVudCA9IChwcmV2aW91cy5maXJzdENoaWxkIGFzIEhUTUxFbGVtZW50IHwgbnVsbCk7XHJcblx0XHRpZiAoIW91dHB1dEVsZW1lbnQgfHwgIW91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LmNvbnRhaW5zKCdvdXRwdXQtc3RyZWFtJykpIHtcclxuXHRcdFx0YnJlYWs7XHJcblx0XHR9XHJcblxyXG5cdFx0bWF0Y2ggPSBvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0XHRwcmV2aW91cyA9IHByZXZpb3VzPy5wcmV2aW91c1NpYmxpbmc7XHJcblx0fVxyXG5cclxuXHRyZXR1cm4gbWF0Y2g7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIG9uU2Nyb2xsSGFuZGxlcihlOiBnbG9iYWxUaGlzLkV2ZW50KSB7XHJcblx0Y29uc3QgdGFyZ2V0ID0gZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQ7XHJcblx0aWYgKHRhcmdldC5zY3JvbGxUb3AgPT09IDApIHtcclxuXHRcdHRhcmdldC5jbGFzc0xpc3QucmVtb3ZlKCdtb3JlLWFib3ZlJyk7XHJcblx0fSBlbHNlIHtcclxuXHRcdHRhcmdldC5jbGFzc0xpc3QuYWRkKCdtb3JlLWFib3ZlJyk7XHJcblx0fVxyXG59XHJcblxyXG5mdW5jdGlvbiBvbktleXByZXNzSGFuZGxlcihlOiBLZXlib2FyZEV2ZW50KSB7XHJcblx0aWYgKGUuY3RybEtleSB8fCBlLnNoaWZ0S2V5KSB7XHJcblx0XHRyZXR1cm47XHJcblx0fVxyXG5cdGlmIChlLmNvZGUgPT09ICdBcnJvd0Rvd24nIHx8IGUuY29kZSA9PT0gJ0Fycm93VXAnIHx8XHJcblx0XHRlLmNvZGUgPT09ICdFbmQnIHx8IGUuY29kZSA9PT0gJ0hvbWUnIHx8XHJcblx0XHRlLmNvZGUgPT09ICdQYWdlVXAnIHx8IGUuY29kZSA9PT0gJ1BhZ2VEb3duJykge1xyXG5cdFx0Ly8gVGhlc2Ugc2hvdWxkIGNoYW5nZSB0aGUgc2Nyb2xsIHBvc2l0aW9uLCBub3QgYWRqdXN0IHRoZSBzZWxlY3RlZCBjZWxsIGluIHRoZSBub3RlYm9va1xyXG5cdFx0ZS5zdG9wUHJvcGFnYXRpb24oKTtcclxuXHR9XHJcbn1cclxuXHJcbi8vIGlmIHRoZXJlIGlzIGEgc2Nyb2xsYWJsZSBvdXRwdXQsIGl0IHdpbGwgYmUgc2Nyb2xsZWQgdG8gdGhlIGdpdmVuIHZhbHVlIGlmIHByb3ZpZGVkIG9yIHRoZSBib3R0b20gb2YgdGhlIGVsZW1lbnRcclxuZnVuY3Rpb24gaW5pdGlhbGl6ZVNjcm9sbChzY3JvbGxhYmxlRWxlbWVudDogSFRNTEVsZW1lbnQsIGRpc3Bvc2FibGVzOiBEaXNwb3NhYmxlU3RvcmUsIHNjcm9sbFRvcD86IG51bWJlcikge1xyXG5cdGlmIChzY3JvbGxhYmxlRWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoc2Nyb2xsYWJsZUNsYXNzKSkge1xyXG5cdFx0Y29uc3Qgc2Nyb2xsYmFyVmlzaWJsZSA9IHNjcm9sbGFibGVFbGVtZW50LnNjcm9sbEhlaWdodCA+IHNjcm9sbGFibGVFbGVtZW50LmNsaWVudEhlaWdodDtcclxuXHRcdHNjcm9sbGFibGVFbGVtZW50LmNsYXNzTGlzdC50b2dnbGUoJ3Njcm9sbGJhci12aXNpYmxlJywgc2Nyb2xsYmFyVmlzaWJsZSk7XHJcblx0XHRzY3JvbGxhYmxlRWxlbWVudC5zY3JvbGxUb3AgPSBzY3JvbGxUb3AgIT09IHVuZGVmaW5lZCA/IHNjcm9sbFRvcCA6IHNjcm9sbGFibGVFbGVtZW50LnNjcm9sbEhlaWdodDtcclxuXHRcdGlmIChzY3JvbGxiYXJWaXNpYmxlKSB7XHJcblx0XHRcdHNjcm9sbGFibGVFbGVtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Njcm9sbCcsIG9uU2Nyb2xsSGFuZGxlcik7XHJcblx0XHRcdGRpc3Bvc2FibGVzLnB1c2goeyBkaXNwb3NlOiAoKSA9PiBzY3JvbGxhYmxlRWxlbWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdzY3JvbGwnLCBvblNjcm9sbEhhbmRsZXIpIH0pO1xyXG5cdFx0XHRzY3JvbGxhYmxlRWxlbWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25LZXlwcmVzc0hhbmRsZXIpO1xyXG5cdFx0XHRkaXNwb3NhYmxlcy5wdXNoKHsgZGlzcG9zZTogKCkgPT4gc2Nyb2xsYWJsZUVsZW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uS2V5cHJlc3NIYW5kbGVyKSB9KTtcclxuXHRcdH1cclxuXHR9XHJcbn1cclxuXHJcbi8vIEZpbmQgdGhlIHNjcm9sbFRvcCBvZiB0aGUgZXhpc3Rpbmcgc2Nyb2xsYWJsZSBvdXRwdXQsIHJldHVybiB1bmRlZmluZWQgaWYgYXQgdGhlIGJvdHRvbSBvciBlbGVtZW50IGRvZXNuJ3QgZXhpc3RcclxuZnVuY3Rpb24gZmluZFNjcm9sbGVkSGVpZ2h0KGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpOiBudW1iZXIgfCB1bmRlZmluZWQge1xyXG5cdGNvbnN0IHNjcm9sbGFibGVFbGVtZW50ID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJy4nICsgc2Nyb2xsYWJsZUNsYXNzKTtcclxuXHRpZiAoc2Nyb2xsYWJsZUVsZW1lbnQgJiYgc2Nyb2xsYWJsZUVsZW1lbnQuc2Nyb2xsSGVpZ2h0IC0gc2Nyb2xsYWJsZUVsZW1lbnQuc2Nyb2xsVG9wIC0gc2Nyb2xsYWJsZUVsZW1lbnQuY2xpZW50SGVpZ2h0ID4gMikge1xyXG5cdFx0Ly8gbm90IHNjcm9sbGVkIHRvIHRoZSBib3R0b21cclxuXHRcdHJldHVybiBzY3JvbGxhYmxlRWxlbWVudC5zY3JvbGxUb3A7XHJcblx0fVxyXG5cdHJldHVybiB1bmRlZmluZWQ7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIHNjcm9sbGluZ0VuYWJsZWQob3V0cHV0OiBPdXRwdXRJdGVtLCBvcHRpb25zOiBSZW5kZXJPcHRpb25zKSB7XHJcblx0Y29uc3QgbWV0YWRhdGEgPSBvdXRwdXQubWV0YWRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmRlZmluZWQ7XHJcblx0cmV0dXJuICh0eXBlb2YgbWV0YWRhdGEgPT09ICdvYmplY3QnICYmIG1ldGFkYXRhXHJcblx0XHQmJiB0eXBlb2YgbWV0YWRhdGEuc2Nyb2xsYWJsZSA9PT0gJ2Jvb2xlYW4nKSA/XHJcblx0XHRtZXRhZGF0YS5zY3JvbGxhYmxlIDogb3B0aW9ucy5vdXRwdXRTY3JvbGxpbmc7XHJcbn1cclxuXHJcbi8vICBkaXYuY2VsbF9jb250YWluZXJcclxuLy8gICAgZGl2Lm91dHB1dF9jb250YWluZXJcclxuLy8gICAgICBkaXYub3V0cHV0Lm91dHB1dC1zdHJlYW1cdFx0PC0tIG91dHB1dEVsZW1lbnQgcGFyYW1ldGVyXHJcbi8vICAgICAgICBkaXYuc2Nyb2xsYWJsZT8gdGFiaW5kZXg9XCIwXCIgXHQ8LS0gY29udGVudFBhcmVudFxyXG4vLyAgICAgICAgICBkaXYgb3V0cHV0LWl0ZW0taWQ9XCJ7Z3VpZH1cIlx0PC0tIGNvbnRlbnQgZnJvbSBvdXRwdXRJdGVtIHBhcmFtZXRlclxyXG5mdW5jdGlvbiByZW5kZXJTdHJlYW0ob3V0cHV0SW5mbzogT3V0cHV0V2l0aEFwcGVuZCwgb3V0cHV0RWxlbWVudDogSFRNTEVsZW1lbnQsIGVycm9yOiBib29sZWFuLCBjdHg6IElSaWNoUmVuZGVyQ29udGV4dCk6IElEaXNwb3NhYmxlIHtcclxuXHRjb25zdCBkaXNwb3NhYmxlU3RvcmUgPSBjcmVhdGVEaXNwb3NhYmxlU3RvcmUoKTtcclxuXHRjb25zdCBvdXRwdXRTY3JvbGxpbmcgPSBzY3JvbGxpbmdFbmFibGVkKG91dHB1dEluZm8sIGN0eC5zZXR0aW5ncyk7XHJcblx0Y29uc3Qgb3V0cHV0T3B0aW9ucyA9IHsgbGluZXNMaW1pdDogY3R4LnNldHRpbmdzLmxpbmVMaW1pdCwgc2Nyb2xsYWJsZTogb3V0cHV0U2Nyb2xsaW5nLCB0cnVzdEh0bWw6IGZhbHNlLCBlcnJvciwgbGlua2lmeUZpbGVQYXRoczogY3R4LnNldHRpbmdzLmxpbmtpZnlGaWxlUGF0aHMgfTtcclxuXHJcblx0b3V0cHV0RWxlbWVudC5jbGFzc0xpc3QuYWRkKCdvdXRwdXQtc3RyZWFtJyk7XHJcblxyXG5cdGNvbnN0IHNjcm9sbFRvcCA9IG91dHB1dFNjcm9sbGluZyA/IGZpbmRTY3JvbGxlZEhlaWdodChvdXRwdXRFbGVtZW50KSA6IHVuZGVmaW5lZDtcclxuXHJcblx0Y29uc3QgcHJldmlvdXNPdXRwdXRQYXJlbnQgPSBnZXRQcmV2aW91c01hdGNoaW5nQ29udGVudEdyb3VwKG91dHB1dEVsZW1lbnQpO1xyXG5cdC8vIElmIHRoZSBwcmV2aW91cyBvdXRwdXQgaXRlbSBmb3IgdGhlIHNhbWUgY2VsbCB3YXMgYWxzbyBhIHN0cmVhbSwgYXBwZW5kIHRoaXMgb3V0cHV0IHRvIHRoZSBwcmV2aW91c1xyXG5cdGlmIChwcmV2aW91c091dHB1dFBhcmVudCkge1xyXG5cdFx0Y29uc3QgZXhpc3RpbmdDb250ZW50ID0gcHJldmlvdXNPdXRwdXRQYXJlbnQucXVlcnlTZWxlY3RvcihgW291dHB1dC1pdGVtLWlkPVwiJHtvdXRwdXRJbmZvLmlkfVwiXWApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcclxuXHRcdGlmIChleGlzdGluZ0NvbnRlbnQpIHtcclxuXHRcdFx0YXBwZW5kT3V0cHV0KG91dHB1dEluZm8sIGV4aXN0aW5nQ29udGVudCwgb3V0cHV0T3B0aW9ucyk7XHJcblx0XHR9IGVsc2Uge1xyXG5cdFx0XHRjb25zdCBuZXdDb250ZW50ID0gY3JlYXRlT3V0cHV0Q29udGVudChvdXRwdXRJbmZvLmlkLCBvdXRwdXRJbmZvLnRleHQoKSwgb3V0cHV0T3B0aW9ucyk7XHJcblx0XHRcdHByZXZpb3VzT3V0cHV0UGFyZW50LmFwcGVuZENoaWxkKG5ld0NvbnRlbnQpO1xyXG5cdFx0fVxyXG5cdFx0cHJldmlvdXNPdXRwdXRQYXJlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnc2Nyb2xsYmFyLXZpc2libGUnLCBwcmV2aW91c091dHB1dFBhcmVudC5zY3JvbGxIZWlnaHQgPiBwcmV2aW91c091dHB1dFBhcmVudC5jbGllbnRIZWlnaHQpO1xyXG5cdFx0cHJldmlvdXNPdXRwdXRQYXJlbnQuc2Nyb2xsVG9wID0gc2Nyb2xsVG9wICE9PSB1bmRlZmluZWQgPyBzY3JvbGxUb3AgOiBwcmV2aW91c091dHB1dFBhcmVudC5zY3JvbGxIZWlnaHQ7XHJcblx0fSBlbHNlIHtcclxuXHRcdGNvbnN0IGV4aXN0aW5nQ29udGVudCA9IG91dHB1dEVsZW1lbnQucXVlcnlTZWxlY3RvcihgW291dHB1dC1pdGVtLWlkPVwiJHtvdXRwdXRJbmZvLmlkfVwiXWApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcclxuXHRcdGxldCBjb250ZW50UGFyZW50ID0gZXhpc3RpbmdDb250ZW50Py5wYXJlbnRFbGVtZW50O1xyXG5cdFx0aWYgKGV4aXN0aW5nQ29udGVudCAmJiBjb250ZW50UGFyZW50KSB7XHJcblx0XHRcdGFwcGVuZE91dHB1dChvdXRwdXRJbmZvLCBleGlzdGluZ0NvbnRlbnQsIG91dHB1dE9wdGlvbnMpO1xyXG5cdFx0fSBlbHNlIHtcclxuXHRcdFx0Y29uc3QgbmV3Q29udGVudCA9IGNyZWF0ZU91dHB1dENvbnRlbnQob3V0cHV0SW5mby5pZCwgb3V0cHV0SW5mby50ZXh0KCksIG91dHB1dE9wdGlvbnMpO1xyXG5cdFx0XHRjb250ZW50UGFyZW50ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XHJcblx0XHRcdGNvbnRlbnRQYXJlbnQuYXBwZW5kQ2hpbGQobmV3Q29udGVudCk7XHJcblx0XHRcdHdoaWxlIChvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQpIHtcclxuXHRcdFx0XHRvdXRwdXRFbGVtZW50LmZpcnN0Q2hpbGQucmVtb3ZlKCk7XHJcblx0XHRcdH1cclxuXHRcdFx0b3V0cHV0RWxlbWVudC5hcHBlbmRDaGlsZChjb250ZW50UGFyZW50KTtcclxuXHRcdH1cclxuXHJcblx0XHRjb250ZW50UGFyZW50LmNsYXNzTGlzdC50b2dnbGUoJ3Njcm9sbGFibGUnLCBvdXRwdXRTY3JvbGxpbmcpO1xyXG5cdFx0b3V0cHV0RWxlbWVudC5jbGFzc0xpc3QudG9nZ2xlKCd3b3JkLXdyYXAnLCBjdHguc2V0dGluZ3Mub3V0cHV0V29yZFdyYXApO1xyXG5cdFx0ZGlzcG9zYWJsZVN0b3JlLnB1c2goY3R4Lm9uRGlkQ2hhbmdlU2V0dGluZ3MoZSA9PiB7XHJcblx0XHRcdG91dHB1dEVsZW1lbnQuY2xhc3NMaXN0LnRvZ2dsZSgnd29yZC13cmFwJywgZS5vdXRwdXRXb3JkV3JhcCk7XHJcblx0XHR9KSk7XHJcblxyXG5cdFx0aW5pdGlhbGl6ZVNjcm9sbChjb250ZW50UGFyZW50LCBkaXNwb3NhYmxlU3RvcmUsIHNjcm9sbFRvcCk7XHJcblx0fVxyXG5cclxuXHRyZXR1cm4gZGlzcG9zYWJsZVN0b3JlO1xyXG59XHJcblxyXG5mdW5jdGlvbiByZW5kZXJUZXh0KG91dHB1dEluZm86IE91dHB1dEl0ZW0sIG91dHB1dEVsZW1lbnQ6IEhUTUxFbGVtZW50LCBjdHg6IElSaWNoUmVuZGVyQ29udGV4dCk6IElEaXNwb3NhYmxlIHtcclxuXHRjb25zdCBkaXNwb3NhYmxlU3RvcmUgPSBjcmVhdGVEaXNwb3NhYmxlU3RvcmUoKTtcclxuXHRjbGVhckNvbnRhaW5lcihvdXRwdXRFbGVtZW50KTtcclxuXHJcblx0Y29uc3QgdGV4dCA9IG91dHB1dEluZm8udGV4dCgpO1xyXG5cdGNvbnN0IG91dHB1dFNjcm9sbGluZyA9IHNjcm9sbGluZ0VuYWJsZWQob3V0cHV0SW5mbywgY3R4LnNldHRpbmdzKTtcclxuXHRjb25zdCBvdXRwdXRPcHRpb25zID0geyBsaW5lc0xpbWl0OiBjdHguc2V0dGluZ3MubGluZUxpbWl0LCBzY3JvbGxhYmxlOiBvdXRwdXRTY3JvbGxpbmcsIHRydXN0SHRtbDogZmFsc2UsIGxpbmtpZnlGaWxlUGF0aHM6IGN0eC5zZXR0aW5ncy5saW5raWZ5RmlsZVBhdGhzIH07XHJcblx0Y29uc3QgY29udGVudCA9IGNyZWF0ZU91dHB1dENvbnRlbnQob3V0cHV0SW5mby5pZCwgdGV4dCwgb3V0cHV0T3B0aW9ucyk7XHJcblx0Y29udGVudC5jbGFzc0xpc3QuYWRkKCdvdXRwdXQtcGxhaW50ZXh0Jyk7XHJcblx0Y29udGVudC5jbGFzc0xpc3QudG9nZ2xlKCd3b3JkLXdyYXAnLCBjdHguc2V0dGluZ3Mub3V0cHV0V29yZFdyYXApO1xyXG5cdGRpc3Bvc2FibGVTdG9yZS5wdXNoKGN0eC5vbkRpZENoYW5nZVNldHRpbmdzKGUgPT4ge1xyXG5cdFx0Y29udGVudC5jbGFzc0xpc3QudG9nZ2xlKCd3b3JkLXdyYXAnLCBlLm91dHB1dFdvcmRXcmFwKTtcclxuXHR9KSk7XHJcblxyXG5cdGNvbnRlbnQuY2xhc3NMaXN0LnRvZ2dsZSgnc2Nyb2xsYWJsZScsIG91dHB1dFNjcm9sbGluZyk7XHJcblx0b3V0cHV0RWxlbWVudC5hcHBlbmRDaGlsZChjb250ZW50KTtcclxuXHRpbml0aWFsaXplU2Nyb2xsKGNvbnRlbnQsIGRpc3Bvc2FibGVTdG9yZSk7XHJcblxyXG5cdHJldHVybiBkaXNwb3NhYmxlU3RvcmU7XHJcbn1cclxuXHJcbmV4cG9ydCBjb25zdCBhY3RpdmF0ZTogQWN0aXZhdGlvbkZ1bmN0aW9uPHZvaWQ+ID0gKGN0eCkgPT4ge1xyXG5cdGNvbnN0IGRpc3Bvc2FibGVzID0gbmV3IE1hcDxzdHJpbmcsIElEaXNwb3NhYmxlPigpO1xyXG5cdGNvbnN0IGh0bWxIb29rcyA9IG5ldyBTZXQ8SHRtbFJlbmRlcmluZ0hvb2s+KCk7XHJcblx0Y29uc3QganNIb29rcyA9IG5ldyBTZXQ8SmF2YVNjcmlwdFJlbmRlcmluZ0hvb2s+KCk7XHJcblxyXG5cdGNvbnN0IGxhdGVzdENvbnRleHQgPSBjdHggYXMgKFJlbmRlcmVyQ29udGV4dDx2b2lkPiAmIHsgcmVhZG9ubHkgc2V0dGluZ3M6IFJlbmRlck9wdGlvbnM7IHJlYWRvbmx5IG9uRGlkQ2hhbmdlU2V0dGluZ3M6IEV2ZW50PFJlbmRlck9wdGlvbnM+IH0pO1xyXG5cclxuXHRjb25zdCBzdHlsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3N0eWxlJyk7XHJcblx0c3R5bGUudGV4dENvbnRlbnQgPSBgXHJcblx0I2NvbnRhaW5lciBkaXYub3V0cHV0LnJlbW92ZS1wYWRkaW5nIHtcclxuXHRcdHBhZGRpbmctbGVmdDogMDtcclxuXHRcdHBhZGRpbmctcmlnaHQ6IDA7XHJcblx0fVxyXG5cdC5vdXRwdXQtcGxhaW50ZXh0LFxyXG5cdC5vdXRwdXQtc3RyZWFtLFxyXG5cdC50cmFjZWJhY2sge1xyXG5cdFx0ZGlzcGxheTogaW5saW5lLWJsb2NrO1xyXG5cdFx0d2lkdGg6IDEwMCU7XHJcblx0XHRsaW5lLWhlaWdodDogdmFyKC0tbm90ZWJvb2stY2VsbC1vdXRwdXQtbGluZS1oZWlnaHQpO1xyXG5cdFx0Zm9udC1mYW1pbHk6IHZhcigtLW5vdGVib29rLWNlbGwtb3V0cHV0LWZvbnQtZmFtaWx5KTtcclxuXHRcdGZvbnQtc2l6ZTogdmFyKC0tbm90ZWJvb2stY2VsbC1vdXRwdXQtZm9udC1zaXplKTtcclxuXHRcdHVzZXItc2VsZWN0OiB0ZXh0O1xyXG5cdFx0LXdlYmtpdC11c2VyLXNlbGVjdDogdGV4dDtcclxuXHRcdC1tcy11c2VyLXNlbGVjdDogdGV4dDtcclxuXHRcdGN1cnNvcjogYXV0bztcclxuXHRcdHdvcmQtd3JhcDogYnJlYWstd29yZDtcclxuXHRcdC8qIHRleHQvc3RyZWFtIG91dHB1dCBjb250YWluZXIgc2hvdWxkIHNjcm9sbCBidXQgcHJlc2VydmUgbmV3bGluZSBjaGFyYWN0ZXIgKi9cclxuXHRcdHdoaXRlLXNwYWNlOiBwcmU7XHJcblx0fVxyXG5cdC8qIFdoZW4gd29yZHdyYXAgdHVybmVkIG9uLCBmb3JjZSBpdCB0byBwcmUtd3JhcCAqL1xyXG5cdCNjb250YWluZXIgZGl2Lm91dHB1dF9jb250YWluZXIgLndvcmQtd3JhcCB7XHJcblx0XHR3aGl0ZS1zcGFjZTogcHJlLXdyYXA7XHJcblx0fVxyXG5cdCNjb250YWluZXIgZGl2Lm91dHB1dD5kaXYge1xyXG5cdFx0cGFkZGluZy1sZWZ0OiB2YXIoLS1ub3RlYm9vay1vdXRwdXQtbm9kZS1sZWZ0LXBhZGRpbmcpO1xyXG5cdFx0cGFkZGluZy1yaWdodDogdmFyKC0tbm90ZWJvb2stb3V0cHV0LW5vZGUtcGFkZGluZyk7XHJcblx0XHRib3gtc2l6aW5nOiBib3JkZXItYm94O1xyXG5cdFx0Ym9yZGVyLXdpZHRoOiAxcHg7XHJcblx0XHRib3JkZXItc3R5bGU6IHNvbGlkO1xyXG5cdFx0Ym9yZGVyLWNvbG9yOiB0cmFuc3BhcmVudDtcclxuXHR9XHJcblx0I2NvbnRhaW5lciBkaXYub3V0cHV0PmRpdjpmb2N1cyB7XHJcblx0XHRvdXRsaW5lOiAwO1xyXG5cdFx0Ym9yZGVyLWNvbG9yOiB2YXIoLS10aGVtZS1pbnB1dC1mb2N1cy1ib3JkZXItY29sb3IpO1xyXG5cdH1cclxuXHQjY29udGFpbmVyIGRpdi5vdXRwdXQgLnNjcm9sbGFibGUge1xyXG5cdFx0b3ZlcmZsb3cteTogYXV0bztcclxuXHRcdG1heC1oZWlnaHQ6IHZhcigtLW5vdGVib29rLWNlbGwtb3V0cHV0LW1heC1oZWlnaHQpO1xyXG5cdH1cclxuXHQjY29udGFpbmVyIGRpdi5vdXRwdXQgLnNjcm9sbGFibGUuc2Nyb2xsYmFyLXZpc2libGUge1xyXG5cdFx0Ym9yZGVyLWNvbG9yOiB2YXIoLS12c2NvZGUtZWRpdG9yV2lkZ2V0LWJvcmRlcik7XHJcblx0fVxyXG5cdCNjb250YWluZXIgZGl2Lm91dHB1dCAuc2Nyb2xsYWJsZS5zY3JvbGxiYXItdmlzaWJsZTpmb2N1cyB7XHJcblx0XHRib3JkZXItY29sb3I6IHZhcigtLXRoZW1lLWlucHV0LWZvY3VzLWJvcmRlci1jb2xvcik7XHJcblx0fVxyXG5cdCNjb250YWluZXIgZGl2LnRydW5jYXRpb24tbWVzc2FnZSB7XHJcblx0XHRmb250LXN0eWxlOiBpdGFsaWM7XHJcblx0XHRmb250LWZhbWlseTogdmFyKC0tdGhlbWUtZm9udC1mYW1pbHkpO1xyXG5cdFx0cGFkZGluZy10b3A6IDRweDtcclxuXHR9XHJcblx0I2NvbnRhaW5lciBkaXYub3V0cHV0IC5zY3JvbGxhYmxlIGRpdiB7XHJcblx0XHRjdXJzb3I6IHRleHQ7XHJcblx0fVxyXG5cdCNjb250YWluZXIgZGl2Lm91dHB1dCAuc2Nyb2xsYWJsZSBkaXYgYSB7XHJcblx0XHRjdXJzb3I6IHBvaW50ZXI7XHJcblx0fVxyXG5cdCNjb250YWluZXIgZGl2Lm91dHB1dCAuc2Nyb2xsYWJsZS5tb3JlLWFib3ZlIHtcclxuXHRcdGJveC1zaGFkb3c6IHZhcigtLXZzY29kZS1zY3JvbGxiYXItc2hhZG93KSAwIDZweCA2cHggLTZweCBpbnNldFxyXG5cdH1cclxuXHQub3V0cHV0LXBsYWludGV4dCAuY29kZS1ib2xkLFxyXG5cdC5vdXRwdXQtc3RyZWFtIC5jb2RlLWJvbGQsXHJcblx0LnRyYWNlYmFjayAuY29kZS1ib2xkIHtcclxuXHRcdGZvbnQtd2VpZ2h0OiBib2xkO1xyXG5cdH1cclxuXHQub3V0cHV0LXBsYWludGV4dCAuY29kZS1pdGFsaWMsXHJcblx0Lm91dHB1dC1zdHJlYW0gLmNvZGUtaXRhbGljLFxyXG5cdC50cmFjZWJhY2sgLmNvZGUtaXRhbGljIHtcclxuXHRcdGZvbnQtc3R5bGU6IGl0YWxpYztcclxuXHR9XHJcblx0Lm91dHB1dC1wbGFpbnRleHQgLmNvZGUtc3RyaWtlLXRocm91Z2gsXHJcblx0Lm91dHB1dC1zdHJlYW0gLmNvZGUtc3RyaWtlLXRocm91Z2gsXHJcblx0LnRyYWNlYmFjayAuY29kZS1zdHJpa2UtdGhyb3VnaCB7XHJcblx0XHR0ZXh0LWRlY29yYXRpb246IGxpbmUtdGhyb3VnaDtcclxuXHR9XHJcblx0Lm91dHB1dC1wbGFpbnRleHQgLmNvZGUtdW5kZXJsaW5lLFxyXG5cdC5vdXRwdXQtc3RyZWFtIC5jb2RlLXVuZGVybGluZSxcclxuXHQudHJhY2ViYWNrIC5jb2RlLXVuZGVybGluZSB7XHJcblx0XHR0ZXh0LWRlY29yYXRpb246IHVuZGVybGluZTtcclxuXHR9XHJcblx0I2NvbnRhaW5lciB1bC5lcnJvci1vdXRwdXQtYWN0aW9ucyB7XHJcblx0XHRtYXJnaW46IDBweDtcclxuXHRcdHBhZGRpbmc6IDZweCAwcHggMHB4IDZweDtcclxuXHRcdHBhZGRpbmctaW5saW5lLXN0YXJ0OiAwcHg7XHJcblx0fVxyXG5cdCNjb250YWluZXIgLmVycm9yLW91dHB1dC1hY3Rpb25zIGxpIHtcclxuXHRcdHBhZGRpbmc6IDBweCA0cHggMHB4IDRweDtcclxuXHRcdGJvcmRlci1yYWRpdXM6IDVweDtcclxuXHRcdGhlaWdodDogMjBweDtcclxuXHRcdGRpc3BsYXk6IGlubGluZS1mbGV4O1xyXG5cdFx0Y3Vyc29yOiBwb2ludGVyO1xyXG5cdFx0Ym9yZGVyOiBzb2xpZCAxcHggdmFyKC0tdnNjb2RlLW5vdGVib29rLWNlbGxUb29sYmFyU2VwYXJhdG9yKTtcclxuXHR9XHJcblx0I2NvbnRhaW5lciAuZXJyb3Itb3V0cHV0LWFjdGlvbnMgbGkuaG92ZXIge1xyXG5cdFx0YmFja2dyb3VuZC1jb2xvcjogdmFyKC0tdnNjb2RlLXRvb2xiYXItaG92ZXJCYWNrZ3JvdW5kKTtcclxuXHR9XHJcblx0I2NvbnRhaW5lciAuZXJyb3Itb3V0cHV0LWFjdGlvbnMgbGk6Zm9jdXMtd2l0aGluIHtcclxuXHRcdGJvcmRlci1jb2xvcjogdmFyKC0tdGhlbWUtaW5wdXQtZm9jdXMtYm9yZGVyLWNvbG9yKTtcclxuXHR9XHJcblx0I2NvbnRhaW5lciAuZXJyb3Itb3V0cHV0LWFjdGlvbnMgYTpmb2N1cyB7XHJcblx0XHRvdXRsaW5lOiAwO1xyXG5cdH1cclxuXHQjY29udGFpbmVyIC5lcnJvci1vdXRwdXQtYWN0aW9ucyBsaSBhIHtcclxuXHRcdGNvbG9yOiB2YXIoLS12c2NvZGUtZm9yZWdyb3VuZCk7XHJcblx0XHR0ZXh0LWRlY29yYXRpb246IG5vbmU7XHJcblx0fVxyXG5cdCNjb250YWluZXIgLmVycm9yLW91dHB1dC1oZWFkZXIgYSB7XHJcblx0XHRwYWRkaW5nLXJpZ2h0OiAxMnB4O1xyXG5cdH1cclxuXHRgO1xyXG5cdGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQoc3R5bGUpO1xyXG5cclxuXHRyZXR1cm4ge1xyXG5cdFx0cmVuZGVyT3V0cHV0SXRlbTogYXN5bmMgKG91dHB1dEluZm8sIGVsZW1lbnQsIHNpZ25hbD86IEFib3J0U2lnbmFsKSA9PiB7XHJcblx0XHRcdGVsZW1lbnQuY2xhc3NMaXN0LmFkZCgncmVtb3ZlLXBhZGRpbmcnKTtcclxuXHRcdFx0c3dpdGNoIChvdXRwdXRJbmZvLm1pbWUpIHtcclxuXHRcdFx0XHRjYXNlICd0ZXh0L2h0bWwnOlxyXG5cdFx0XHRcdGNhc2UgJ2ltYWdlL3N2Zyt4bWwnOiB7XHJcblx0XHRcdFx0XHRpZiAoIWN0eC53b3Jrc3BhY2UuaXNUcnVzdGVkKSB7XHJcblx0XHRcdFx0XHRcdHJldHVybjtcclxuXHRcdFx0XHRcdH1cclxuXHJcblx0XHRcdFx0XHRhd2FpdCByZW5kZXJIVE1MKG91dHB1dEluZm8sIGVsZW1lbnQsIHNpZ25hbCEsIGh0bWxIb29rcyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAnYXBwbGljYXRpb24vamF2YXNjcmlwdCc6IHtcclxuXHRcdFx0XHRcdGlmICghY3R4LndvcmtzcGFjZS5pc1RydXN0ZWQpIHtcclxuXHRcdFx0XHRcdFx0cmV0dXJuO1xyXG5cdFx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHRcdHJlbmRlckphdmFzY3JpcHQob3V0cHV0SW5mbywgZWxlbWVudCwgc2lnbmFsISwganNIb29rcyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAnaW1hZ2UvZ2lmJzpcclxuXHRcdFx0XHRjYXNlICdpbWFnZS9wbmcnOlxyXG5cdFx0XHRcdGNhc2UgJ2ltYWdlL2pwZWcnOlxyXG5cdFx0XHRcdGNhc2UgJ2ltYWdlL2dpdCc6XHJcblx0XHRcdFx0XHR7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLmdldChvdXRwdXRJbmZvLmlkKT8uZGlzcG9zZSgpO1xyXG5cdFx0XHRcdFx0XHRjb25zdCBkaXNwb3NhYmxlID0gcmVuZGVySW1hZ2Uob3V0cHV0SW5mbywgZWxlbWVudCk7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLnNldChvdXRwdXRJbmZvLmlkLCBkaXNwb3NhYmxlKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdGNhc2UgJ2FwcGxpY2F0aW9uL3ZuZC5jb2RlLm5vdGVib29rLmVycm9yJzpcclxuXHRcdFx0XHRcdHtcclxuXHRcdFx0XHRcdFx0ZGlzcG9zYWJsZXMuZ2V0KG91dHB1dEluZm8uaWQpPy5kaXNwb3NlKCk7XHJcblx0XHRcdFx0XHRcdGNvbnN0IGRpc3Bvc2FibGUgPSByZW5kZXJFcnJvcihvdXRwdXRJbmZvLCBlbGVtZW50LCBsYXRlc3RDb250ZXh0LCBjdHgud29ya3NwYWNlLmlzVHJ1c3RlZCk7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLnNldChvdXRwdXRJbmZvLmlkLCBkaXNwb3NhYmxlKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdGNhc2UgJ2FwcGxpY2F0aW9uL3ZuZC5jb2RlLm5vdGVib29rLnN0ZG91dCc6XHJcblx0XHRcdFx0Y2FzZSAnYXBwbGljYXRpb24veC5ub3RlYm9vay5zdGRvdXQnOlxyXG5cdFx0XHRcdGNhc2UgJ2FwcGxpY2F0aW9uL3gubm90ZWJvb2suc3RyZWFtJzpcclxuXHRcdFx0XHRcdHtcclxuXHRcdFx0XHRcdFx0ZGlzcG9zYWJsZXMuZ2V0KG91dHB1dEluZm8uaWQpPy5kaXNwb3NlKCk7XHJcblx0XHRcdFx0XHRcdGNvbnN0IGRpc3Bvc2FibGUgPSByZW5kZXJTdHJlYW0ob3V0cHV0SW5mbywgZWxlbWVudCwgZmFsc2UsIGxhdGVzdENvbnRleHQpO1xyXG5cdFx0XHRcdFx0XHRkaXNwb3NhYmxlcy5zZXQob3V0cHV0SW5mby5pZCwgZGlzcG9zYWJsZSk7XHJcblx0XHRcdFx0XHR9XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHRjYXNlICdhcHBsaWNhdGlvbi92bmQuY29kZS5ub3RlYm9vay5zdGRlcnInOlxyXG5cdFx0XHRcdGNhc2UgJ2FwcGxpY2F0aW9uL3gubm90ZWJvb2suc3RkZXJyJzpcclxuXHRcdFx0XHRcdHtcclxuXHRcdFx0XHRcdFx0ZGlzcG9zYWJsZXMuZ2V0KG91dHB1dEluZm8uaWQpPy5kaXNwb3NlKCk7XHJcblx0XHRcdFx0XHRcdGNvbnN0IGRpc3Bvc2FibGUgPSByZW5kZXJTdHJlYW0ob3V0cHV0SW5mbywgZWxlbWVudCwgdHJ1ZSwgbGF0ZXN0Q29udGV4dCk7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLnNldChvdXRwdXRJbmZvLmlkLCBkaXNwb3NhYmxlKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdGNhc2UgJ3RleHQvcGxhaW4nOlxyXG5cdFx0XHRcdFx0e1xyXG5cdFx0XHRcdFx0XHRkaXNwb3NhYmxlcy5nZXQob3V0cHV0SW5mby5pZCk/LmRpc3Bvc2UoKTtcclxuXHRcdFx0XHRcdFx0Y29uc3QgZGlzcG9zYWJsZSA9IHJlbmRlclRleHQob3V0cHV0SW5mbywgZWxlbWVudCwgbGF0ZXN0Q29udGV4dCk7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLnNldChvdXRwdXRJbmZvLmlkLCBkaXNwb3NhYmxlKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdGRlZmF1bHQ6XHJcblx0XHRcdFx0XHRpZiAob3V0cHV0SW5mby5taW1lLmluZGV4T2YoJ3RleHQvJykgPiAtMSkge1xyXG5cdFx0XHRcdFx0XHRkaXNwb3NhYmxlcy5nZXQob3V0cHV0SW5mby5pZCk/LmRpc3Bvc2UoKTtcclxuXHRcdFx0XHRcdFx0Y29uc3QgZGlzcG9zYWJsZSA9IHJlbmRlclRleHQob3V0cHV0SW5mbywgZWxlbWVudCwgbGF0ZXN0Q29udGV4dCk7XHJcblx0XHRcdFx0XHRcdGRpc3Bvc2FibGVzLnNldChvdXRwdXRJbmZvLmlkLCBkaXNwb3NhYmxlKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHR9XHJcblx0XHRcdGlmIChlbGVtZW50LnF1ZXJ5U2VsZWN0b3IoJ2RpdicpKSB7XHJcblx0XHRcdFx0ZWxlbWVudC5xdWVyeVNlbGVjdG9yKCdkaXYnKSEudGFiSW5kZXggPSAwO1xyXG5cdFx0XHR9XHJcblxyXG5cdFx0fSxcclxuXHRcdGRpc3Bvc2VPdXRwdXRJdGVtOiAoaWQ6IHN0cmluZyB8IHVuZGVmaW5lZCkgPT4ge1xyXG5cdFx0XHRpZiAoaWQpIHtcclxuXHRcdFx0XHRkaXNwb3NhYmxlcy5nZXQoaWQpPy5kaXNwb3NlKCk7XHJcblx0XHRcdH0gZWxzZSB7XHJcblx0XHRcdFx0ZGlzcG9zYWJsZXMuZm9yRWFjaChkID0+IGQuZGlzcG9zZSgpKTtcclxuXHRcdFx0fVxyXG5cdFx0fSxcclxuXHRcdGV4cGVyaW1lbnRhbF9yZWdpc3Rlckh0bWxSZW5kZXJpbmdIb29rOiAoaG9vazogSHRtbFJlbmRlcmluZ0hvb2spOiBJRGlzcG9zYWJsZSA9PiB7XHJcblx0XHRcdGh0bWxIb29rcy5hZGQoaG9vayk7XHJcblx0XHRcdHJldHVybiB7XHJcblx0XHRcdFx0ZGlzcG9zZTogKCkgPT4ge1xyXG5cdFx0XHRcdFx0aHRtbEhvb2tzLmRlbGV0ZShob29rKTtcclxuXHRcdFx0XHR9XHJcblx0XHRcdH07XHJcblx0XHR9LFxyXG5cdFx0ZXhwZXJpbWVudGFsX3JlZ2lzdGVySmF2YVNjcmlwdFJlbmRlcmluZ0hvb2s6IChob29rOiBKYXZhU2NyaXB0UmVuZGVyaW5nSG9vayk6IElEaXNwb3NhYmxlID0+IHtcclxuXHRcdFx0anNIb29rcy5hZGQoaG9vayk7XHJcblx0XHRcdHJldHVybiB7XHJcblx0XHRcdFx0ZGlzcG9zZTogKCkgPT4ge1xyXG5cdFx0XHRcdFx0anNIb29rcy5kZWxldGUoaG9vayk7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHR9O1xyXG5cdFx0fVxyXG5cdH07XHJcbn07XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFNQSx3QkFBbUU7QUFFbkUsd0JBQXlCO0FBQ3pCLDhCQUFpQztBQUVqQyxTQUFTLGVBQWUsV0FBd0I7QUFDL0MsU0FBTyxVQUFVLFlBQVk7QUFDNUIsY0FBVSxXQUFXLE9BQU87QUFBQSxFQUM3QjtBQUNEO0FBRUEsU0FBUyxZQUFZLFlBQXdCLFNBQW1DO0FBQy9FLFFBQU0sT0FBTyxJQUFJLEtBQUssQ0FBQyxXQUFXLEtBQUssQ0FBNEIsR0FBRyxFQUFFLE1BQU0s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QUMsT0FBMkI7QUFDOUMsVUFBSSxJQUFJO0FBQ1Asb0JBQVksSUFBSSxFQUFFLEdBQUcsUUFBUTtBQUFBLE1BQzlCLE9BQU87QUFDTixvQkFBWSxRQUFRLE9BQUssRUFBRSxRQUFRLENBQUM7QUFBQSxNQUNyQztBQUFBLElBQ0Q7QUFBQSxJQUNBLHdDQUF3QyxDQUFDLFNBQXlDO0FBQ2pGLGdCQUFVLElBQUksSUFBSTtBQUNsQixhQUFPO0FBQUEsUUFDTixTQUFTLE1BQU07QUFDZCxvQkFBVSxPQUFPLElBQUk7QUFBQSxRQUN0QjtBQUFBLE1BQ0Q7QUFBQSxJQUNEO0FBQUEsSUFDQSw4Q0FBOEMsQ0FBQyxTQUErQztBQUM3RixjQUFRLElBQUksSUFBSTtBQUNoQixhQUFPO0FBQUEsUUFDTixTQUFTLE1BQU07QUFDZCxrQkFBUSxPQUFPLElBQUk7QUFBQSxRQUNwQjtBQUFBLE1BQ0Q7QUFBQSxJQUNEO0FBQUEsRUFDRDtBQUNEOyIsCiAgIm5hbWVzIjogWyJkaXNwbGF5IiwgIm91dHB1dEVsZW1lbnQiXQp9Cg==
