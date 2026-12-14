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
var stackTraceHelper_exports = {};
__export(stackTraceHelper_exports, {
  formatStackTrace: () => formatStackTrace
});
module.exports = __toCommonJS(stackTraceHelper_exports);
function formatStackTrace(stack, trustHtml) {
  let cleaned;
  cleaned = stack.replace(/\u001b\[4\dm/g, "");
  cleaned = cleaned.replace(/(?<=\u001b\[[\d;]*?);4\d(?=m)/g, "");
  cleaned = cleaned.replace(/\u001b\[38;.*?\d+m/g, "\x1B[39m");
  cleaned = cleaned.replace(/(;32m[ ->]*?)(\d+)(.*)\n/g, (_s, prefix, num, suffix) => {
    suffix = suffix.replace(/\u001b\[3\d+m/g, "\x1B[39m");
    return `${prefix}${num}${suffix}
`;
  });
  if (isIpythonStackTrace(cleaned) && trustHtml) {
    return linkifyStack(cleaned);
  }
  return { formattedStack: cleaned };
}
const formatSequence = /\u001b\[.+?m/g;
const fileRegex = /File\s+(?:\u001b\[.+?m)?(.+):(\d+)/;
const lineNumberRegex = /(-+>(?:\u001b\[[\d;]*m|\s)*)(\d+)(.*)/;
const cellRegex = /^(?<prefix>(?:\u001b\[[\d;]*m|\s)*Cell(?:\u001b\[[\d;]*m|\s)*In(?:\u001b\[[\d;]*m|\s)*\[(?<executionCount>\d+)\](?:\u001b\[[\d;]*m|\s|,)+)(?<lineLabel>line (?<lineNumber>\d+))[^\n]*$/m;
const inputRegex = /(?<prefix>Input\s+?(?:\u001b\[.+?m)(?<cellLabel>In\s*\[(?<executionCount>\d+)\]))(?<postfix>.*)/;
function isIpythonStackTrace(stack) {
  return cellRegex.test(stack) || inputRegex.test(stack) || fileRegex.test(stack);
}
function stripFormatting(text) {
  return text.replace(formatSequence, "").trim();
}
function linkifyStack(stack) {
  const lines = stack.split("\n");
  let fileOrCell;
  let locationLink = "";
  for (const i in lines) {
    const original = lines[i];
    if (fileRegex.test(original)) {
      const fileMatch = lines[i].match(fileRegex);
      fileOrCell = { kind: "file", path: stripFormatting(fileMatch[1]) };
      continue;
    } else if (cellRegex.test(original)) {
      fileOrCell = {
        kind: "cell",
        path: stripFormatting(original.replace(cellRegex, "vscode-notebook-cell:?execution_count=$<executionCount>"))
      };
      const link = original.replace(cellRegex, `<a href='${fileOrCell.path}&line=$<lineNumber>'>line $<lineNumber></a>`);
      lines[i] = original.replace(cellRegex, `$<prefix>${link}`);
      locationLink = locationLink || link;
      continue;
    } else if (inputRegex.test(original)) {
      fileOrCell = {
        kind: "cell",
        path: stripFormatting(original.replace(inputRegex, "vscode-notebook-cell:?execution_count=$<executionCount>"))
      };
      const link = original.replace(inputRegex, `<a href='${fileOrCell.path}'>$<cellLabel></a>`);
      lines[i] = original.replace(inputRegex, `Input ${link}$<postfix>`);
      continue;
    } else if (!fileOrCell || original.trim() === "") {
      fileOrCell = void 0;
      continue;
    } else if (lineNumberRegex.test(original)) {
      lines[i] = original.replace(lineNumberRegex, (_s, prefix, num, suffix) => {
        return fileOrCell?.kind === "file" ? `${prefix}<a href='${fileOrCell?.path}:${num}'>${num}</a>${suffix}` : `${prefix}<a href='${fileOrCell?.path}&line=${num}'>${num}</a>${suffix}`;
      });
      continue;
    }
  }
  const errorLocation = locationLink;
  return { formattedStack: lines.join("\n"), errorLocation };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  formatStackTrace
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcc3RhY2tUcmFjZUhlbHBlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U3RhY2tUcmFjZShzdGFjazogc3RyaW5nLCB0cnVzdEh0bWw6IGJvb2xlYW4pOiB7IGZvcm1hdHRlZFN0YWNrOiBzdHJpbmc7IGVycm9yTG9jYXRpb24/OiBzdHJpbmcgfSB7XHJcblx0bGV0IGNsZWFuZWQ6IHN0cmluZztcclxuXHQvLyBBbnNpIGNvbG9ycyBhcmUgZGVzY3JpYmVkIGhlcmU6XHJcblx0Ly8gaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvQU5TSV9lc2NhcGVfY29kZSB1bmRlciB0aGUgU0dSIHNlY3Rpb25cclxuXHJcblx0Ly8gUmVtb3ZlIGJhY2tncm91bmQgY29sb3JzLiBUaGUgb25lcyBmcm9tIElQeXRob24gZG9uJ3Qgd29yayB3ZWxsIHdpdGhcclxuXHQvLyB0aGVtZXMgNDAtNDkgc2V0cyBiYWNrZ3JvdW5kIGNvbG9yXHJcblx0Y2xlYW5lZCA9IHN0YWNrLnJlcGxhY2UoL1xcdTAwMWJcXFs0XFxkbS9nLCAnJyk7XHJcblx0Y2xlYW5lZCA9IGNsZWFuZWQucmVwbGFjZSgvKD88PVxcdTAwMWJcXFtbXFxkO10qPyk7NFxcZCg/PW0pL2csICcnKTtcclxuXHJcblx0Ly8gQWxzbyByZW1vdmUgc3BlY2lmaWMgZm9yZWdyb3VuZCBjb2xvcnMgKDM4IGlzIHRoZSBhc2NpaSBjb2RlIGZvciBwaWNraW5nIG9uZSkgKHRoZXkgZG9uJ3QgdHJhbnNsYXRlIGVpdGhlcilcclxuXHQvLyBUdXJuIHRoZW0gaW50byBkZWZhdWx0IGZvcmVncm91bmRcclxuXHRjbGVhbmVkID0gY2xlYW5lZC5yZXBsYWNlKC9cXHUwMDFiXFxbMzg7Lio/XFxkK20vZywgJ1xcdTAwMWJbMzltJyk7XHJcblxyXG5cdC8vIFR1cm4gYWxsIGZvcmVncm91bmQgY29sb3JzIGFmdGVyIHRoZSAtLT4gdG8gZGVmYXVsdCBmb3JlZ3JvdW5kXHJcblx0Y2xlYW5lZCA9IGNsZWFuZWQucmVwbGFjZSgvKDszMm1bIC0+XSo/KShcXGQrKSguKilcXG4vZywgKF9zLCBwcmVmaXgsIG51bSwgc3VmZml4KSA9PiB7XHJcblx0XHRzdWZmaXggPSBzdWZmaXgucmVwbGFjZSgvXFx1MDAxYlxcWzNcXGQrbS9nLCAnXFx1MDAxYlszOW0nKTtcclxuXHRcdHJldHVybiBgJHtwcmVmaXh9JHtudW19JHtzdWZmaXh9XFxuYDtcclxuXHR9KTtcclxuXHJcblx0aWYgKGlzSXB5dGhvblN0YWNrVHJhY2UoY2xlYW5lZCkgJiYgdHJ1c3RIdG1sKSB7XHJcblx0XHRyZXR1cm4gbGlua2lmeVN0YWNrKGNsZWFuZWQpO1xyXG5cdH1cclxuXHJcblx0cmV0dXJuIHsgZm9ybWF0dGVkU3RhY2s6IGNsZWFuZWQgfTtcclxufVxyXG5cclxuY29uc3QgZm9ybWF0U2VxdWVuY2UgPSAvXFx1MDAxYlxcWy4rP20vZztcclxuY29uc3QgZmlsZVJlZ2V4ID0gL0ZpbGVcXHMrKD86XFx1MDAxYlxcWy4rP20pPyguKyk6KFxcZCspLztcclxuLy8gbG9vayBmb3IgdGhlIFwiLS0tPlwiIGJlZm9yZSBhIGxpbmUgbnVtYmVyXHJcbmNvbnN0IGxpbmVOdW1iZXJSZWdleCA9IC8oLSs+KD86XFx1MDAxYlxcW1tcXGQ7XSptfFxccykqKShcXGQrKSguKikvO1xyXG4vLyBqdXN0IGNhcHR1cmluZyBwYXJ0cyBvZiBcIkNlbGwgSW5bM10sIGxpbmUgMlwiIHdpdGggbG90cyBvZiBmb3JtYXR0aW5nIGluIGJldHdlZW5cclxuY29uc3QgY2VsbFJlZ2V4ID0gL14oPzxwcmVmaXg+KD86XFx1MDAxYlxcW1tcXGQ7XSptfFxccykqQ2VsbCg/OlxcdTAwMWJcXFtbXFxkO10qbXxcXHMpKkluKD86XFx1MDAxYlxcW1tcXGQ7XSptfFxccykqXFxbKD88ZXhlY3V0aW9uQ291bnQ+XFxkKylcXF0oPzpcXHUwMDFiXFxbW1xcZDtdKm18XFxzfCwpKykoPzxsaW5lTGFiZWw+bGluZSAoPzxsaW5lTnVtYmVyPlxcZCspKVteXFxuXSokL207XHJcbi8vIG9sZGVyIHZlcnNpb25zIG9mIElQeXRob24gfjguMy4wXHJcbmNvbnN0IGlucHV0UmVnZXggPSAvKD88cHJlZml4PklucHV0XFxzKz8oPzpcXHUwMDFiXFxbLis/bSkoPzxjZWxsTGFiZWw+SW5cXHMqXFxbKD88ZXhlY3V0aW9uQ291bnQ+XFxkKylcXF0pKSg/PHBvc3RmaXg+LiopLztcclxuXHJcbmZ1bmN0aW9uIGlzSXB5dGhvblN0YWNrVHJhY2Uoc3RhY2s6IHN0cmluZykge1xyXG5cdHJldHVybiBjZWxsUmVnZXgudGVzdChzdGFjaykgfHwgaW5wdXRSZWdleC50ZXN0KHN0YWNrKSB8fCBmaWxlUmVnZXgudGVzdChzdGFjayk7XHJcbn1cclxuXHJcbmZ1bmN0aW9uIHN0cmlwRm9ybWF0dGluZyh0ZXh0OiBzdHJpbmcpIHtcclxuXHRyZXR1cm4gdGV4dC5yZXBsYWNlKGZvcm1hdFNlcXVlbmNlLCAnJykudHJpbSgpO1xyXG59XHJcblxyXG50eXBlIGNlbGxMb2NhdGlvbiA9IHsga2luZDogJ2NlbGwnOyBwYXRoOiBzdHJpbmcgfTtcclxudHlwZSBmaWxlTG9jYXRpb24gPSB7IGtpbmQ6ICdmaWxlJzsgcGF0aDogc3RyaW5nIH07XHJcblxyXG50eXBlIGxvY2F0aW9uID0gY2VsbExvY2F0aW9uIHwgZmlsZUxvY2F0aW9uO1xyXG5cclxuZnVuY3Rpb24gbGlua2lmeVN0YWNrKHN0YWNrOiBzdHJpbmcpOiB7IGZvcm1hdHRlZFN0YWNrOiBzdHJpbmc7IGVycm9yTG9jYXRpb24/OiBzdHJpbmcgfSB7XHJcblx0Y29uc3QgbGluZXMgPSBzdGFjay5zcGxpdCgnXFxuJyk7XHJcblxyXG5cdGxldCBmaWxlT3JDZWxsOiBsb2NhdGlvbiB8IHVuZGVmaW5lZDtcclxuXHRsZXQgbG9jYXRpb25MaW5rID0gJyc7XHJcblxyXG5cdGZvciAoY29uc3QgaSBpbiBsaW5lcykge1xyXG5cclxuXHRcdGNvbnN0IG9yaWdpbmFsID0gbGluZXNbaV07XHJcblx0XHRpZiAoZmlsZVJlZ2V4LnRlc3Qob3JpZ2luYWwpKSB7XHJcblx0XHRcdGNvbnN0IGZpbGVNYXRjaCA9IGxpbmVzW2ldLm1hdGNoKGZpbGVSZWdleCk7XHJcblx0XHRcdGZpbGVPckNlbGwgPSB7IGtpbmQ6ICdmaWxlJywgcGF0aDogc3RyaXBGb3JtYXR0aW5nKGZpbGVNYXRjaCFbMV0pIH07XHJcblxyXG5cdFx0XHRjb250aW51ZTtcclxuXHRcdH0gZWxzZSBpZiAoY2VsbFJlZ2V4LnRlc3Qob3JpZ2luYWwpKSB7XHJcblx0XHRcdGZpbGVPckNlbGwgPSB7XHJcblx0XHRcdFx0a2luZDogJ2NlbGwnLFxyXG5cdFx0XHRcdHBhdGg6IHN0cmlwRm9ybWF0dGluZyhvcmlnaW5hbC5yZXBsYWNlKGNlbGxSZWdleCwgJ3ZzY29kZS1ub3RlYm9vay1jZWxsOj9leGVjdXRpb25fY291bnQ9JDxleGVjdXRpb25Db3VudD4nKSlcclxuXHRcdFx0fTtcclxuXHRcdFx0Y29uc3QgbGluayA9IG9yaWdpbmFsLnJlcGxhY2UoY2VsbFJlZ2V4LCBgPGEgaHJlZj1cXCcke2ZpbGVPckNlbGwucGF0aH0mbGluZT0kPGxpbmVOdW1iZXI+XFwnPmxpbmUgJDxsaW5lTnVtYmVyPjwvYT5gKTtcclxuXHRcdFx0bGluZXNbaV0gPSBvcmlnaW5hbC5yZXBsYWNlKGNlbGxSZWdleCwgYCQ8cHJlZml4PiR7bGlua31gKTtcclxuXHRcdFx0bG9jYXRpb25MaW5rID0gbG9jYXRpb25MaW5rIHx8IGxpbms7XHJcblxyXG5cdFx0XHRjb250aW51ZTtcclxuXHRcdH0gZWxzZSBpZiAoaW5wdXRSZWdleC50ZXN0KG9yaWdpbmFsKSkge1xyXG5cdFx0XHRmaWxlT3JDZWxsID0ge1xyXG5cdFx0XHRcdGtpbmQ6ICdjZWxsJyxcclxuXHRcdFx0XHRwYXRoOiBzdHJpcEZvcm1hdHRpbmcob3JpZ2luYWwucmVwbGFjZShpbnB1dFJlZ2V4LCAndnNjb2RlLW5vdGVib29rLWNlbGw6P2V4ZWN1dGlvbl9jb3VudD0kPGV4ZWN1dGlvbkNvdW50PicpKVxyXG5cdFx0XHR9O1xyXG5cdFx0XHRjb25zdCBsaW5rID0gb3JpZ2luYWwucmVwbGFjZShpbnB1dFJlZ2V4LCBgPGEgaHJlZj1cXCcke2ZpbGVPckNlbGwucGF0aH1cXCc+JDxjZWxsTGFiZWw+PC9hPmApO1xyXG5cdFx0XHRsaW5lc1tpXSA9IG9yaWdpbmFsLnJlcGxhY2UoaW5wdXRSZWdleCwgYElucHV0ICR7bGlua30kPHBvc3RmaXg+YCk7XHJcblxyXG5cdFx0XHRjb250aW51ZTtcclxuXHRcdH0gZWxzZSBpZiAoIWZpbGVPckNlbGwgfHwgb3JpZ2luYWwudHJpbSgpID09PSAnJykge1xyXG5cdFx0XHQvLyB3ZSBkb24ndCBoYXZlIGEgbG9jYXRpb24sIHNvIGRvbid0IGxpbmtpZnkgYW55dGhpbmdcclxuXHRcdFx0ZmlsZU9yQ2VsbCA9IHVuZGVmaW5lZDtcclxuXHJcblx0XHRcdGNvbnRpbnVlO1xyXG5cdFx0fSBlbHNlIGlmIChsaW5lTnVtYmVyUmVnZXgudGVzdChvcmlnaW5hbCkpIHtcclxuXHRcdFx0bGluZXNbaV0gPSBvcmlnaW5hbC5yZXBsYWNlKGxpbmVOdW1iZXJSZWdleCwgKF9zLCBwcmVmaXgsIG51bSwgc3VmZml4KSA9PiB7XHJcblx0XHRcdFx0cmV0dXJuIGZpbGVPckNlbGw/LmtpbmQgPT09ICdmaWxlJyA/XHJcblx0XHRcdFx0XHRgJHtwcmVmaXh9PGEgaHJlZj0nJHtmaWxlT3JDZWxsPy5wYXRofToke251bX0nPiR7bnVtfTwvYT4ke3N1ZmZpeH1gIDpcclxuXHRcdFx0XHRcdGAke3ByZWZpeH08YSBocmVmPScke2ZpbGVPckNlbGw/LnBhdGh9JmxpbmU9JHtudW19Jz4ke251bX08L2E+JHtzdWZmaXh9YDtcclxuXHRcdFx0fSk7XHJcblxyXG5cdFx0XHRjb250aW51ZTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdGNvbnN0IGVycm9yTG9jYXRpb24gPSBsb2NhdGlvbkxpbms7XHJcblx0cmV0dXJuIHsgZm9ybWF0dGVkU3RhY2s6IGxpbmVzLmpvaW4oJ1xcbicpLCBlcnJvckxvY2F0aW9uIH07XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtPLFNBQVMsaUJBQWlCLE9BQWUsV0FBd0U7QUFDdkgsTUFBSTtBQU1KLFlBQVUsTUFBTSxRQUFRLGlCQUFpQixFQUFFO0FBQzNDLFlBQVUsUUFBUSxRQUFRLGtDQUFrQyxFQUFFO0FBSTlELFlBQVUsUUFBUSxRQUFRLHVCQUF1QixVQUFZO0FBRzdELFlBQVUsUUFBUSxRQUFRLDZCQUE2QixDQUFDLElBQUksUUFBUSxLQUFLLFdBQVc7QUFDbkYsYUFBUyxPQUFPLFFBQVEsa0JBQWtCLFVBQVk7QUFDdEQsV0FBTyxHQUFHLE1BQU0sR0FBRyxHQUFHLEdBQUcsTUFBTTtBQUFBO0FBQUEsRUFDaEMsQ0FBQztBQUVELE1BQUksb0JBQW9CLE9BQU8sS0FBSyxXQUFXO0FBQzlDLFdBQU8sYUFBYSxPQUFPO0FBQUEsRUFDNUI7QUFFQSxTQUFPLEVBQUUsZ0JBQWdCLFFBQVE7QUFDbEM7QUFFQSxNQUFNLGlCQUFpQjtBQUN2QixNQUFNLFlBQVk7QUFFbEIsTUFBTSxrQkFBa0I7QUFFeEIsTUFBTSxZQUFZO0FBRWxCLE1BQU0sYUFBYTtBQUVuQixTQUFTLG9CQUFvQixPQUFlO0FBQzNDLFNBQU8sVUFBVSxLQUFLLEtBQUssS0FBSyxXQUFXLEtBQUssS0FBSyxLQUFLLFVBQVUsS0FBSyxLQUFLO0FBQy9FO0FBRUEsU0FBUyxnQkFBZ0IsTUFBYztBQUN0QyxTQUFPLEtBQUssUUFBUSxnQkFBZ0IsRUFBRSxFQUFFLEtBQUs7QUFDOUM7QUFPQSxTQUFTLGFBQWEsT0FBbUU7QUFDeEYsUUFBTSxRQUFRLE1BQU0sTUFBTSxJQUFJO0FBRTlCLE1BQUk7QUFDSixNQUFJLGVBQWU7QUFFbkIsYUFBVyxLQUFLLE9BQU87QUFFdEIsVUFBTSxXQUFXLE1BQU0sQ0FBQztBQUN4QixRQUFJLFVBQVUsS0FBSyxRQUFRLEdBQUc7QUFDN0IsWUFBTSxZQUFZLE1BQU0sQ0FBQyxFQUFFLE1BQU0sU0FBUztBQUMxQyxtQkFBYSxFQUFFLE1BQU0sUUFBUSxNQUFNLGdCQUFnQixVQUFXLENBQUMsQ0FBQyxFQUFFO0FBRWxFO0FBQUEsSUFDRCxXQUFXLFVBQVUsS0FBSyxRQUFRLEdBQUc7QUFDcEMsbUJBQWE7QUFBQSxRQUNaLE1BQU07QUFBQSxRQUNOLE1BQU0sZ0JBQWdCLFNBQVMsUUFBUSxXQUFXLHlEQUF5RCxDQUFDO0FBQUEsTUFDN0c7QUFDQSxZQUFNLE9BQU8sU0FBUyxRQUFRLFdBQVcsWUFBYSxXQUFXLElBQUksNkNBQThDO0FBQ25ILFlBQU0sQ0FBQyxJQUFJLFNBQVMsUUFBUSxXQUFXLFlBQVksSUFBSSxFQUFFO0FBQ3pELHFCQUFlLGdCQUFnQjtBQUUvQjtBQUFBLElBQ0QsV0FBVyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBQ3JDLG1CQUFhO0FBQUEsUUFDWixNQUFNO0FBQUEsUUFDTixNQUFNLGdCQUFnQixTQUFTLFFBQVEsWUFBWSx5REFBeUQsQ0FBQztBQUFBLE1BQzlHO0FBQ0EsWUFBTSxPQUFPLFNBQVMsUUFBUSxZQUFZLFlBQWEsV0FBVyxJQUFJLG9CQUFxQjtBQUMzRixZQUFNLENBQUMsSUFBSSxTQUFTLFFBQVEsWUFBWSxTQUFTLElBQUksWUFBWTtBQUVqRTtBQUFBLElBQ0QsV0FBVyxDQUFDLGNBQWMsU0FBUyxLQUFLLE1BQU0sSUFBSTtBQUVqRCxtQkFBYTtBQUViO0FBQUEsSUFDRCxXQUFXLGdCQUFnQixLQUFLLFFBQVEsR0FBRztBQUMxQyxZQUFNLENBQUMsSUFBSSxTQUFTLFFBQVEsaUJBQWlCLENBQUMsSUFBSSxRQUFRLEtBQUssV0FBVztBQUN6RSxlQUFPLFlBQVksU0FBUyxTQUMzQixHQUFHLE1BQU0sWUFBWSxZQUFZLElBQUksSUFBSSxHQUFHLEtBQUssR0FBRyxPQUFPLE1BQU0sS0FDakUsR0FBRyxNQUFNLFlBQVksWUFBWSxJQUFJLFNBQVMsR0FBRyxLQUFLLEdBQUcsT0FBTyxNQUFNO0FBQUEsTUFDeEUsQ0FBQztBQUVEO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFFQSxRQUFNLGdCQUFnQjtBQUN0QixTQUFPLEVBQUUsZ0JBQWdCLE1BQU0sS0FBSyxJQUFJLEdBQUcsY0FBYztBQUMxRDsiLAogICJuYW1lcyI6IFtdCn0K
