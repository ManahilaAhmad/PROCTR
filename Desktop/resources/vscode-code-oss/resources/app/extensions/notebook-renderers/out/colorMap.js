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
var colorMap_exports = {};
__export(colorMap_exports, {
  ansiColorIdentifiers: () => ansiColorIdentifiers,
  ansiColorMap: () => ansiColorMap
});
module.exports = __toCommonJS(colorMap_exports);
const ansiColorIdentifiers = [];
const ansiColorMap = {
  "terminal.ansiBlack": {
    index: 0
  },
  "terminal.ansiRed": {
    index: 1
  },
  "terminal.ansiGreen": {
    index: 2
  },
  "terminal.ansiYellow": {
    index: 3
  },
  "terminal.ansiBlue": {
    index: 4
  },
  "terminal.ansiMagenta": {
    index: 5
  },
  "terminal.ansiCyan": {
    index: 6
  },
  "terminal.ansiWhite": {
    index: 7
  },
  "terminal.ansiBrightBlack": {
    index: 8
  },
  "terminal.ansiBrightRed": {
    index: 9
  },
  "terminal.ansiBrightGreen": {
    index: 10
  },
  "terminal.ansiBrightYellow": {
    index: 11
  },
  "terminal.ansiBrightBlue": {
    index: 12
  },
  "terminal.ansiBrightMagenta": {
    index: 13
  },
  "terminal.ansiBrightCyan": {
    index: 14
  },
  "terminal.ansiBrightWhite": {
    index: 15
  }
};
for (const id in ansiColorMap) {
  const entry = ansiColorMap[id];
  const colorName = id.substring(13);
  ansiColorIdentifiers[entry.index] = { colorName, colorValue: "var(--vscode-" + id.replace(".", "-") + ")" };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ansiColorIdentifiers,
  ansiColorMap
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcY29sb3JNYXAudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuZXhwb3J0IGNvbnN0IGFuc2lDb2xvcklkZW50aWZpZXJzOiB7IGNvbG9yTmFtZTogc3RyaW5nOyBjb2xvclZhbHVlOiBzdHJpbmcgfVtdID0gW107XHJcbmV4cG9ydCBjb25zdCBhbnNpQ29sb3JNYXA6IHsgW2tleTogc3RyaW5nXTogeyBpbmRleDogbnVtYmVyIH0gfSA9IHtcclxuXHQndGVybWluYWwuYW5zaUJsYWNrJzoge1xyXG5cdFx0aW5kZXg6IDAsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaVJlZCc6IHtcclxuXHRcdGluZGV4OiAxLFxyXG5cdH0sXHJcblx0J3Rlcm1pbmFsLmFuc2lHcmVlbic6IHtcclxuXHRcdGluZGV4OiAyLFxyXG5cdH0sXHJcblx0J3Rlcm1pbmFsLmFuc2lZZWxsb3cnOiB7XHJcblx0XHRpbmRleDogMyxcclxuXHR9LFxyXG5cdCd0ZXJtaW5hbC5hbnNpQmx1ZSc6IHtcclxuXHRcdGluZGV4OiA0LFxyXG5cdH0sXHJcblx0J3Rlcm1pbmFsLmFuc2lNYWdlbnRhJzoge1xyXG5cdFx0aW5kZXg6IDUsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUN5YW4nOiB7XHJcblx0XHRpbmRleDogNixcclxuXHR9LFxyXG5cdCd0ZXJtaW5hbC5hbnNpV2hpdGUnOiB7XHJcblx0XHRpbmRleDogNyxcclxuXHR9LFxyXG5cdCd0ZXJtaW5hbC5hbnNpQnJpZ2h0QmxhY2snOiB7XHJcblx0XHRpbmRleDogOCxcclxuXHR9LFxyXG5cdCd0ZXJtaW5hbC5hbnNpQnJpZ2h0UmVkJzoge1xyXG5cdFx0aW5kZXg6IDksXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUJyaWdodEdyZWVuJzoge1xyXG5cdFx0aW5kZXg6IDEwLFxyXG5cdH0sXHJcblx0J3Rlcm1pbmFsLmFuc2lCcmlnaHRZZWxsb3cnOiB7XHJcblx0XHRpbmRleDogMTEsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUJyaWdodEJsdWUnOiB7XHJcblx0XHRpbmRleDogMTIsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUJyaWdodE1hZ2VudGEnOiB7XHJcblx0XHRpbmRleDogMTMsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUJyaWdodEN5YW4nOiB7XHJcblx0XHRpbmRleDogMTQsXHJcblx0fSxcclxuXHQndGVybWluYWwuYW5zaUJyaWdodFdoaXRlJzoge1xyXG5cdFx0aW5kZXg6IDE1LFxyXG5cdH1cclxufTtcclxuXHJcbmZvciAoY29uc3QgaWQgaW4gYW5zaUNvbG9yTWFwKSB7XHJcblx0Y29uc3QgZW50cnkgPSBhbnNpQ29sb3JNYXBbaWRdO1xyXG5cdGNvbnN0IGNvbG9yTmFtZSA9IGlkLnN1YnN0cmluZygxMyk7XHJcblx0YW5zaUNvbG9ySWRlbnRpZmllcnNbZW50cnkuaW5kZXhdID0geyBjb2xvck5hbWUsIGNvbG9yVmFsdWU6ICd2YXIoLS12c2NvZGUtJyArIGlkLnJlcGxhY2UoJy4nLCAnLScpICsgJyknIH07XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBS08sTUFBTSx1QkFBb0UsQ0FBQztBQUMzRSxNQUFNLGVBQXFEO0FBQUEsRUFDakUsc0JBQXNCO0FBQUEsSUFDckIsT0FBTztBQUFBLEVBQ1I7QUFBQSxFQUNBLG9CQUFvQjtBQUFBLElBQ25CLE9BQU87QUFBQSxFQUNSO0FBQUEsRUFDQSxzQkFBc0I7QUFBQSxJQUNyQixPQUFPO0FBQUEsRUFDUjtBQUFBLEVBQ0EsdUJBQXVCO0FBQUEsSUFDdEIsT0FBTztBQUFBLEVBQ1I7QUFBQSxFQUNBLHFCQUFxQjtBQUFBLElBQ3BCLE9BQU87QUFBQSxFQUNSO0FBQUEsRUFDQSx3QkFBd0I7QUFBQSxJQUN2QixPQUFPO0FBQUEsRUFDUjtBQUFBLEVBQ0EscUJBQXFCO0FBQUEsSUFDcEIsT0FBTztBQUFBLEVBQ1I7QUFBQSxFQUNBLHNCQUFzQjtBQUFBLElBQ3JCLE9BQU87QUFBQSxFQUNSO0FBQUEsRUFDQSw0QkFBNEI7QUFBQSxJQUMzQixPQUFPO0FBQUEsRUFDUjtBQUFBLEVBQ0EsMEJBQTBCO0FBQUEsSUFDekIsT0FBTztBQUFBLEVBQ1I7QUFBQSxFQUNBLDRCQUE0QjtBQUFBLElBQzNCLE9BQU87QUFBQSxFQUNSO0FBQUEsRUFDQSw2QkFBNkI7QUFBQSxJQUM1QixPQUFPO0FBQUEsRUFDUjtBQUFBLEVBQ0EsMkJBQTJCO0FBQUEsSUFDMUIsT0FBTztBQUFBLEVBQ1I7QUFBQSxFQUNBLDhCQUE4QjtBQUFBLElBQzdCLE9BQU87QUFBQSxFQUNSO0FBQUEsRUFDQSwyQkFBMkI7QUFBQSxJQUMxQixPQUFPO0FBQUEsRUFDUjtBQUFBLEVBQ0EsNEJBQTRCO0FBQUEsSUFDM0IsT0FBTztBQUFBLEVBQ1I7QUFDRDtBQUVBLFdBQVcsTUFBTSxjQUFjO0FBQzlCLFFBQU0sUUFBUSxhQUFhLEVBQUU7QUFDN0IsUUFBTSxZQUFZLEdBQUcsVUFBVSxFQUFFO0FBQ2pDLHVCQUFxQixNQUFNLEtBQUssSUFBSSxFQUFFLFdBQVcsWUFBWSxrQkFBa0IsR0FBRyxRQUFRLEtBQUssR0FBRyxJQUFJLElBQUk7QUFDM0c7IiwKICAibmFtZXMiOiBbXQp9Cg==
