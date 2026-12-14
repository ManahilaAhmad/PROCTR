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
var linkify_exports = {};
__export(linkify_exports, {
  LinkDetector: () => LinkDetector,
  linkify: () => linkify
});
module.exports = __toCommonJS(linkify_exports);
var import_htmlHelper = require("./htmlHelper");
const CONTROL_CODES = "\\u0000-\\u0020\\u007f-\\u009f";
const WEB_LINK_REGEX = new RegExp("(?:[a-zA-Z][a-zA-Z0-9+.-]{2,}:\\/\\/|data:|www\\.)[^\\s" + CONTROL_CODES + '"]{2,}[^\\s' + CONTROL_CODES + `"')}\\],:;.!?]`, "ug");
const WIN_ABSOLUTE_PATH = /(?<=^|\s)(?:[a-zA-Z]:(?:(?:\\|\/)[\w\.-]*)+)/;
const WIN_RELATIVE_PATH = /(?<=^|\s)(?:(?:\~|\.)(?:(?:\\|\/)[\w\.-]*)+)/;
const WIN_PATH = new RegExp(`(${WIN_ABSOLUTE_PATH.source}|${WIN_RELATIVE_PATH.source})`);
const POSIX_PATH = /(?<=^|\s)((?:\~|\.)?(?:\/[\w\.-]*)+)/;
const LINE_COLUMN = /(?:\:([\d]+))?(?:\:([\d]+))?/;
const isWindows = typeof navigator !== "undefined" ? navigator.userAgent && navigator.userAgent.indexOf("Windows") >= 0 : false;
const PATH_LINK_REGEX = new RegExp(`${isWindows ? WIN_PATH.source : POSIX_PATH.source}${LINE_COLUMN.source}`, "g");
const HTML_LINK_REGEX = /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*?>.*?<\/a>/gi;
const MAX_LENGTH = 2e3;
class LinkDetector {
  // used by unit tests
  static injectedHtmlCreator;
  shouldGenerateHtml(trustHtml) {
    return trustHtml && (!!LinkDetector.injectedHtmlCreator || !!import_htmlHelper.ttPolicy);
  }
  createHtml(value) {
    if (LinkDetector.injectedHtmlCreator) {
      return LinkDetector.injectedHtmlCreator(value);
    } else {
      return import_htmlHelper.ttPolicy?.createHTML(value).toString();
    }
  }
  /**
   * Matches and handles web urls, absolute and relative file links in the string provided.
   * Returns <span/> element that wraps the processed string, where matched links are replaced by <a/>.
   * 'onclick' event is attached to all anchored links that opens them in the editor.
   * When splitLines is true, each line of the text, even if it contains no links, is wrapped in a <span>
   * and added as a child of the returned <span>.
   */
  linkify(text, options, splitLines) {
    if (splitLines) {
      const lines = text.split("\n");
      for (let i = 0; i < lines.length - 1; i++) {
        lines[i] = lines[i] + "\n";
      }
      if (!lines[lines.length - 1]) {
        lines.pop();
      }
      const elements = lines.map((line) => this.linkify(line, options, false));
      if (elements.length === 1) {
        return elements[0];
      }
      const container2 = document.createElement("span");
      elements.forEach((e) => container2.appendChild(e));
      return container2;
    }
    const container = document.createElement("span");
    for (const part of this.detectLinks(text, !!options.trustHtml, options.linkifyFilePaths)) {
      try {
        let span = null;
        switch (part.kind) {
          case "text":
            container.appendChild(document.createTextNode(part.value));
            break;
          case "web":
          case "path":
            container.appendChild(this.createWebLink(part.value));
            break;
          case "html":
            span = document.createElement("span");
            span.innerHTML = this.createHtml(part.value);
            container.appendChild(span);
            break;
        }
      } catch (e) {
        container.appendChild(document.createTextNode(part.value));
      }
    }
    return container;
  }
  createWebLink(url) {
    const link = this.createLink(url);
    link.href = url;
    return link;
  }
  // private createPathLink(text: string, path: string, lineNumber: number, columnNumber: number, workspaceFolder: string | undefined): Node {
  // 	if (path[0] === '/' && path[1] === '/') {
  // 		// Most likely a url part which did not match, for example ftp://path.
  // 		return document.createTextNode(text);
  // 	}
  // 	const options = { selection: { startLineNumber: lineNumber, startColumn: columnNumber } };
  // 	if (path[0] === '.') {
  // 		if (!workspaceFolder) {
  // 			return document.createTextNode(text);
  // 		}
  // 		const uri = workspaceFolder.toResource(path);
  // 		const link = this.createLink(text);
  // 		this.decorateLink(link, uri, (preserveFocus: boolean) => this.editorService.openEditor({ resource: uri, options: { ...options, preserveFocus } }));
  // 		return link;
  // 	}
  // 	if (path[0] === '~') {
  // 		const userHome = this.pathService.resolvedUserHome;
  // 		if (userHome) {
  // 			path = osPath.join(userHome.fsPath, path.substring(1));
  // 		}
  // 	}
  // 	const link = this.createLink(text);
  // 	link.tabIndex = 0;
  // 	const uri = URI.file(osPath.normalize(path));
  // 	this.fileService.resolve(uri).then(stat => {
  // 		if (stat.isDirectory) {
  // 			return;
  // 		}
  // 		this.decorateLink(link, uri, (preserveFocus: boolean) => this.editorService.openEditor({ resource: uri, options: { ...options, preserveFocus } }));
  // 	}).catch(() => {
  // 		// If the uri can not be resolved we should not spam the console with error, remain quite #86587
  // 	});
  // 	return link;
  // }
  createLink(text) {
    const link = document.createElement("a");
    link.textContent = text;
    return link;
  }
  detectLinks(text, trustHtml, detectFilepaths) {
    if (text.length > MAX_LENGTH) {
      return [{ kind: "text", value: text, captures: [] }];
    }
    const regexes = [];
    const kinds = [];
    const result = [];
    if (this.shouldGenerateHtml(trustHtml)) {
      regexes.push(HTML_LINK_REGEX);
      kinds.push("html");
    }
    regexes.push(WEB_LINK_REGEX);
    kinds.push("web");
    if (detectFilepaths) {
      regexes.push(PATH_LINK_REGEX);
      kinds.push("path");
    }
    const splitOne = (text2, regexIndex) => {
      if (regexIndex >= regexes.length) {
        result.push({ value: text2, kind: "text", captures: [] });
        return;
      }
      const regex = regexes[regexIndex];
      let currentIndex = 0;
      let match;
      regex.lastIndex = 0;
      while ((match = regex.exec(text2)) !== null) {
        const stringBeforeMatch = text2.substring(currentIndex, match.index);
        if (stringBeforeMatch) {
          splitOne(stringBeforeMatch, regexIndex + 1);
        }
        const value = match[0];
        result.push({
          value,
          kind: kinds[regexIndex],
          captures: match.slice(1)
        });
        currentIndex = match.index + value.length;
      }
      const stringAfterMatches = text2.substring(currentIndex);
      if (stringAfterMatches) {
        splitOne(stringAfterMatches, regexIndex + 1);
      }
    };
    splitOne(text, 0);
    return result;
  }
}
const linkDetector = new LinkDetector();
function linkify(text, linkOptions, splitLines) {
  return linkDetector.linkify(text, linkOptions, splitLines);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  LinkDetector,
  linkify
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcbGlua2lmeS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5pbXBvcnQgeyB0dFBvbGljeSB9IGZyb20gJy4vaHRtbEhlbHBlcic7XHJcblxyXG5jb25zdCBDT05UUk9MX0NPREVTID0gJ1xcXFx1MDAwMC1cXFxcdTAwMjBcXFxcdTAwN2YtXFxcXHUwMDlmJztcclxuY29uc3QgV0VCX0xJTktfUkVHRVggPSBuZXcgUmVnRXhwKCcoPzpbYS16QS1aXVthLXpBLVowLTkrLi1dezIsfTpcXFxcL1xcXFwvfGRhdGE6fHd3d1xcXFwuKVteXFxcXHMnICsgQ09OVFJPTF9DT0RFUyArICdcIl17Mix9W15cXFxccycgKyBDT05UUk9MX0NPREVTICsgJ1wiXFwnKX1cXFxcXSw6Oy4hP10nLCAndWcnKTtcclxuXHJcbmNvbnN0IFdJTl9BQlNPTFVURV9QQVRIID0gLyg/PD1efFxccykoPzpbYS16QS1aXTooPzooPzpcXFxcfFxcLylbXFx3XFwuLV0qKSspLztcclxuY29uc3QgV0lOX1JFTEFUSVZFX1BBVEggPSAvKD88PV58XFxzKSg/Oig/OlxcfnxcXC4pKD86KD86XFxcXHxcXC8pW1xcd1xcLi1dKikrKS87XHJcbmNvbnN0IFdJTl9QQVRIID0gbmV3IFJlZ0V4cChgKCR7V0lOX0FCU09MVVRFX1BBVEguc291cmNlfXwke1dJTl9SRUxBVElWRV9QQVRILnNvdXJjZX0pYCk7XHJcbmNvbnN0IFBPU0lYX1BBVEggPSAvKD88PV58XFxzKSgoPzpcXH58XFwuKT8oPzpcXC9bXFx3XFwuLV0qKSspLztcclxuY29uc3QgTElORV9DT0xVTU4gPSAvKD86XFw6KFtcXGRdKykpPyg/OlxcOihbXFxkXSspKT8vO1xyXG5jb25zdCBpc1dpbmRvd3MgPSAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcpID8gbmF2aWdhdG9yLnVzZXJBZ2VudCAmJiBuYXZpZ2F0b3IudXNlckFnZW50LmluZGV4T2YoJ1dpbmRvd3MnKSA+PSAwIDogZmFsc2U7XHJcbmNvbnN0IFBBVEhfTElOS19SRUdFWCA9IG5ldyBSZWdFeHAoYCR7aXNXaW5kb3dzID8gV0lOX1BBVEguc291cmNlIDogUE9TSVhfUEFUSC5zb3VyY2V9JHtMSU5FX0NPTFVNTi5zb3VyY2V9YCwgJ2cnKTtcclxuY29uc3QgSFRNTF9MSU5LX1JFR0VYID0gLzxhXFxzKyg/OltePl0qP1xccyspP2hyZWY9KFtcIiddKSguKj8pXFwxW14+XSo/Pi4qPzxcXC9hPi9naTtcclxuXHJcbmNvbnN0IE1BWF9MRU5HVEggPSAyMDAwO1xyXG5cclxudHlwZSBMaW5rS2luZCA9ICd3ZWInIHwgJ3BhdGgnIHwgJ2h0bWwnIHwgJ3RleHQnO1xyXG50eXBlIExpbmtQYXJ0ID0ge1xyXG5cdGtpbmQ6IExpbmtLaW5kO1xyXG5cdHZhbHVlOiBzdHJpbmc7XHJcblx0Y2FwdHVyZXM6IHN0cmluZ1tdO1xyXG59O1xyXG5cclxuZXhwb3J0IHR5cGUgTGlua09wdGlvbnMgPSB7XHJcblx0dHJ1c3RIdG1sPzogYm9vbGVhbjtcclxuXHRsaW5raWZ5RmlsZVBhdGhzOiBib29sZWFuO1xyXG59O1xyXG5cclxuZXhwb3J0IGNsYXNzIExpbmtEZXRlY3RvciB7XHJcblxyXG5cdC8vIHVzZWQgYnkgdW5pdCB0ZXN0c1xyXG5cdHN0YXRpYyBpbmplY3RlZEh0bWxDcmVhdG9yOiAodmFsdWU6IHN0cmluZykgPT4gc3RyaW5nO1xyXG5cclxuXHRwcml2YXRlIHNob3VsZEdlbmVyYXRlSHRtbCh0cnVzdEh0bWw6IGJvb2xlYW4pIHtcclxuXHRcdHJldHVybiB0cnVzdEh0bWwgJiYgKCEhTGlua0RldGVjdG9yLmluamVjdGVkSHRtbENyZWF0b3IgfHwgISF0dFBvbGljeSk7XHJcblx0fVxyXG5cclxuXHRwcml2YXRlIGNyZWF0ZUh0bWwodmFsdWU6IHN0cmluZykge1xyXG5cdFx0aWYgKExpbmtEZXRlY3Rvci5pbmplY3RlZEh0bWxDcmVhdG9yKSB7XHJcblx0XHRcdHJldHVybiBMaW5rRGV0ZWN0b3IuaW5qZWN0ZWRIdG1sQ3JlYXRvcih2YWx1ZSk7XHJcblx0XHR9XHJcblx0XHRlbHNlIHtcclxuXHRcdFx0cmV0dXJuIHR0UG9saWN5Py5jcmVhdGVIVE1MKHZhbHVlKS50b1N0cmluZygpO1xyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0LyoqXHJcblx0ICogTWF0Y2hlcyBhbmQgaGFuZGxlcyB3ZWIgdXJscywgYWJzb2x1dGUgYW5kIHJlbGF0aXZlIGZpbGUgbGlua3MgaW4gdGhlIHN0cmluZyBwcm92aWRlZC5cclxuXHQgKiBSZXR1cm5zIDxzcGFuLz4gZWxlbWVudCB0aGF0IHdyYXBzIHRoZSBwcm9jZXNzZWQgc3RyaW5nLCB3aGVyZSBtYXRjaGVkIGxpbmtzIGFyZSByZXBsYWNlZCBieSA8YS8+LlxyXG5cdCAqICdvbmNsaWNrJyBldmVudCBpcyBhdHRhY2hlZCB0byBhbGwgYW5jaG9yZWQgbGlua3MgdGhhdCBvcGVucyB0aGVtIGluIHRoZSBlZGl0b3IuXHJcblx0ICogV2hlbiBzcGxpdExpbmVzIGlzIHRydWUsIGVhY2ggbGluZSBvZiB0aGUgdGV4dCwgZXZlbiBpZiBpdCBjb250YWlucyBubyBsaW5rcywgaXMgd3JhcHBlZCBpbiBhIDxzcGFuPlxyXG5cdCAqIGFuZCBhZGRlZCBhcyBhIGNoaWxkIG9mIHRoZSByZXR1cm5lZCA8c3Bhbj4uXHJcblx0ICovXHJcblx0bGlua2lmeSh0ZXh0OiBzdHJpbmcsIG9wdGlvbnM6IExpbmtPcHRpb25zLCBzcGxpdExpbmVzPzogYm9vbGVhbik6IEhUTUxFbGVtZW50IHtcclxuXHRcdGlmIChzcGxpdExpbmVzKSB7XHJcblx0XHRcdGNvbnN0IGxpbmVzID0gdGV4dC5zcGxpdCgnXFxuJyk7XHJcblx0XHRcdGZvciAobGV0IGkgPSAwOyBpIDwgbGluZXMubGVuZ3RoIC0gMTsgaSsrKSB7XHJcblx0XHRcdFx0bGluZXNbaV0gPSBsaW5lc1tpXSArICdcXG4nO1xyXG5cdFx0XHR9XHJcblx0XHRcdGlmICghbGluZXNbbGluZXMubGVuZ3RoIC0gMV0pIHtcclxuXHRcdFx0XHQvLyBSZW1vdmUgdGhlIGxhc3QgZWxlbWVudCAoJycpIHRoYXQgc3BsaXQgYWRkZWQuXHJcblx0XHRcdFx0bGluZXMucG9wKCk7XHJcblx0XHRcdH1cclxuXHRcdFx0Y29uc3QgZWxlbWVudHMgPSBsaW5lcy5tYXAobGluZSA9PiB0aGlzLmxpbmtpZnkobGluZSwgb3B0aW9ucywgZmFsc2UpKTtcclxuXHRcdFx0aWYgKGVsZW1lbnRzLmxlbmd0aCA9PT0gMSkge1xyXG5cdFx0XHRcdC8vIERvIG5vdCB3cmFwIHNpbmdsZSBsaW5lIHdpdGggZXh0cmEgc3Bhbi5cclxuXHRcdFx0XHRyZXR1cm4gZWxlbWVudHNbMF07XHJcblx0XHRcdH1cclxuXHRcdFx0Y29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xyXG5cdFx0XHRlbGVtZW50cy5mb3JFYWNoKGUgPT4gY29udGFpbmVyLmFwcGVuZENoaWxkKGUpKTtcclxuXHRcdFx0cmV0dXJuIGNvbnRhaW5lcjtcclxuXHRcdH1cclxuXHJcblx0XHRjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XHJcblx0XHRmb3IgKGNvbnN0IHBhcnQgb2YgdGhpcy5kZXRlY3RMaW5rcyh0ZXh0LCAhIW9wdGlvbnMudHJ1c3RIdG1sLCBvcHRpb25zLmxpbmtpZnlGaWxlUGF0aHMpKSB7XHJcblx0XHRcdHRyeSB7XHJcblx0XHRcdFx0bGV0IHNwYW46IEhUTUxTcGFuRWxlbWVudCB8IG51bGwgPSBudWxsO1xyXG5cdFx0XHRcdHN3aXRjaCAocGFydC5raW5kKSB7XHJcblx0XHRcdFx0XHRjYXNlICd0ZXh0JzpcclxuXHRcdFx0XHRcdFx0Y29udGFpbmVyLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHBhcnQudmFsdWUpKTtcclxuXHRcdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0XHRjYXNlICd3ZWInOlxyXG5cdFx0XHRcdFx0Y2FzZSAncGF0aCc6XHJcblx0XHRcdFx0XHRcdGNvbnRhaW5lci5hcHBlbmRDaGlsZCh0aGlzLmNyZWF0ZVdlYkxpbmsocGFydC52YWx1ZSkpO1xyXG5cdFx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHRcdGNhc2UgJ2h0bWwnOlxyXG5cdFx0XHRcdFx0XHRzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xyXG5cdFx0XHRcdFx0XHRzcGFuLmlubmVySFRNTCA9IHRoaXMuY3JlYXRlSHRtbChwYXJ0LnZhbHVlKSE7XHJcblx0XHRcdFx0XHRcdGNvbnRhaW5lci5hcHBlbmRDaGlsZChzcGFuKTtcclxuXHRcdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHR9IGNhdGNoIChlKSB7XHJcblx0XHRcdFx0Y29udGFpbmVyLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHBhcnQudmFsdWUpKTtcclxuXHRcdFx0fVxyXG5cdFx0fVxyXG5cdFx0cmV0dXJuIGNvbnRhaW5lcjtcclxuXHR9XHJcblxyXG5cdHByaXZhdGUgY3JlYXRlV2ViTGluayh1cmw6IHN0cmluZyk6IE5vZGUge1xyXG5cdFx0Y29uc3QgbGluayA9IHRoaXMuY3JlYXRlTGluayh1cmwpO1xyXG5cdFx0bGluay5ocmVmID0gdXJsO1xyXG5cdFx0cmV0dXJuIGxpbms7XHJcblx0fVxyXG5cclxuXHQvLyBwcml2YXRlIGNyZWF0ZVBhdGhMaW5rKHRleHQ6IHN0cmluZywgcGF0aDogc3RyaW5nLCBsaW5lTnVtYmVyOiBudW1iZXIsIGNvbHVtbk51bWJlcjogbnVtYmVyLCB3b3Jrc3BhY2VGb2xkZXI6IHN0cmluZyB8IHVuZGVmaW5lZCk6IE5vZGUge1xyXG5cdC8vIFx0aWYgKHBhdGhbMF0gPT09ICcvJyAmJiBwYXRoWzFdID09PSAnLycpIHtcclxuXHQvLyBcdFx0Ly8gTW9zdCBsaWtlbHkgYSB1cmwgcGFydCB3aGljaCBkaWQgbm90IG1hdGNoLCBmb3IgZXhhbXBsZSBmdHA6Ly9wYXRoLlxyXG5cdC8vIFx0XHRyZXR1cm4gZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUodGV4dCk7XHJcblx0Ly8gXHR9XHJcblxyXG5cdC8vIFx0Y29uc3Qgb3B0aW9ucyA9IHsgc2VsZWN0aW9uOiB7IHN0YXJ0TGluZU51bWJlcjogbGluZU51bWJlciwgc3RhcnRDb2x1bW46IGNvbHVtbk51bWJlciB9IH07XHJcblx0Ly8gXHRpZiAocGF0aFswXSA9PT0gJy4nKSB7XHJcblx0Ly8gXHRcdGlmICghd29ya3NwYWNlRm9sZGVyKSB7XHJcblx0Ly8gXHRcdFx0cmV0dXJuIGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHRleHQpO1xyXG5cdC8vIFx0XHR9XHJcblx0Ly8gXHRcdGNvbnN0IHVyaSA9IHdvcmtzcGFjZUZvbGRlci50b1Jlc291cmNlKHBhdGgpO1xyXG5cdC8vIFx0XHRjb25zdCBsaW5rID0gdGhpcy5jcmVhdGVMaW5rKHRleHQpO1xyXG5cdC8vIFx0XHR0aGlzLmRlY29yYXRlTGluayhsaW5rLCB1cmksIChwcmVzZXJ2ZUZvY3VzOiBib29sZWFuKSA9PiB0aGlzLmVkaXRvclNlcnZpY2Uub3BlbkVkaXRvcih7IHJlc291cmNlOiB1cmksIG9wdGlvbnM6IHsgLi4ub3B0aW9ucywgcHJlc2VydmVGb2N1cyB9IH0pKTtcclxuXHQvLyBcdFx0cmV0dXJuIGxpbms7XHJcblx0Ly8gXHR9XHJcblxyXG5cdC8vIFx0aWYgKHBhdGhbMF0gPT09ICd+Jykge1xyXG5cdC8vIFx0XHRjb25zdCB1c2VySG9tZSA9IHRoaXMucGF0aFNlcnZpY2UucmVzb2x2ZWRVc2VySG9tZTtcclxuXHQvLyBcdFx0aWYgKHVzZXJIb21lKSB7XHJcblx0Ly8gXHRcdFx0cGF0aCA9IG9zUGF0aC5qb2luKHVzZXJIb21lLmZzUGF0aCwgcGF0aC5zdWJzdHJpbmcoMSkpO1xyXG5cdC8vIFx0XHR9XHJcblx0Ly8gXHR9XHJcblxyXG5cdC8vIFx0Y29uc3QgbGluayA9IHRoaXMuY3JlYXRlTGluayh0ZXh0KTtcclxuXHQvLyBcdGxpbmsudGFiSW5kZXggPSAwO1xyXG5cdC8vIFx0Y29uc3QgdXJpID0gVVJJLmZpbGUob3NQYXRoLm5vcm1hbGl6ZShwYXRoKSk7XHJcblx0Ly8gXHR0aGlzLmZpbGVTZXJ2aWNlLnJlc29sdmUodXJpKS50aGVuKHN0YXQgPT4ge1xyXG5cdC8vIFx0XHRpZiAoc3RhdC5pc0RpcmVjdG9yeSkge1xyXG5cdC8vIFx0XHRcdHJldHVybjtcclxuXHQvLyBcdFx0fVxyXG5cdC8vIFx0XHR0aGlzLmRlY29yYXRlTGluayhsaW5rLCB1cmksIChwcmVzZXJ2ZUZvY3VzOiBib29sZWFuKSA9PiB0aGlzLmVkaXRvclNlcnZpY2Uub3BlbkVkaXRvcih7IHJlc291cmNlOiB1cmksIG9wdGlvbnM6IHsgLi4ub3B0aW9ucywgcHJlc2VydmVGb2N1cyB9IH0pKTtcclxuXHQvLyBcdH0pLmNhdGNoKCgpID0+IHtcclxuXHQvLyBcdFx0Ly8gSWYgdGhlIHVyaSBjYW4gbm90IGJlIHJlc29sdmVkIHdlIHNob3VsZCBub3Qgc3BhbSB0aGUgY29uc29sZSB3aXRoIGVycm9yLCByZW1haW4gcXVpdGUgIzg2NTg3XHJcblx0Ly8gXHR9KTtcclxuXHQvLyBcdHJldHVybiBsaW5rO1xyXG5cdC8vIH1cclxuXHJcblx0cHJpdmF0ZSBjcmVhdGVMaW5rKHRleHQ6IHN0cmluZyk6IEhUTUxBbmNob3JFbGVtZW50IHtcclxuXHRcdGNvbnN0IGxpbmsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhJyk7XHJcblx0XHRsaW5rLnRleHRDb250ZW50ID0gdGV4dDtcclxuXHRcdHJldHVybiBsaW5rO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBkZXRlY3RMaW5rcyh0ZXh0OiBzdHJpbmcsIHRydXN0SHRtbDogYm9vbGVhbiwgZGV0ZWN0RmlsZXBhdGhzOiBib29sZWFuKTogTGlua1BhcnRbXSB7XHJcblx0XHRpZiAodGV4dC5sZW5ndGggPiBNQVhfTEVOR1RIKSB7XHJcblx0XHRcdHJldHVybiBbeyBraW5kOiAndGV4dCcsIHZhbHVlOiB0ZXh0LCBjYXB0dXJlczogW10gfV07XHJcblx0XHR9XHJcblxyXG5cdFx0Y29uc3QgcmVnZXhlczogUmVnRXhwW10gPSBbXTtcclxuXHRcdGNvbnN0IGtpbmRzOiBMaW5rS2luZFtdID0gW107XHJcblx0XHRjb25zdCByZXN1bHQ6IExpbmtQYXJ0W10gPSBbXTtcclxuXHJcblx0XHRpZiAodGhpcy5zaG91bGRHZW5lcmF0ZUh0bWwodHJ1c3RIdG1sKSkge1xyXG5cdFx0XHRyZWdleGVzLnB1c2goSFRNTF9MSU5LX1JFR0VYKTtcclxuXHRcdFx0a2luZHMucHVzaCgnaHRtbCcpO1xyXG5cdFx0fVxyXG5cdFx0cmVnZXhlcy5wdXNoKFdFQl9MSU5LX1JFR0VYKTtcclxuXHRcdGtpbmRzLnB1c2goJ3dlYicpO1xyXG5cdFx0aWYgKGRldGVjdEZpbGVwYXRocykge1xyXG5cdFx0XHRyZWdleGVzLnB1c2goUEFUSF9MSU5LX1JFR0VYKTtcclxuXHRcdFx0a2luZHMucHVzaCgncGF0aCcpO1xyXG5cdFx0fVxyXG5cclxuXHJcblx0XHRjb25zdCBzcGxpdE9uZSA9ICh0ZXh0OiBzdHJpbmcsIHJlZ2V4SW5kZXg6IG51bWJlcikgPT4ge1xyXG5cdFx0XHRpZiAocmVnZXhJbmRleCA+PSByZWdleGVzLmxlbmd0aCkge1xyXG5cdFx0XHRcdHJlc3VsdC5wdXNoKHsgdmFsdWU6IHRleHQsIGtpbmQ6ICd0ZXh0JywgY2FwdHVyZXM6IFtdIH0pO1xyXG5cdFx0XHRcdHJldHVybjtcclxuXHRcdFx0fVxyXG5cdFx0XHRjb25zdCByZWdleCA9IHJlZ2V4ZXNbcmVnZXhJbmRleF07XHJcblx0XHRcdGxldCBjdXJyZW50SW5kZXggPSAwO1xyXG5cdFx0XHRsZXQgbWF0Y2g7XHJcblx0XHRcdHJlZ2V4Lmxhc3RJbmRleCA9IDA7XHJcblx0XHRcdHdoaWxlICgobWF0Y2ggPSByZWdleC5leGVjKHRleHQpKSAhPT0gbnVsbCkge1xyXG5cdFx0XHRcdGNvbnN0IHN0cmluZ0JlZm9yZU1hdGNoID0gdGV4dC5zdWJzdHJpbmcoY3VycmVudEluZGV4LCBtYXRjaC5pbmRleCk7XHJcblx0XHRcdFx0aWYgKHN0cmluZ0JlZm9yZU1hdGNoKSB7XHJcblx0XHRcdFx0XHRzcGxpdE9uZShzdHJpbmdCZWZvcmVNYXRjaCwgcmVnZXhJbmRleCArIDEpO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjb25zdCB2YWx1ZSA9IG1hdGNoWzBdO1xyXG5cdFx0XHRcdHJlc3VsdC5wdXNoKHtcclxuXHRcdFx0XHRcdHZhbHVlOiB2YWx1ZSxcclxuXHRcdFx0XHRcdGtpbmQ6IGtpbmRzW3JlZ2V4SW5kZXhdLFxyXG5cdFx0XHRcdFx0Y2FwdHVyZXM6IG1hdGNoLnNsaWNlKDEpXHJcblx0XHRcdFx0fSk7XHJcblx0XHRcdFx0Y3VycmVudEluZGV4ID0gbWF0Y2guaW5kZXggKyB2YWx1ZS5sZW5ndGg7XHJcblx0XHRcdH1cclxuXHRcdFx0Y29uc3Qgc3RyaW5nQWZ0ZXJNYXRjaGVzID0gdGV4dC5zdWJzdHJpbmcoY3VycmVudEluZGV4KTtcclxuXHRcdFx0aWYgKHN0cmluZ0FmdGVyTWF0Y2hlcykge1xyXG5cdFx0XHRcdHNwbGl0T25lKHN0cmluZ0FmdGVyTWF0Y2hlcywgcmVnZXhJbmRleCArIDEpO1xyXG5cdFx0XHR9XHJcblx0XHR9O1xyXG5cclxuXHRcdHNwbGl0T25lKHRleHQsIDApO1xyXG5cdFx0cmV0dXJuIHJlc3VsdDtcclxuXHR9XHJcbn1cclxuXHJcbmNvbnN0IGxpbmtEZXRlY3RvciA9IG5ldyBMaW5rRGV0ZWN0b3IoKTtcclxuZXhwb3J0IGZ1bmN0aW9uIGxpbmtpZnkodGV4dDogc3RyaW5nLCBsaW5rT3B0aW9uczogTGlua09wdGlvbnMsIHNwbGl0TGluZXM/OiBib29sZWFuKSB7XHJcblx0cmV0dXJuIGxpbmtEZXRlY3Rvci5saW5raWZ5KHRleHQsIGxpbmtPcHRpb25zLCBzcGxpdExpbmVzKTtcclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFLQSx3QkFBeUI7QUFFekIsTUFBTSxnQkFBZ0I7QUFDdEIsTUFBTSxpQkFBaUIsSUFBSSxPQUFPLDREQUE0RCxnQkFBZ0IsZ0JBQWdCLGdCQUFnQixrQkFBbUIsSUFBSTtBQUVySyxNQUFNLG9CQUFvQjtBQUMxQixNQUFNLG9CQUFvQjtBQUMxQixNQUFNLFdBQVcsSUFBSSxPQUFPLElBQUksa0JBQWtCLE1BQU0sSUFBSSxrQkFBa0IsTUFBTSxHQUFHO0FBQ3ZGLE1BQU0sYUFBYTtBQUNuQixNQUFNLGNBQWM7QUFDcEIsTUFBTSxZQUFhLE9BQU8sY0FBYyxjQUFlLFVBQVUsYUFBYSxVQUFVLFVBQVUsUUFBUSxTQUFTLEtBQUssSUFBSTtBQUM1SCxNQUFNLGtCQUFrQixJQUFJLE9BQU8sR0FBRyxZQUFZLFNBQVMsU0FBUyxXQUFXLE1BQU0sR0FBRyxZQUFZLE1BQU0sSUFBSSxHQUFHO0FBQ2pILE1BQU0sa0JBQWtCO0FBRXhCLE1BQU0sYUFBYTtBQWNaLE1BQU0sYUFBYTtBQUFBO0FBQUEsRUFHekIsT0FBTztBQUFBLEVBRUMsbUJBQW1CLFdBQW9CO0FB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
