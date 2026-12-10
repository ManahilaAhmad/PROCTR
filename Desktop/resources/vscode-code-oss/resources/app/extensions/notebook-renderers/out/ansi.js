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
var ansi_exports = {};
__export(ansi_exports, {
  calcANSI8bitColor: () => calcANSI8bitColor,
  handleANSIOutput: () => handleANSIOutput
});
module.exports = __toCommonJS(ansi_exports);
var import_color = require("./color");
var import_colorMap = require("./colorMap");
var import_linkify = require("./linkify");
function handleANSIOutput(text, linkOptions) {
  const root = document.createElement("span");
  const textLength = text.length;
  let styleNames = [];
  let customFgColor;
  let customBgColor;
  let customUnderlineColor;
  let colorsInverted = false;
  let currentPos = 0;
  let buffer = "";
  while (currentPos < textLength) {
    let sequenceFound = false;
    if (text.charCodeAt(currentPos) === 27 && text.charAt(currentPos + 1) === "[") {
      const startPos = currentPos;
      currentPos += 2;
      let ansiSequence = "";
      while (currentPos < textLength) {
        const char = text.charAt(currentPos);
        ansiSequence += char;
        currentPos++;
        if (char.match(/^[ABCDHIJKfhmpsu]$/)) {
          sequenceFound = true;
          break;
        }
      }
      if (sequenceFound) {
        appendStylizedStringToContainer(root, buffer, linkOptions, styleNames, customFgColor, customBgColor, customUnderlineColor);
        buffer = "";
        if (ansiSequence.match(/^(?:[34][0-8]|9[0-7]|10[0-7]|[0-9]|2[1-5,7-9]|[34]9|5[8,9]|1[0-9])(?:;[349][0-7]|10[0-7]|[013]|[245]|[34]9)?(?:;[012]?[0-9]?[0-9])*;?m$/)) {
          const styleCodes = ansiSequence.slice(0, -1).split(";").filter((elem) => elem !== "").map((elem) => parseInt(elem, 10));
          if (styleCodes[0] === 38 || styleCodes[0] === 48 || styleCodes[0] === 58) {
            const colorType = styleCodes[0] === 38 ? "foreground" : styleCodes[0] === 48 ? "background" : "underline";
            if (styleCodes[1] === 5) {
              set8BitColor(styleCodes, colorType);
            } else if (styleCodes[1] === 2) {
              set24BitColor(styleCodes, colorType);
            }
          } else {
            setBasicFormatters(styleCodes);
          }
        } else {
        }
      } else {
        currentPos = startPos;
      }
    }
    if (sequenceFound === false) {
      buffer += text.charAt(currentPos);
      currentPos++;
    }
  }
  if (buffer) {
    appendStylizedStringToContainer(root, buffer, linkOptions, styleNames, customFgColor, customBgColor, customUnderlineColor);
  }
  return root;
  function changeColor(colorType, color) {
    if (colorType === "foreground") {
      customFgColor = color;
    } else if (colorType === "background") {
      customBgColor = color;
    } else if (colorType === "underline") {
      customUnderlineColor = color;
    }
    styleNames = styleNames.filter((style) => style !== `code-${colorType}-colored`);
    if (color !== void 0) {
      styleNames.push(`code-${colorType}-colored`);
    }
  }
  function reverseForegroundAndBackgroundColors() {
    const oldFgColor = customFgColor;
    changeColor("foreground", customBgColor);
    changeColor("background", oldFgColor);
  }
  function setBasicFormatters(styleCodes) {
    for (const code of styleCodes) {
      switch (code) {
        case 0: {
          styleNames = [];
          customFgColor = void 0;
          customBgColor = void 0;
          break;
        }
        case 1: {
          styleNames = styleNames.filter((style) => style !== `code-bold`);
          styleNames.push("code-bold");
          break;
        }
        case 2: {
          styleNames = styleNames.filter((style) => style !== `code-dim`);
          styleNames.push("code-dim");
          break;
        }
        case 3: {
          styleNames = styleNames.filter((style) => style !== `code-italic`);
          styleNames.push("code-italic");
          break;
        }
        case 4: {
          styleNames = styleNames.filter((style) => style !== `code-underline` && style !== `code-double-underline`);
          styleNames.push("code-underline");
          break;
        }
        case 5: {
          styleNames = styleNames.filter((style) => style !== `code-blink`);
          styleNames.push("code-blink");
          break;
        }
        case 6: {
          styleNames = styleNames.filter((style) => style !== `code-rapid-blink`);
          styleNames.push("code-rapid-blink");
          break;
        }
        case 7: {
          if (!colorsInverted) {
            colorsInverted = true;
            reverseForegroundAndBackgroundColors();
          }
          break;
        }
        case 8: {
          styleNames = styleNames.filter((style) => style !== `code-hidden`);
          styleNames.push("code-hidden");
          break;
        }
        case 9: {
          styleNames = styleNames.filter((style) => style !== `code-strike-through`);
          styleNames.push("code-strike-through");
          break;
        }
        case 10: {
          styleNames = styleNames.filter((style) => !style.startsWith("code-font"));
          break;
        }
        case 11:
        case 12:
        case 13:
        case 14:
        case 15:
        case 16:
        case 17:
        case 18:
        case 19:
        case 20: {
          styleNames = styleNames.filter((style) => !style.startsWith("code-font"));
          styleNames.push(`code-font-${code - 10}`);
          break;
        }
        case 21: {
          styleNames = styleNames.filter((style) => style !== `code-underline` && style !== `code-double-underline`);
          styleNames.push("code-double-underline");
          break;
        }
        case 22: {
          styleNames = styleNames.filter((style) => style !== `code-bold` && style !== `code-dim`);
          break;
        }
        case 23: {
          styleNames = styleNames.filter((style) => style !== `code-italic` && style !== `code-font-10`);
          break;
        }
        case 24: {
          styleNames = styleNames.filter((style) => style !== `code-underline` && style !== `code-double-underline`);
          break;
        }
        case 25: {
          styleNames = styleNames.filter((style) => style !== `code-blink` && style !== `code-rapid-blink`);
          break;
        }
        case 27: {
          if (colorsInverted) {
            colorsInverted = false;
            reverseForegroundAndBackgroundColors();
          }
          break;
        }
        case 28: {
          styleNames = styleNames.filter((style) => style !== `code-hidden`);
          break;
        }
        case 29: {
          styleNames = styleNames.filter((style) => style !== `code-strike-through`);
          break;
        }
        case 53: {
          styleNames = styleNames.filter((style) => style !== `code-overline`);
          styleNames.push("code-overline");
          break;
        }
        case 55: {
          styleNames = styleNames.filter((style) => style !== `code-overline`);
          break;
        }
        case 39: {
          changeColor("foreground", void 0);
          break;
        }
        case 49: {
          changeColor("background", void 0);
          break;
        }
        case 59: {
          changeColor("underline", void 0);
          break;
        }
        case 73: {
          styleNames = styleNames.filter((style) => style !== `code-superscript` && style !== `code-subscript`);
          styleNames.push("code-superscript");
          break;
        }
        case 74: {
          styleNames = styleNames.filter((style) => style !== `code-superscript` && style !== `code-subscript`);
          styleNames.push("code-subscript");
          break;
        }
        case 75: {
          styleNames = styleNames.filter((style) => style !== `code-superscript` && style !== `code-subscript`);
          break;
        }
        default: {
          setBasicColor(code);
          break;
        }
      }
    }
  }
  function set24BitColor(styleCodes, colorType) {
    if (styleCodes.length >= 5 && styleCodes[2] >= 0 && styleCodes[2] <= 255 && styleCodes[3] >= 0 && styleCodes[3] <= 255 && styleCodes[4] >= 0 && styleCodes[4] <= 255) {
      const customColor = new import_color.RGBA(styleCodes[2], styleCodes[3], styleCodes[4]);
      changeColor(colorType, customColor);
    }
  }
  function set8BitColor(styleCodes, colorType) {
    let colorNumber = styleCodes[2];
    const color = calcANSI8bitColor(colorNumber);
    if (color) {
      changeColor(colorType, color);
    } else if (colorNumber >= 0 && colorNumber <= 15) {
      if (colorType === "underline") {
        changeColor(colorType, import_colorMap.ansiColorIdentifiers[colorNumber].colorValue);
        return;
      }
      colorNumber += 30;
      if (colorNumber >= 38) {
        colorNumber += 52;
      }
      if (colorType === "background") {
        colorNumber += 10;
      }
      setBasicColor(colorNumber);
    }
  }
  function setBasicColor(styleCode) {
    let colorType;
    let colorIndex;
    if (styleCode >= 30 && styleCode <= 37) {
      colorIndex = styleCode - 30;
      colorType = "foreground";
    } else if (styleCode >= 90 && styleCode <= 97) {
      colorIndex = styleCode - 90 + 8;
      colorType = "foreground";
    } else if (styleCode >= 40 && styleCode <= 47) {
      colorIndex = styleCode - 40;
      colorType = "background";
    } else if (styleCode >= 100 && styleCode <= 107) {
      colorIndex = styleCode - 100 + 8;
      colorType = "background";
    }
    if (colorIndex !== void 0 && colorType) {
      changeColor(colorType, import_colorMap.ansiColorIdentifiers[colorIndex]?.colorValue);
    }
  }
}
function appendStylizedStringToContainer(root, stringContent, linkOptions, cssClasses, customTextColor, customBackgroundColor, customUnderlineColor) {
  if (!root || !stringContent) {
    return;
  }
  let container = document.createElement("span");
  if (container.childElementCount === 0) {
    container = (0, import_linkify.linkify)(stringContent, linkOptions, true);
  }
  container.className = cssClasses.join(" ");
  if (customTextColor) {
    container.style.color = typeof customTextColor === "string" ? customTextColor : import_color.Color.Format.CSS.formatRGB(new import_color.Color(customTextColor));
  }
  if (customBackgroundColor) {
    container.style.backgroundColor = typeof customBackgroundColor === "string" ? customBackgroundColor : import_color.Color.Format.CSS.formatRGB(new import_color.Color(customBackgroundColor));
  }
  if (customUnderlineColor) {
    container.style.textDecorationColor = typeof customUnderlineColor === "string" ? customUnderlineColor : import_color.Color.Format.CSS.formatRGB(new import_color.Color(customUnderlineColor));
  }
  root.appendChild(container);
}
function calcANSI8bitColor(colorNumber) {
  if (colorNumber % 1 !== 0) {
    return;
  }
  if (colorNumber >= 16 && colorNumber <= 231) {
    colorNumber -= 16;
    let blue = colorNumber % 6;
    colorNumber = (colorNumber - blue) / 6;
    let green = colorNumber % 6;
    colorNumber = (colorNumber - green) / 6;
    let red = colorNumber;
    const convFactor = 255 / 5;
    blue = Math.round(blue * convFactor);
    green = Math.round(green * convFactor);
    red = Math.round(red * convFactor);
    return new import_color.RGBA(red, green, blue);
  } else if (colorNumber >= 232 && colorNumber <= 255) {
    colorNumber -= 232;
    const colorLevel = Math.round(colorNumber / 23 * 255);
    return new import_color.RGBA(colorLevel, colorLevel, colorLevel);
  } else {
    return;
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  calcANSI8bitColor,
  handleANSIOutput
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcYW5zaS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICogIENvcHlyaWdodCAoYykgTWljcm9zb2Z0IENvcnBvcmF0aW9uLiBBbGwgcmlnaHRzIHJlc2VydmVkLlxyXG4gKiAgTGljZW5zZWQgdW5kZXIgdGhlIE1JVCBMaWNlbnNlLiBTZWUgTGljZW5zZS50eHQgaW4gdGhlIHByb2plY3Qgcm9vdCBmb3IgbGljZW5zZSBpbmZvcm1hdGlvbi5cclxuICotLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSovXHJcblxyXG5pbXBvcnQgeyBSR0JBLCBDb2xvciB9IGZyb20gJy4vY29sb3InO1xyXG5pbXBvcnQgeyBhbnNpQ29sb3JJZGVudGlmaWVycyB9IGZyb20gJy4vY29sb3JNYXAnO1xyXG5pbXBvcnQgeyBMaW5rT3B0aW9ucywgbGlua2lmeSB9IGZyb20gJy4vbGlua2lmeSc7XHJcblxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGhhbmRsZUFOU0lPdXRwdXQodGV4dDogc3RyaW5nLCBsaW5rT3B0aW9uczogTGlua09wdGlvbnMpOiBIVE1MU3BhbkVsZW1lbnQge1xyXG5cclxuXHRjb25zdCByb290OiBIVE1MU3BhbkVsZW1lbnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XHJcblx0Y29uc3QgdGV4dExlbmd0aDogbnVtYmVyID0gdGV4dC5sZW5ndGg7XHJcblxyXG5cdGxldCBzdHlsZU5hbWVzOiBzdHJpbmdbXSA9IFtdO1xyXG5cdGxldCBjdXN0b21GZ0NvbG9yOiBSR0JBIHwgc3RyaW5nIHwgdW5kZWZpbmVkO1xyXG5cdGxldCBjdXN0b21CZ0NvbG9yOiBSR0JBIHwgc3RyaW5nIHwgdW5kZWZpbmVkO1xyXG5cdGxldCBjdXN0b21VbmRlcmxpbmVDb2xvcjogUkdCQSB8IHN0cmluZyB8IHVuZGVmaW5lZDtcclxuXHRsZXQgY29sb3JzSW52ZXJ0ZWQ6IGJvb2xlYW4gPSBmYWxzZTtcclxuXHRsZXQgY3VycmVudFBvczogbnVtYmVyID0gMDtcclxuXHRsZXQgYnVmZmVyOiBzdHJpbmcgPSAnJztcclxuXHJcblx0d2hpbGUgKGN1cnJlbnRQb3MgPCB0ZXh0TGVuZ3RoKSB7XHJcblxyXG5cdFx0bGV0IHNlcXVlbmNlRm91bmQ6IGJvb2xlYW4gPSBmYWxzZTtcclxuXHJcblx0XHQvLyBQb3RlbnRpYWxseSBhbiBBTlNJIGVzY2FwZSBzZXF1ZW5jZS5cclxuXHRcdC8vIFNlZSBodHRwczovL3d3dy5hc2NpaXRhYmxlLmNvbS9hbnNpLWVzY2FwZS1zZXF1ZW5jZXMucGhwICYgaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvQU5TSV9lc2NhcGVfY29kZVxyXG5cdFx0aWYgKHRleHQuY2hhckNvZGVBdChjdXJyZW50UG9zKSA9PT0gMjcgJiYgdGV4dC5jaGFyQXQoY3VycmVudFBvcyArIDEpID09PSAnWycpIHtcclxuXHJcblx0XHRcdGNvbnN0IHN0YXJ0UG9zOiBudW1iZXIgPSBjdXJyZW50UG9zO1xyXG5cdFx0XHRjdXJyZW50UG9zICs9IDI7IC8vIElnbm9yZSAnRXNjWycgYXMgaXQncyBpbiBldmVyeSBzZXF1ZW5jZS5cclxuXHJcblx0XHRcdGxldCBhbnNpU2VxdWVuY2U6IHN0cmluZyA9ICcnO1xyXG5cclxuXHRcdFx0d2hpbGUgKGN1cnJlbnRQb3MgPCB0ZXh0TGVuZ3RoKSB7XHJcblx0XHRcdFx0Y29uc3QgY2hhcjogc3RyaW5nID0gdGV4dC5jaGFyQXQoY3VycmVudFBvcyk7XHJcblx0XHRcdFx0YW5zaVNlcXVlbmNlICs9IGNoYXI7XHJcblxyXG5cdFx0XHRcdGN1cnJlbnRQb3MrKztcclxuXHJcblx0XHRcdFx0Ly8gTG9vayBmb3IgYSBrbm93biBzZXF1ZW5jZSB0ZXJtaW5hdGluZyBjaGFyYWN0ZXIuXHJcblx0XHRcdFx0aWYgKGNoYXIubWF0Y2goL15bQUJDREhJSktmaG1wc3VdJC8pKSB7XHJcblx0XHRcdFx0XHRzZXF1ZW5jZUZvdW5kID0gdHJ1ZTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGlmIChzZXF1ZW5jZUZvdW5kKSB7XHJcblxyXG5cdFx0XHRcdC8vIEZsdXNoIGJ1ZmZlciB3aXRoIHByZXZpb3VzIHN0eWxlcy5cclxuXHRcdFx0XHRhcHBlbmRTdHlsaXplZFN0cmluZ1RvQ29udGFpbmVyKHJvb3QsIGJ1ZmZlciwgbGlua09wdGlvbnMsIHN0eWxlTmFtZXMsIGN1c3RvbUZnQ29sb3IsIGN1c3RvbUJnQ29sb3IsIGN1c3RvbVVuZGVybGluZUNvbG9yKTtcclxuXHJcblx0XHRcdFx0YnVmZmVyID0gJyc7XHJcblxyXG5cdFx0XHRcdC8qXHJcblx0XHRcdFx0ICogQ2VydGFpbiByYW5nZXMgdGhhdCBhcmUgbWF0Y2hlZCBoZXJlIGRvIG5vdCBjb250YWluIHJlYWwgZ3JhcGhpY3MgcmVuZGl0aW9uIHNlcXVlbmNlcy4gRm9yXHJcblx0XHRcdFx0ICogdGhlIHNha2Ugb2YgaGF2aW5nIGEgc2ltcGxlciBleHByZXNzaW9uLCB0aGV5IGhhdmUgYmVlbiBpbmNsdWRlZCBhbnl3YXkuXHJcblx0XHRcdFx0ICovXHJcblx0XHRcdFx0aWYgKGFuc2lTZXF1ZW5jZS5tYXRjaCgvXig/OlszNF1bMC04XXw5WzAtN118MTBbMC03XXxbMC05XXwyWzEtNSw3LTldfFszNF05fDVbOCw5XXwxWzAtOV0pKD86O1szNDldWzAtN118MTBbMC03XXxbMDEzXXxbMjQ1XXxbMzRdOSk/KD86O1swMTJdP1swLTldP1swLTldKSo7P20kLykpIHtcclxuXHJcblx0XHRcdFx0XHRjb25zdCBzdHlsZUNvZGVzOiBudW1iZXJbXSA9IGFuc2lTZXF1ZW5jZS5zbGljZSgwLCAtMSkgLy8gUmVtb3ZlIGZpbmFsICdtJyBjaGFyYWN0ZXIuXHJcblx0XHRcdFx0XHRcdC5zcGxpdCgnOycpXHRcdFx0XHRcdFx0XHRcdFx0XHQgICAvLyBTZXBhcmF0ZSBzdHlsZSBjb2Rlcy5cclxuXHRcdFx0XHRcdFx0LmZpbHRlcihlbGVtID0+IGVsZW0gIT09ICcnKVx0XHRcdCAgICAgICAgICAgLy8gRmlsdGVyIGVtcHR5IGVsZW1zIGFzICczNDttJyAtPiBbJzM0JywgJyddLlxyXG5cdFx0XHRcdFx0XHQubWFwKGVsZW0gPT4gcGFyc2VJbnQoZWxlbSwgMTApKTtcdFx0ICAgICAgICAgICAvLyBDb252ZXJ0IHRvIG51bWJlcnMuXHJcblxyXG5cdFx0XHRcdFx0aWYgKHN0eWxlQ29kZXNbMF0gPT09IDM4IHx8IHN0eWxlQ29kZXNbMF0gPT09IDQ4IHx8IHN0eWxlQ29kZXNbMF0gPT09IDU4KSB7XHJcblx0XHRcdFx0XHRcdC8vIEFkdmFuY2VkIGNvbG9yIGNvZGUgLSBjYW4ndCBiZSBjb21iaW5lZCB3aXRoIGZvcm1hdHRpbmcgY29kZXMgbGlrZSBzaW1wbGUgY29sb3JzIGNhblxyXG5cdFx0XHRcdFx0XHQvLyBJZ25vcmVzIGludmFsaWQgY29sb3JzIGFuZCBhZGRpdGlvbmFsIGluZm8gYmV5b25kIHdoYXQgaXMgbmVjZXNzYXJ5XHJcblx0XHRcdFx0XHRcdGNvbnN0IGNvbG9yVHlwZSA9IChzdHlsZUNvZGVzWzBdID09PSAzOCkgPyAnZm9yZWdyb3VuZCcgOiAoKHN0eWxlQ29kZXNbMF0gPT09IDQ4KSA/ICdiYWNrZ3JvdW5kJyA6ICd1bmRlcmxpbmUnKTtcclxuXHJcblx0XHRcdFx0XHRcdGlmIChzdHlsZUNvZGVzWzFdID09PSA1KSB7XHJcblx0XHRcdFx0XHRcdFx0c2V0OEJpdENvbG9yKHN0eWxlQ29kZXMsIGNvbG9yVHlwZSk7XHJcblx0XHRcdFx0XHRcdH0gZWxzZSBpZiAoc3R5bGVDb2Rlc1sxXSA9PT0gMikge1xyXG5cdFx0XHRcdFx0XHRcdHNldDI0Qml0Q29sb3Ioc3R5bGVDb2RlcywgY29sb3JUeXBlKTtcclxuXHRcdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0fSBlbHNlIHtcclxuXHRcdFx0XHRcdFx0c2V0QmFzaWNGb3JtYXR0ZXJzKHN0eWxlQ29kZXMpO1xyXG5cdFx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHR9IGVsc2Uge1xyXG5cdFx0XHRcdFx0Ly8gVW5zdXBwb3J0ZWQgc2VxdWVuY2Ugc28gc2ltcGx5IGhpZGUgaXQuXHJcblx0XHRcdFx0fVxyXG5cclxuXHRcdFx0fSBlbHNlIHtcclxuXHRcdFx0XHRjdXJyZW50UG9zID0gc3RhcnRQb3M7XHJcblx0XHRcdH1cclxuXHRcdH1cclxuXHJcblx0XHRpZiAoc2VxdWVuY2VGb3VuZCA9PT0gZmFsc2UpIHtcclxuXHRcdFx0YnVmZmVyICs9IHRleHQuY2hhckF0KGN1cnJlbnRQb3MpO1xyXG5cdFx0XHRjdXJyZW50UG9zKys7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHQvLyBGbHVzaCByZW1haW5pbmcgdGV4dCBidWZmZXIgaWYgbm90IGVtcHR5LlxyXG5cdGlmIChidWZmZXIpIHtcclxuXHRcdGFwcGVuZFN0eWxpemVkU3RyaW5nVG9Db250YWluZXIocm9vdCwgYnVmZmVyLCBsaW5rT3B0aW9ucywgc3R5bGVOYW1lcywgY3VzdG9tRmdDb2xvciwgY3VzdG9tQmdDb2xvciwgY3VzdG9tVW5kZXJsaW5lQ29sb3IpO1xyXG5cdH1cclxuXHJcblx0cmV0dXJuIHJvb3Q7XHJcblxyXG5cdC8qKlxyXG5cdCAqIENoYW5nZSB0aGUgZm9yZWdyb3VuZCBvciBiYWNrZ3JvdW5kIGNvbG9yIGJ5IGNsZWFyaW5nIHRoZSBjdXJyZW50IGNvbG9yXHJcblx0ICogYW5kIGFkZGluZyB0aGUgbmV3IG9uZS5cclxuXHQgKiBAcGFyYW0gY29sb3JUeXBlIElmIGAnZm9yZWdyb3VuZCdgLCB3aWxsIGNoYW5nZSB0aGUgZm9yZWdyb3VuZCBjb2xvciwgaWZcclxuXHQgKiBcdGAnYmFja2dyb3VuZCdgLCB3aWxsIGNoYW5nZSB0aGUgYmFja2dyb3VuZCBjb2xvciwgYW5kIGlmIGAndW5kZXJsaW5lJ2BcclxuXHQgKiB3aWxsIHNldCB0aGUgdW5kZXJsaW5lIGNvbG9yLlxyXG5cdCAqIEBwYXJhbSBjb2xvciBDb2xvciB0byBjaGFuZ2UgdG8uIElmIGB1bmRlZmluZWRgIG9yIG5vdCBwcm92aWRlZCxcclxuXHQgKiB3aWxsIGNsZWFyIGN1cnJlbnQgY29sb3Igd2l0aG91dCBhZGRpbmcgYSBuZXcgb25lLlxyXG5cdCAqL1xyXG5cdGZ1bmN0aW9uIGNoYW5nZUNvbG9yKGNvbG9yVHlwZTogJ2ZvcmVncm91bmQnIHwgJ2JhY2tncm91bmQnIHwgJ3VuZGVybGluZScsIGNvbG9yPzogUkdCQSB8IHN0cmluZyB8IHVuZGVmaW5lZCk6IHZvaWQge1xyXG5cdFx0aWYgKGNvbG9yVHlwZSA9PT0gJ2ZvcmVncm91bmQnKSB7XHJcblx0XHRcdGN1c3RvbUZnQ29sb3IgPSBjb2xvcjtcclxuXHRcdH0gZWxzZSBpZiAoY29sb3JUeXBlID09PSAnYmFja2dyb3VuZCcpIHtcclxuXHRcdFx0Y3VzdG9tQmdDb2xvciA9IGNvbG9yO1xyXG5cdFx0fSBlbHNlIGlmIChjb2xvclR5cGUgPT09ICd1bmRlcmxpbmUnKSB7XHJcblx0XHRcdGN1c3RvbVVuZGVybGluZUNvbG9yID0gY29sb3I7XHJcblx0XHR9XHJcblx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLSR7Y29sb3JUeXBlfS1jb2xvcmVkYCk7XHJcblx0XHRpZiAoY29sb3IgIT09IHVuZGVmaW5lZCkge1xyXG5cdFx0XHRzdHlsZU5hbWVzLnB1c2goYGNvZGUtJHtjb2xvclR5cGV9LWNvbG9yZWRgKTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIFN3YXAgZm9yZWdyb3VuZCBhbmQgYmFja2dyb3VuZCBjb2xvcnMuICBVc2VkIGZvciBjb2xvciBpbnZlcnNpb24uICBDYWxsZXIgc2hvdWxkIGNoZWNrXHJcblx0ICogW10gZmxhZyB0byBtYWtlIHN1cmUgaXQgaXMgYXBwcm9wcmlhdGUgdG8gdHVybiBPTiBvciBPRkYgKGlmIGl0IGlzIGFscmVhZHkgaW52ZXJ0ZWQgZG9uJ3QgY2FsbFxyXG5cdCAqL1xyXG5cdGZ1bmN0aW9uIHJldmVyc2VGb3JlZ3JvdW5kQW5kQmFja2dyb3VuZENvbG9ycygpOiB2b2lkIHtcclxuXHRcdGNvbnN0IG9sZEZnQ29sb3I6IFJHQkEgfCBzdHJpbmcgfCB1bmRlZmluZWQgPSBjdXN0b21GZ0NvbG9yO1xyXG5cdFx0Y2hhbmdlQ29sb3IoJ2ZvcmVncm91bmQnLCBjdXN0b21CZ0NvbG9yKTtcclxuXHRcdGNoYW5nZUNvbG9yKCdiYWNrZ3JvdW5kJywgb2xkRmdDb2xvcik7XHJcblx0fVxyXG5cclxuXHQvKipcclxuXHQgKiBDYWxjdWxhdGUgYW5kIHNldCBiYXNpYyBBTlNJIGZvcm1hdHRpbmcuIFN1cHBvcnRzIE9OL09GRiBvZiBib2xkLCBpdGFsaWMsIHVuZGVybGluZSxcclxuXHQgKiBkb3VibGUgdW5kZXJsaW5lLCAgY3Jvc3NlZC1vdXQvc3RyaWtldGhyb3VnaCwgb3ZlcmxpbmUsIGRpbSwgYmxpbmssIHJhcGlkIGJsaW5rLFxyXG5cdCAqIHJldmVyc2UvaW52ZXJ0IHZpZGVvLCBoaWRkZW4sIHN1cGVyc2NyaXB0LCBzdWJzY3JpcHQgYW5kIGFsdGVybmF0ZSBmb250IGNvZGVzLFxyXG5cdCAqIGNsZWFyaW5nL3Jlc2V0dGluZyBvZiBmb3JlZ3JvdW5kLCBiYWNrZ3JvdW5kIGFuZCB1bmRlcmxpbmUgY29sb3JzLFxyXG5cdCAqIHNldHRpbmcgbm9ybWFsIGZvcmVncm91bmQgYW5kIGJhY2tncm91bmQgY29sb3JzLCBhbmQgYnJpZ2h0IGZvcmVncm91bmQgYW5kXHJcblx0ICogYmFja2dyb3VuZCBjb2xvcnMuIE5vdCB0byBiZSB1c2VkIGZvciBjb2RlcyBjb250YWluaW5nIGFkdmFuY2VkIGNvbG9ycy5cclxuXHQgKiBXaWxsIGlnbm9yZSBpbnZhbGlkIGNvZGVzLlxyXG5cdCAqIEBwYXJhbSBzdHlsZUNvZGVzIEFycmF5IG9mIEFOU0kgYmFzaWMgc3R5bGluZyBudW1iZXJzLCB3aGljaCB3aWxsIGJlXHJcblx0ICogYXBwbGllZCBpbiBvcmRlci4gTmV3IGNvbG9ycyBhbmQgYmFja2dyb3VuZHMgY2xlYXIgb2xkIG9uZXM7IG5ldyBmb3JtYXR0aW5nXHJcblx0ICogZG9lcyBub3QuXHJcblx0ICogQHNlZSB7QGxpbmsgaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvQU5TSV9lc2NhcGVfY29kZSNTR1IgfVxyXG5cdCAqL1xyXG5cdGZ1bmN0aW9uIHNldEJhc2ljRm9ybWF0dGVycyhzdHlsZUNvZGVzOiBudW1iZXJbXSk6IHZvaWQge1xyXG5cdFx0Zm9yIChjb25zdCBjb2RlIG9mIHN0eWxlQ29kZXMpIHtcclxuXHRcdFx0c3dpdGNoIChjb2RlKSB7XHJcblx0XHRcdFx0Y2FzZSAwOiB7ICAvLyByZXNldCAoZXZlcnl0aGluZylcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBbXTtcclxuXHRcdFx0XHRcdGN1c3RvbUZnQ29sb3IgPSB1bmRlZmluZWQ7XHJcblx0XHRcdFx0XHRjdXN0b21CZ0NvbG9yID0gdW5kZWZpbmVkO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgMTogeyAvLyBib2xkXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLWJvbGRgKTtcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMucHVzaCgnY29kZS1ib2xkJyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAyOiB7IC8vIGRpbVxyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcyA9IHN0eWxlTmFtZXMuZmlsdGVyKHN0eWxlID0+IHN0eWxlICE9PSBgY29kZS1kaW1gKTtcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMucHVzaCgnY29kZS1kaW0nKTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDM6IHsgLy8gaXRhbGljXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLWl0YWxpY2ApO1xyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcy5wdXNoKCdjb2RlLWl0YWxpYycpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgNDogeyAvLyB1bmRlcmxpbmVcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXVuZGVybGluZWAgJiYgc3R5bGUgIT09IGBjb2RlLWRvdWJsZS11bmRlcmxpbmVgKSk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goJ2NvZGUtdW5kZXJsaW5lJyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA1OiB7IC8vIGJsaW5rXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLWJsaW5rYCk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goJ2NvZGUtYmxpbmsnKTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDY6IHsgLy8gcmFwaWQgYmxpbmtcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiBzdHlsZSAhPT0gYGNvZGUtcmFwaWQtYmxpbmtgKTtcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMucHVzaCgnY29kZS1yYXBpZC1ibGluaycpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgNzogeyAvLyBpbnZlcnQgZm9yZWdyb3VuZCBhbmQgYmFja2dyb3VuZFxyXG5cdFx0XHRcdFx0aWYgKCFjb2xvcnNJbnZlcnRlZCkge1xyXG5cdFx0XHRcdFx0XHRjb2xvcnNJbnZlcnRlZCA9IHRydWU7XHJcblx0XHRcdFx0XHRcdHJldmVyc2VGb3JlZ3JvdW5kQW5kQmFja2dyb3VuZENvbG9ycygpO1xyXG5cdFx0XHRcdFx0fVxyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgODogeyAvLyBoaWRkZW5cclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiBzdHlsZSAhPT0gYGNvZGUtaGlkZGVuYCk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goJ2NvZGUtaGlkZGVuJyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA5OiB7IC8vIHN0cmlrZS10aHJvdWdoL2Nyb3NzZWQtb3V0XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLXN0cmlrZS10aHJvdWdoYCk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goJ2NvZGUtc3RyaWtlLXRocm91Z2gnKTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDEwOiB7IC8vIG5vcm1hbCBkZWZhdWx0IGZvbnRcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAhc3R5bGUuc3RhcnRzV2l0aCgnY29kZS1mb250JykpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgMTE6IGNhc2UgMTI6IGNhc2UgMTM6IGNhc2UgMTQ6IGNhc2UgMTU6IGNhc2UgMTY6IGNhc2UgMTc6IGNhc2UgMTg6IGNhc2UgMTk6IGNhc2UgMjA6IHsgLy8gZm9udCBjb2RlcyAoYW5kIDIwIGlzICdibGFja2xldHRlcicgZm9udCBjb2RlKVxyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcyA9IHN0eWxlTmFtZXMuZmlsdGVyKHN0eWxlID0+ICFzdHlsZS5zdGFydHNXaXRoKCdjb2RlLWZvbnQnKSk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goYGNvZGUtZm9udC0ke2NvZGUgLSAxMH1gKTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDIxOiB7IC8vIGRvdWJsZSB1bmRlcmxpbmVcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXVuZGVybGluZWAgJiYgc3R5bGUgIT09IGBjb2RlLWRvdWJsZS11bmRlcmxpbmVgKSk7XHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzLnB1c2goJ2NvZGUtZG91YmxlLXVuZGVybGluZScpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgMjI6IHsgLy8gbm9ybWFsIGludGVuc2l0eSAoYm9sZCBvZmYgYW5kIGRpbSBvZmYpXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gKHN0eWxlICE9PSBgY29kZS1ib2xkYCAmJiBzdHlsZSAhPT0gYGNvZGUtZGltYCkpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgMjM6IHsgLy8gTmVpdGhlciBpdGFsaWMgb3IgYmxhY2tsZXR0ZXIgKGZvbnQgMTApXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gKHN0eWxlICE9PSBgY29kZS1pdGFsaWNgICYmIHN0eWxlICE9PSBgY29kZS1mb250LTEwYCkpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgMjQ6IHsgLy8gbm90IHVuZGVybGluZWQgKE5laXRoZXIgc2luZ2x5IG5vciBkb3VibHkgdW5kZXJsaW5lZClcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXVuZGVybGluZWAgJiYgc3R5bGUgIT09IGBjb2RlLWRvdWJsZS11bmRlcmxpbmVgKSk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAyNTogeyAvLyBub3QgYmxpbmtpbmdcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLWJsaW5rYCAmJiBzdHlsZSAhPT0gYGNvZGUtcmFwaWQtYmxpbmtgKSk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAyNzogeyAvLyBub3QgcmV2ZXJzZWQvaW52ZXJ0ZWRcclxuXHRcdFx0XHRcdGlmIChjb2xvcnNJbnZlcnRlZCkge1xyXG5cdFx0XHRcdFx0XHRjb2xvcnNJbnZlcnRlZCA9IGZhbHNlO1xyXG5cdFx0XHRcdFx0XHRyZXZlcnNlRm9yZWdyb3VuZEFuZEJhY2tncm91bmRDb2xvcnMoKTtcclxuXHRcdFx0XHRcdH1cclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDI4OiB7IC8vIG5vdCBoaWRkZW4gKHJldmVhbClcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiBzdHlsZSAhPT0gYGNvZGUtaGlkZGVuYCk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAyOTogeyAvLyBub3QgY3Jvc3NlZC1vdXRcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiBzdHlsZSAhPT0gYGNvZGUtc3RyaWtlLXRocm91Z2hgKTtcclxuXHRcdFx0XHRcdGJyZWFrO1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRjYXNlIDUzOiB7IC8vIG92ZXJsaW5lZFxyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcyA9IHN0eWxlTmFtZXMuZmlsdGVyKHN0eWxlID0+IHN0eWxlICE9PSBgY29kZS1vdmVybGluZWApO1xyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcy5wdXNoKCdjb2RlLW92ZXJsaW5lJyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA1NTogeyAvLyBub3Qgb3ZlcmxpbmVkXHJcblx0XHRcdFx0XHRzdHlsZU5hbWVzID0gc3R5bGVOYW1lcy5maWx0ZXIoc3R5bGUgPT4gc3R5bGUgIT09IGBjb2RlLW92ZXJsaW5lYCk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSAzOTogeyAgLy8gZGVmYXVsdCBmb3JlZ3JvdW5kIGNvbG9yXHJcblx0XHRcdFx0XHRjaGFuZ2VDb2xvcignZm9yZWdyb3VuZCcsIHVuZGVmaW5lZCk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA0OTogeyAgLy8gZGVmYXVsdCBiYWNrZ3JvdW5kIGNvbG9yXHJcblx0XHRcdFx0XHRjaGFuZ2VDb2xvcignYmFja2dyb3VuZCcsIHVuZGVmaW5lZCk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA1OTogeyAgLy8gZGVmYXVsdCB1bmRlcmxpbmUgY29sb3JcclxuXHRcdFx0XHRcdGNoYW5nZUNvbG9yKCd1bmRlcmxpbmUnLCB1bmRlZmluZWQpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgNzM6IHsgLy8gc3VwZXJzY3JpcHRcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXN1cGVyc2NyaXB0YCAmJiBzdHlsZSAhPT0gYGNvZGUtc3Vic2NyaXB0YCkpO1xyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcy5wdXNoKCdjb2RlLXN1cGVyc2NyaXB0Jyk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdFx0Y2FzZSA3NDogeyAvLyBzdWJzY3JpcHRcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXN1cGVyc2NyaXB0YCAmJiBzdHlsZSAhPT0gYGNvZGUtc3Vic2NyaXB0YCkpO1xyXG5cdFx0XHRcdFx0c3R5bGVOYW1lcy5wdXNoKCdjb2RlLXN1YnNjcmlwdCcpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGNhc2UgNzU6IHsgLy8gbmVpdGhlciBzdXBlcnNjcmlwdCBvciBzdWJzY3JpcHRcclxuXHRcdFx0XHRcdHN0eWxlTmFtZXMgPSBzdHlsZU5hbWVzLmZpbHRlcihzdHlsZSA9PiAoc3R5bGUgIT09IGBjb2RlLXN1cGVyc2NyaXB0YCAmJiBzdHlsZSAhPT0gYGNvZGUtc3Vic2NyaXB0YCkpO1xyXG5cdFx0XHRcdFx0YnJlYWs7XHJcblx0XHRcdFx0fVxyXG5cdFx0XHRcdGRlZmF1bHQ6IHtcclxuXHRcdFx0XHRcdHNldEJhc2ljQ29sb3IoY29kZSk7XHJcblx0XHRcdFx0XHRicmVhaztcclxuXHRcdFx0XHR9XHJcblx0XHRcdH1cclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIENhbGN1bGF0ZSBhbmQgc2V0IHN0eWxpbmcgZm9yIGNvbXBsaWNhdGVkIDI0LWJpdCBBTlNJIGNvbG9yIGNvZGVzLlxyXG5cdCAqIEBwYXJhbSBzdHlsZUNvZGVzIEZ1bGwgbGlzdCBvZiBpbnRlZ2VyIGNvZGVzIHRoYXQgbWFrZSB1cCB0aGUgZnVsbCBBTlNJXHJcblx0ICogc2VxdWVuY2UsIGluY2x1ZGluZyB0aGUgdHdvIGRlZmluaW5nIGNvZGVzIGFuZCB0aGUgdGhyZWUgUkdCIGNvZGVzLlxyXG5cdCAqIEBwYXJhbSBjb2xvclR5cGUgSWYgYCdmb3JlZ3JvdW5kJ2AsIHdpbGwgc2V0IGZvcmVncm91bmQgY29sb3IsIGlmXHJcblx0ICogYCdiYWNrZ3JvdW5kJ2AsIHdpbGwgc2V0IGJhY2tncm91bmQgY29sb3IsIGFuZCBpZiBpdCBpcyBgJ3VuZGVybGluZSdgXHJcblx0ICogd2lsbCBzZXQgdGhlIHVuZGVybGluZSBjb2xvci5cclxuXHQgKiBAc2VlIHtAbGluayBodHRwczovL2VuLndpa2lwZWRpYS5vcmcvd2lraS9BTlNJX2VzY2FwZV9jb2RlIzI0LWJpdCB9XHJcblx0ICovXHJcblx0ZnVuY3Rpb24gc2V0MjRCaXRDb2xvcihzdHlsZUNvZGVzOiBudW1iZXJbXSwgY29sb3JUeXBlOiAnZm9yZWdyb3VuZCcgfCAnYmFja2dyb3VuZCcgfCAndW5kZXJsaW5lJyk6IHZvaWQge1xyXG5cdFx0aWYgKHN0eWxlQ29kZXMubGVuZ3RoID49IDUgJiZcclxuXHRcdFx0c3R5bGVDb2Rlc1syXSA+PSAwICYmIHN0eWxlQ29kZXNbMl0gPD0gMjU1ICYmXHJcblx0XHRcdHN0eWxlQ29kZXNbM10gPj0gMCAmJiBzdHlsZUNvZGVzWzNdIDw9IDI1NSAmJlxyXG5cdFx0XHRzdHlsZUNvZGVzWzRdID49IDAgJiYgc3R5bGVDb2Rlc1s0XSA8PSAyNTUpIHtcclxuXHRcdFx0Y29uc3QgY3VzdG9tQ29sb3IgPSBuZXcgUkdCQShzdHlsZUNvZGVzWzJdLCBzdHlsZUNvZGVzWzNdLCBzdHlsZUNvZGVzWzRdKTtcclxuXHRcdFx0Y2hhbmdlQ29sb3IoY29sb3JUeXBlLCBjdXN0b21Db2xvcik7XHJcblx0XHR9XHJcblx0fVxyXG5cclxuXHQvKipcclxuXHQgKiBDYWxjdWxhdGUgYW5kIHNldCBzdHlsaW5nIGZvciBhZHZhbmNlZCA4LWJpdCBBTlNJIGNvbG9yIGNvZGVzLlxyXG5cdCAqIEBwYXJhbSBzdHlsZUNvZGVzIEZ1bGwgbGlzdCBvZiBpbnRlZ2VyIGNvZGVzIHRoYXQgbWFrZSB1cCB0aGUgQU5TSVxyXG5cdCAqIHNlcXVlbmNlLCBpbmNsdWRpbmcgdGhlIHR3byBkZWZpbmluZyBjb2RlcyBhbmQgdGhlIG9uZSBjb2xvciBjb2RlLlxyXG5cdCAqIEBwYXJhbSBjb2xvclR5cGUgSWYgYCdmb3JlZ3JvdW5kJ2AsIHdpbGwgc2V0IGZvcmVncm91bmQgY29sb3IsIGlmXHJcblx0ICogYCdiYWNrZ3JvdW5kJ2AsIHdpbGwgc2V0IGJhY2tncm91bmQgY29sb3IgYW5kIGlmIGl0IGlzIGAndW5kZXJsaW5lJ2BcclxuXHQgKiB3aWxsIHNldCB0aGUgdW5kZXJsaW5lIGNvbG9yLlxyXG5cdCAqIEBzZWUge0BsaW5rIGh0dHBzOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL0FOU0lfZXNjYXBlX2NvZGUjOC1iaXQgfVxyXG5cdCAqL1xyXG5cdGZ1bmN0aW9uIHNldDhCaXRDb2xvcihzdHlsZUNvZGVzOiBudW1iZXJbXSwgY29sb3JUeXBlOiAnZm9yZWdyb3VuZCcgfCAnYmFja2dyb3VuZCcgfCAndW5kZXJsaW5lJyk6IHZvaWQge1xyXG5cdFx0bGV0IGNvbG9yTnVtYmVyID0gc3R5bGVDb2Rlc1syXTtcclxuXHRcdGNvbnN0IGNvbG9yID0gY2FsY0FOU0k4Yml0Q29sb3IoY29sb3JOdW1iZXIpO1xyXG5cclxuXHRcdGlmIChjb2xvcikge1xyXG5cdFx0XHRjaGFuZ2VDb2xvcihjb2xvclR5cGUsIGNvbG9yKTtcclxuXHRcdH0gZWxzZSBpZiAoY29sb3JOdW1iZXIgPj0gMCAmJiBjb2xvck51bWJlciA8PSAxNSkge1xyXG5cdFx0XHRpZiAoY29sb3JUeXBlID09PSAndW5kZXJsaW5lJykge1xyXG5cdFx0XHRcdC8vIGZvciB1bmRlcmxpbmUgY29sb3JzIHdlIGp1c3QgZGVjb2RlIHRoZSAwLTE1IGNvbG9yIG51bWJlciB0byB0aGVtZSBjb2xvciwgc2V0IGFuZCByZXR1cm5cclxuXHRcdFx0XHRjaGFuZ2VDb2xvcihjb2xvclR5cGUsIGFuc2lDb2xvcklkZW50aWZpZXJzW2NvbG9yTnVtYmVyXS5jb2xvclZhbHVlKTtcclxuXHRcdFx0XHRyZXR1cm47XHJcblx0XHRcdH1cclxuXHRcdFx0Ly8gTmVlZCB0byBtYXAgdG8gb25lIG9mIHRoZSBmb3VyIGJhc2ljIGNvbG9yIHJhbmdlcyAoMzAtMzcsIDkwLTk3LCA0MC00NywgMTAwLTEwNylcclxuXHRcdFx0Y29sb3JOdW1iZXIgKz0gMzA7XHJcblx0XHRcdGlmIChjb2xvck51bWJlciA+PSAzOCkge1xyXG5cdFx0XHRcdC8vIEJyaWdodCBjb2xvcnNcclxuXHRcdFx0XHRjb2xvck51bWJlciArPSA1MjtcclxuXHRcdFx0fVxyXG5cdFx0XHRpZiAoY29sb3JUeXBlID09PSAnYmFja2dyb3VuZCcpIHtcclxuXHRcdFx0XHRjb2xvck51bWJlciArPSAxMDtcclxuXHRcdFx0fVxyXG5cdFx0XHRzZXRCYXNpY0NvbG9yKGNvbG9yTnVtYmVyKTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIENhbGN1bGF0ZSBhbmQgc2V0IHN0eWxpbmcgZm9yIGJhc2ljIGJyaWdodCBhbmQgZGFyayBBTlNJIGNvbG9yIGNvZGVzLiBVc2VzXHJcblx0ICogdGhlbWUgY29sb3JzIGlmIGF2YWlsYWJsZS4gQXV0b21hdGljYWxseSBkaXN0aW5ndWlzaGVzIGJldHdlZW4gZm9yZWdyb3VuZFxyXG5cdCAqIGFuZCBiYWNrZ3JvdW5kIGNvbG9yczsgZG9lcyBub3Qgc3VwcG9ydCBjb2xvci1jbGVhcmluZyBjb2RlcyAzOSBhbmQgNDkuXHJcblx0ICogQHBhcmFtIHN0eWxlQ29kZSBJbnRlZ2VyIGNvbG9yIGNvZGUgb24gb25lIG9mIHRoZSBmb2xsb3dpbmcgcmFuZ2VzOlxyXG5cdCAqIFszMC0zNywgOTAtOTcsIDQwLTQ3LCAxMDAtMTA3XS4gSWYgbm90IG9uIG9uZSBvZiB0aGVzZSByYW5nZXMsIHdpbGwgZG9cclxuXHQgKiBub3RoaW5nLlxyXG5cdCAqL1xyXG5cdGZ1bmN0aW9uIHNldEJhc2ljQ29sb3Ioc3R5bGVDb2RlOiBudW1iZXIpOiB2b2lkIHtcclxuXHRcdC8vIGNvbnN0IHRoZW1lID0gdGhlbWVTZXJ2aWNlLmdldENvbG9yVGhlbWUoKTtcclxuXHRcdGxldCBjb2xvclR5cGU6ICdmb3JlZ3JvdW5kJyB8ICdiYWNrZ3JvdW5kJyB8IHVuZGVmaW5lZDtcclxuXHRcdGxldCBjb2xvckluZGV4OiBudW1iZXIgfCB1bmRlZmluZWQ7XHJcblxyXG5cdFx0aWYgKHN0eWxlQ29kZSA+PSAzMCAmJiBzdHlsZUNvZGUgPD0gMzcpIHtcclxuXHRcdFx0Y29sb3JJbmRleCA9IHN0eWxlQ29kZSAtIDMwO1xyXG5cdFx0XHRjb2xvclR5cGUgPSAnZm9yZWdyb3VuZCc7XHJcblx0XHR9IGVsc2UgaWYgKHN0eWxlQ29kZSA+PSA5MCAmJiBzdHlsZUNvZGUgPD0gOTcpIHtcclxuXHRcdFx0Y29sb3JJbmRleCA9IChzdHlsZUNvZGUgLSA5MCkgKyA4OyAvLyBIaWdoLWludGVuc2l0eSAoYnJpZ2h0KVxyXG5cdFx0XHRjb2xvclR5cGUgPSAnZm9yZWdyb3VuZCc7XHJcblx0XHR9IGVsc2UgaWYgKHN0eWxlQ29kZSA+PSA0MCAmJiBzdHlsZUNvZGUgPD0gNDcpIHtcclxuXHRcdFx0Y29sb3JJbmRleCA9IHN0eWxlQ29kZSAtIDQwO1xyXG5cdFx0XHRjb2xvclR5cGUgPSAnYmFja2dyb3VuZCc7XHJcblx0XHR9IGVsc2UgaWYgKHN0eWxlQ29kZSA+PSAxMDAgJiYgc3R5bGVDb2RlIDw9IDEwNykge1xyXG5cdFx0XHRjb2xvckluZGV4ID0gKHN0eWxlQ29kZSAtIDEwMCkgKyA4OyAvLyBIaWdoLWludGVuc2l0eSAoYnJpZ2h0KVxyXG5cdFx0XHRjb2xvclR5cGUgPSAnYmFja2dyb3VuZCc7XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKGNvbG9ySW5kZXggIT09IHVuZGVmaW5lZCAmJiBjb2xvclR5cGUpIHtcclxuXHRcdFx0Y2hhbmdlQ29sb3IoY29sb3JUeXBlLCBhbnNpQ29sb3JJZGVudGlmaWVyc1tjb2xvckluZGV4XT8uY29sb3JWYWx1ZSk7XHJcblx0XHR9XHJcblx0fVxyXG59XHJcblxyXG5mdW5jdGlvbiBhcHBlbmRTdHlsaXplZFN0cmluZ1RvQ29udGFpbmVyKFxyXG5cdHJvb3Q6IEhUTUxFbGVtZW50LFxyXG5cdHN0cmluZ0NvbnRlbnQ6IHN0cmluZyxcclxuXHRsaW5rT3B0aW9uczogTGlua09wdGlvbnMsXHJcblx0Y3NzQ2xhc3Nlczogc3RyaW5nW10sXHJcblx0Y3VzdG9tVGV4dENvbG9yPzogUkdCQSB8IHN0cmluZyxcclxuXHRjdXN0b21CYWNrZ3JvdW5kQ29sb3I/OiBSR0JBIHwgc3RyaW5nLFxyXG5cdGN1c3RvbVVuZGVybGluZUNvbG9yPzogUkdCQSB8IHN0cmluZ1xyXG4pOiB2b2lkIHtcclxuXHRpZiAoIXJvb3QgfHwgIXN0cmluZ0NvbnRlbnQpIHtcclxuXHRcdHJldHVybjtcclxuXHR9XHJcblxyXG5cdGxldCBjb250YWluZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XHJcblxyXG5cdGlmIChjb250YWluZXIuY2hpbGRFbGVtZW50Q291bnQgPT09IDApIHtcclxuXHRcdC8vIHBsYWluIHRleHRcclxuXHRcdGNvbnRhaW5lciA9IGxpbmtpZnkoc3RyaW5nQ29udGVudCwgbGlua09wdGlvbnMsIHRydWUpO1xyXG5cdH1cclxuXHJcblx0Y29udGFpbmVyLmNsYXNzTmFtZSA9IGNzc0NsYXNzZXMuam9pbignICcpO1xyXG5cdGlmIChjdXN0b21UZXh0Q29sb3IpIHtcclxuXHRcdGNvbnRhaW5lci5zdHlsZS5jb2xvciA9IHR5cGVvZiBjdXN0b21UZXh0Q29sb3IgPT09ICdzdHJpbmcnID8gY3VzdG9tVGV4dENvbG9yIDogQ29sb3IuRm9ybWF0LkNTUy5mb3JtYXRSR0IobmV3IENvbG9yKGN1c3RvbVRleHRDb2xvcikpO1xyXG5cdH1cclxuXHRpZiAoY3VzdG9tQmFja2dyb3VuZENvbG9yKSB7XHJcblx0XHRjb250YWluZXIuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gdHlwZW9mIGN1c3RvbUJhY2tncm91bmRDb2xvciA9PT0gJ3N0cmluZycgPyBjdXN0b21CYWNrZ3JvdW5kQ29sb3IgOiBDb2xvci5Gb3JtYXQuQ1NTLmZvcm1hdFJHQihuZXcgQ29sb3IoY3VzdG9tQmFja2dyb3VuZENvbG9yKSk7XHJcblx0fVxyXG5cdGlmIChjdXN0b21VbmRlcmxpbmVDb2xvcikge1xyXG5cdFx0Y29udGFpbmVyLnN0eWxlLnRleHREZWNvcmF0aW9uQ29sb3IgPSB0eXBlb2YgY3VzdG9tVW5kZXJsaW5lQ29sb3IgPT09ICdzdHJpbmcnID8gY3VzdG9tVW5kZXJsaW5lQ29sb3IgOiBDb2xvci5Gb3JtYXQuQ1NTLmZvcm1hdFJHQihuZXcgQ29sb3IoY3VzdG9tVW5kZXJsaW5lQ29sb3IpKTtcclxuXHR9XHJcblx0cm9vdC5hcHBlbmRDaGlsZChjb250YWluZXIpO1xyXG59XHJcblxyXG4vKipcclxuICogQ2FsY3VsYXRlIHRoZSBjb2xvciBmcm9tIHRoZSBjb2xvciBzZXQgZGVmaW5lZCBpbiB0aGUgQU5TSSA4LWJpdCBzdGFuZGFyZC5cclxuICogU3RhbmRhcmQgYW5kIGhpZ2ggaW50ZW5zaXR5IGNvbG9ycyBhcmUgbm90IGRlZmluZWQgaW4gdGhlIHN0YW5kYXJkIGFzIHNwZWNpZmljXHJcbiAqIGNvbG9ycywgc28gdGhlc2UgYW5kIGludmFsaWQgY29sb3JzIHJldHVybiBgdW5kZWZpbmVkYC5cclxuICogQHNlZSB7QGxpbmsgaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvQU5TSV9lc2NhcGVfY29kZSM4LWJpdCB9IGZvciBpbmZvLlxyXG4gKiBAcGFyYW0gY29sb3JOdW1iZXIgVGhlIG51bWJlciAocmFuZ2luZyBmcm9tIDE2IHRvIDI1NSkgcmVmZXJyaW5nIHRvIHRoZSBjb2xvclxyXG4gKiBkZXNpcmVkLlxyXG4gKi9cclxuZXhwb3J0IGZ1bmN0aW9uIGNhbGNBTlNJOGJpdENvbG9yKGNvbG9yTnVtYmVyOiBudW1iZXIpOiBSR0JBIHwgdW5kZWZpbmVkIHtcclxuXHRpZiAoY29sb3JOdW1iZXIgJSAxICE9PSAwKSB7XHJcblx0XHQvLyBTaG91bGQgYmUgaW50ZWdlclxyXG5cdFx0cmV0dXJuO1xyXG5cdH0gaWYgKGNvbG9yTnVtYmVyID49IDE2ICYmIGNvbG9yTnVtYmVyIDw9IDIzMSkge1xyXG5cdFx0Ly8gQ29udmVydHMgdG8gb25lIG9mIDIxNiBSR0IgY29sb3JzXHJcblx0XHRjb2xvck51bWJlciAtPSAxNjtcclxuXHJcblx0XHRsZXQgYmx1ZTogbnVtYmVyID0gY29sb3JOdW1iZXIgJSA2O1xyXG5cdFx0Y29sb3JOdW1iZXIgPSAoY29sb3JOdW1iZXIgLSBibHVlKSAvIDY7XHJcblx0XHRsZXQgZ3JlZW46IG51bWJlciA9IGNvbG9yTnVtYmVyICUgNjtcclxuXHRcdGNvbG9yTnVtYmVyID0gKGNvbG9yTnVtYmVyIC0gZ3JlZW4pIC8gNjtcclxuXHRcdGxldCByZWQ6IG51bWJlciA9IGNvbG9yTnVtYmVyO1xyXG5cclxuXHRcdC8vIHJlZCwgZ3JlZW4sIGJsdWUgbm93IHJhbmdlIG9uIFswLCA1XSwgbmVlZCB0byBtYXAgdG8gWzAsMjU1XVxyXG5cdFx0Y29uc3QgY29udkZhY3RvcjogbnVtYmVyID0gMjU1IC8gNTtcclxuXHRcdGJsdWUgPSBNYXRoLnJvdW5kKGJsdWUgKiBjb252RmFjdG9yKTtcclxuXHRcdGdyZWVuID0gTWF0aC5yb3VuZChncmVlbiAqIGNvbnZGYWN0b3IpO1xyXG5cdFx0cmVkID0gTWF0aC5yb3VuZChyZWQgKiBjb252RmFjdG9yKTtcclxuXHJcblx0XHRyZXR1cm4gbmV3IFJHQkEocmVkLCBncmVlbiwgYmx1ZSk7XHJcblx0fSBlbHNlIGlmIChjb2xvck51bWJlciA+PSAyMzIgJiYgY29sb3JOdW1iZXIgPD0gMjU1KSB7XHJcblx0XHQvLyBDb252ZXJ0cyB0byBhIGdyYXlzY2FsZSB2YWx1ZVxyXG5cdFx0Y29sb3JOdW1iZXIgLT0gMjMyO1xyXG5cdFx0Y29uc3QgY29sb3JMZXZlbDogbnVtYmVyID0gTWF0aC5yb3VuZChjb2xvck51bWJlciAvIDIzICogMjU1KTtcclxuXHRcdHJldHVybiBuZXcgUkdCQShjb2xvckxldmVsLCBjb2xvckxldmVsLCBjb2xvckxldmVsKTtcclxuXHR9IGVsc2Uge1xyXG5cdFx0cmV0dXJuO1xyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFLQSxtQkFBNEI7QUFDNUIsc0JBQXFDO0FBQ3JDLHFCQUFxQztBQUc5QixTQUFTLGlCQUFpQixNQUFjLGFBQTJDO0FBRXpGLFFBQU0sT0FBd0IsU0FBUyxjQUFjLE1BQU07QUFDM0QsUUFBTSxhQUFxQixLQUFLO0FBRWhDLE1BQUksYUFBdUIsQ0FBQztBQUM1QixNQUFJO0FBQ0osTUFBSTtBQUNKLE1BQUk7QUFDSixNQUFJLGlCQUEwQjtBQUM5QixNQUFJLGFBQXFCO0FBQ3pCLE1BQUksU0FBaUI7QUFFckIsU0FBTyxhQUFhLFlBQVk7QUFFL0IsUUFBSSxnQkFBeUI7QUFJN0IsUUFBSSxLQUFLLFdBQVcsVUFBVSxNQUFNLE1BQU0sS0FBSyxPQUFPLGFBQWEsQ0FBQyxNQUFNLEtBQUs7QUFFOUUsWUFBTSxXQUFtQjtBQUN6QixvQkFBYztBQUVkLFVBQUksZUFBdUI7QUFFM0IsYUFBTyxhQUFhLFlBQVk7QUFDL0IsY0FBTSxPQUFlLEtBQUssT0FBTyxVQUFVO0FBQzNDLHdCQUFnQjtBQUVoQjtBQUdBLFlBQUksS0FBSyxNQUFNLG9CQUFvQixHQUFHO0FBQ3JDLDBCQUFnQjtBQUNoQjtBQUFBLFFBQ0Q7QUFBQSxNQUVEO0FBRUEsVUFBSSxlQUFlO0FBR2xCLHdDQUFnQyxNQUFNLFFBQVEsYUFBYSxZQUFZLGVBQWUsZUFBZSxvQkFBb0I7QUFFekgsaUJBQVM7QUFNVCxZQUFJLGFBQWEsTUFBTSx5SUFBeUksR0FBRztBQUVsSyxnQkFBTSxhQUF1QixhQUFhLE1BQU0sR0FBRyxFQUFFLEVBQ25ELE1BQU0sR0FBRyxFQUNULE9BQU8sVUFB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
