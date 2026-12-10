"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var color_exports = {};
__export(color_exports, {
  CharCode: () => CharCode,
  Color: () => Color,
  HSLA: () => HSLA,
  HSVA: () => HSVA,
  RGBA: () => RGBA
});
module.exports = __toCommonJS(color_exports);
var CharCode = /* @__PURE__ */ ((CharCode2) => {
  CharCode2[CharCode2["Null"] = 0] = "Null";
  CharCode2[CharCode2["Backspace"] = 8] = "Backspace";
  CharCode2[CharCode2["Tab"] = 9] = "Tab";
  CharCode2[CharCode2["LineFeed"] = 10] = "LineFeed";
  CharCode2[CharCode2["CarriageReturn"] = 13] = "CarriageReturn";
  CharCode2[CharCode2["Space"] = 32] = "Space";
  CharCode2[CharCode2["ExclamationMark"] = 33] = "ExclamationMark";
  CharCode2[CharCode2["DoubleQuote"] = 34] = "DoubleQuote";
  CharCode2[CharCode2["Hash"] = 35] = "Hash";
  CharCode2[CharCode2["DollarSign"] = 36] = "DollarSign";
  CharCode2[CharCode2["PercentSign"] = 37] = "PercentSign";
  CharCode2[CharCode2["Ampersand"] = 38] = "Ampersand";
  CharCode2[CharCode2["SingleQuote"] = 39] = "SingleQuote";
  CharCode2[CharCode2["OpenParen"] = 40] = "OpenParen";
  CharCode2[CharCode2["CloseParen"] = 41] = "CloseParen";
  CharCode2[CharCode2["Asterisk"] = 42] = "Asterisk";
  CharCode2[CharCode2["Plus"] = 43] = "Plus";
  CharCode2[CharCode2["Comma"] = 44] = "Comma";
  CharCode2[CharCode2["Dash"] = 45] = "Dash";
  CharCode2[CharCode2["Period"] = 46] = "Period";
  CharCode2[CharCode2["Slash"] = 47] = "Slash";
  CharCode2[CharCode2["Digit0"] = 48] = "Digit0";
  CharCode2[CharCode2["Digit1"] = 49] = "Digit1";
  CharCode2[CharCode2["Digit2"] = 50] = "Digit2";
  CharCode2[CharCode2["Digit3"] = 51] = "Digit3";
  CharCode2[CharCode2["Digit4"] = 52] = "Digit4";
  CharCode2[CharCode2["Digit5"] = 53] = "Digit5";
  CharCode2[CharCode2["Digit6"] = 54] = "Digit6";
  CharCode2[CharCode2["Digit7"] = 55] = "Digit7";
  CharCode2[CharCode2["Digit8"] = 56] = "Digit8";
  CharCode2[CharCode2["Digit9"] = 57] = "Digit9";
  CharCode2[CharCode2["Colon"] = 58] = "Colon";
  CharCode2[CharCode2["Semicolon"] = 59] = "Semicolon";
  CharCode2[CharCode2["LessThan"] = 60] = "LessThan";
  CharCode2[CharCode2["Equals"] = 61] = "Equals";
  CharCode2[CharCode2["GreaterThan"] = 62] = "GreaterThan";
  CharCode2[CharCode2["QuestionMark"] = 63] = "QuestionMark";
  CharCode2[CharCode2["AtSign"] = 64] = "AtSign";
  CharCode2[CharCode2["A"] = 65] = "A";
  CharCode2[CharCode2["B"] = 66] = "B";
  CharCode2[CharCode2["C"] = 67] = "C";
  CharCode2[CharCode2["D"] = 68] = "D";
  CharCode2[CharCode2["E"] = 69] = "E";
  CharCode2[CharCode2["F"] = 70] = "F";
  CharCode2[CharCode2["G"] = 71] = "G";
  CharCode2[CharCode2["H"] = 72] = "H";
  CharCode2[CharCode2["I"] = 73] = "I";
  CharCode2[CharCode2["J"] = 74] = "J";
  CharCode2[CharCode2["K"] = 75] = "K";
  CharCode2[CharCode2["L"] = 76] = "L";
  CharCode2[CharCode2["M"] = 77] = "M";
  CharCode2[CharCode2["N"] = 78] = "N";
  CharCode2[CharCode2["O"] = 79] = "O";
  CharCode2[CharCode2["P"] = 80] = "P";
  CharCode2[CharCode2["Q"] = 81] = "Q";
  CharCode2[CharCode2["R"] = 82] = "R";
  CharCode2[CharCode2["S"] = 83] = "S";
  CharCode2[CharCode2["T"] = 84] = "T";
  CharCode2[CharCode2["U"] = 85] = "U";
  CharCode2[CharCode2["V"] = 86] = "V";
  CharCode2[CharCode2["W"] = 87] = "W";
  CharCode2[CharCode2["X"] = 88] = "X";
  CharCode2[CharCode2["Y"] = 89] = "Y";
  CharCode2[CharCode2["Z"] = 90] = "Z";
  CharCode2[CharCode2["OpenSquareBracket"] = 91] = "OpenSquareBracket";
  CharCode2[CharCode2["Backslash"] = 92] = "Backslash";
  CharCode2[CharCode2["CloseSquareBracket"] = 93] = "CloseSquareBracket";
  CharCode2[CharCode2["Caret"] = 94] = "Caret";
  CharCode2[CharCode2["Underline"] = 95] = "Underline";
  CharCode2[CharCode2["BackTick"] = 96] = "BackTick";
  CharCode2[CharCode2["a"] = 97] = "a";
  CharCode2[CharCode2["b"] = 98] = "b";
  CharCode2[CharCode2["c"] = 99] = "c";
  CharCode2[CharCode2["d"] = 100] = "d";
  CharCode2[CharCode2["e"] = 101] = "e";
  CharCode2[CharCode2["f"] = 102] = "f";
  CharCode2[CharCode2["g"] = 103] = "g";
  CharCode2[CharCode2["h"] = 104] = "h";
  CharCode2[CharCode2["i"] = 105] = "i";
  CharCode2[CharCode2["j"] = 106] = "j";
  CharCode2[CharCode2["k"] = 107] = "k";
  CharCode2[CharCode2["l"] = 108] = "l";
  CharCode2[CharCode2["m"] = 109] = "m";
  CharCode2[CharCode2["n"] = 110] = "n";
  CharCode2[CharCode2["o"] = 111] = "o";
  CharCode2[CharCode2["p"] = 112] = "p";
  CharCode2[CharCode2["q"] = 113] = "q";
  CharCode2[CharCode2["r"] = 114] = "r";
  CharCode2[CharCode2["s"] = 115] = "s";
  CharCode2[CharCode2["t"] = 116] = "t";
  CharCode2[CharCode2["u"] = 117] = "u";
  CharCode2[CharCode2["v"] = 118] = "v";
  CharCode2[CharCode2["w"] = 119] = "w";
  CharCode2[CharCode2["x"] = 120] = "x";
  CharCode2[CharCode2["y"] = 121] = "y";
  CharCode2[CharCode2["z"] = 122] = "z";
  CharCode2[CharCode2["OpenCurlyBrace"] = 123] = "OpenCurlyBrace";
  CharCode2[CharCode2["Pipe"] = 124] = "Pipe";
  CharCode2[CharCode2["CloseCurlyBrace"] = 125] = "CloseCurlyBrace";
  CharCode2[CharCode2["Tilde"] = 126] = "Tilde";
  CharCode2[CharCode2["U_Combining_Grave_Accent"] = 768] = "U_Combining_Grave_Accent";
  CharCode2[CharCode2["U_Combining_Acute_Accent"] = 769] = "U_Combining_Acute_Accent";
  CharCode2[CharCode2["U_Combining_Circumflex_Accent"] = 770] = "U_Combining_Circumflex_Accent";
  CharCode2[CharCode2["U_Combining_Tilde"] = 771] = "U_Combining_Tilde";
  CharCode2[CharCode2["U_Combining_Macron"] = 772] = "U_Combining_Macron";
  CharCode2[CharCode2["U_Combining_Overline"] = 773] = "U_Combining_Overline";
  CharCode2[CharCode2["U_Combining_Breve"] = 774] = "U_Combining_Breve";
  CharCode2[CharCode2["U_Combining_Dot_Above"] = 775] = "U_Combining_Dot_Above";
  CharCode2[CharCode2["U_Combining_Diaeresis"] = 776] = "U_Combining_Diaeresis";
  CharCode2[CharCode2["U_Combining_Hook_Above"] = 777] = "U_Combining_Hook_Above";
  CharCode2[CharCode2["U_Combining_Ring_Above"] = 778] = "U_Combining_Ring_Above";
  CharCode2[CharCode2["U_Combining_Double_Acute_Accent"] = 779] = "U_Combining_Double_Acute_Accent";
  CharCode2[CharCode2["U_Combining_Caron"] = 780] = "U_Combining_Caron";
  CharCode2[CharCode2["U_Combining_Vertical_Line_Above"] = 781] = "U_Combining_Vertical_Line_Above";
  CharCode2[CharCode2["U_Combining_Double_Vertical_Line_Above"] = 782] = "U_Combining_Double_Vertical_Line_Above";
  CharCode2[CharCode2["U_Combining_Double_Grave_Accent"] = 783] = "U_Combining_Double_Grave_Accent";
  CharCode2[CharCode2["U_Combining_Candrabindu"] = 784] = "U_Combining_Candrabindu";
  CharCode2[CharCode2["U_Combining_Inverted_Breve"] = 785] = "U_Combining_Inverted_Breve";
  CharCode2[CharCode2["U_Combining_Turned_Comma_Above"] = 786] = "U_Combining_Turned_Comma_Above";
  CharCode2[CharCode2["U_Combining_Comma_Above"] = 787] = "U_Combining_Comma_Above";
  CharCode2[CharCode2["U_Combining_Reversed_Comma_Above"] = 788] = "U_Combining_Reversed_Comma_Above";
  CharCode2[CharCode2["U_Combining_Comma_Above_Right"] = 789] = "U_Combining_Comma_Above_Right";
  CharCode2[CharCode2["U_Combining_Grave_Accent_Below"] = 790] = "U_Combining_Grave_Accent_Below";
  CharCode2[CharCode2["U_Combining_Acute_Accent_Below"] = 791] = "U_Combining_Acute_Accent_Below";
  CharCode2[CharCode2["U_Combining_Left_Tack_Below"] = 792] = "U_Combining_Left_Tack_Below";
  CharCode2[CharCode2["U_Combining_Right_Tack_Below"] = 793] = "U_Combining_Right_Tack_Below";
  CharCode2[CharCode2["U_Combining_Left_Angle_Above"] = 794] = "U_Combining_Left_Angle_Above";
  CharCode2[CharCode2["U_Combining_Horn"] = 795] = "U_Combining_Horn";
  CharCode2[CharCode2["U_Combining_Left_Half_Ring_Below"] = 796] = "U_Combining_Left_Half_Ring_Below";
  CharCode2[CharCode2["U_Combining_Up_Tack_Below"] = 797] = "U_Combining_Up_Tack_Below";
  CharCode2[CharCode2["U_Combining_Down_Tack_Below"] = 798] = "U_Combining_Down_Tack_Below";
  CharCode2[CharCode2["U_Combining_Plus_Sign_Below"] = 799] = "U_Combining_Plus_Sign_Below";
  CharCode2[CharCode2["U_Combining_Minus_Sign_Below"] = 800] = "U_Combining_Minus_Sign_Below";
  CharCode2[CharCode2["U_Combining_Palatalized_Hook_Below"] = 801] = "U_Combining_Palatalized_Hook_Below";
  CharCode2[CharCode2["U_Combining_Retroflex_Hook_Below"] = 802] = "U_Combining_Retroflex_Hook_Below";
  CharCode2[CharCode2["U_Combining_Dot_Below"] = 803] = "U_Combining_Dot_Below";
  CharCode2[CharCode2["U_Combining_Diaeresis_Below"] = 804] = "U_Combining_Diaeresis_Below";
  CharCode2[CharCode2["U_Combining_Ring_Below"] = 805] = "U_Combining_Ring_Below";
  CharCode2[CharCode2["U_Combining_Comma_Below"] = 806] = "U_Combining_Comma_Below";
  CharCode2[CharCode2["U_Combining_Cedilla"] = 807] = "U_Combining_Cedilla";
  CharCode2[CharCode2["U_Combining_Ogonek"] = 808] = "U_Combining_Ogonek";
  CharCode2[CharCode2["U_Combining_Vertical_Line_Below"] = 809] = "U_Combining_Vertical_Line_Below";
  CharCode2[CharCode2["U_Combining_Bridge_Below"] = 810] = "U_Combining_Bridge_Below";
  CharCode2[CharCode2["U_Combining_Inverted_Double_Arch_Below"] = 811] = "U_Combining_Inverted_Double_Arch_Below";
  CharCode2[CharCode2["U_Combining_Caron_Below"] = 812] = "U_Combining_Caron_Below";
  CharCode2[CharCode2["U_Combining_Circumflex_Accent_Below"] = 813] = "U_Combining_Circumflex_Accent_Below";
  CharCode2[CharCode2["U_Combining_Breve_Below"] = 814] = "U_Combining_Breve_Below";
  CharCode2[CharCode2["U_Combining_Inverted_Breve_Below"] = 815] = "U_Combining_Inverted_Breve_Below";
  CharCode2[CharCode2["U_Combining_Tilde_Below"] = 816] = "U_Combining_Tilde_Below";
  CharCode2[CharCode2["U_Combining_Macron_Below"] = 817] = "U_Combining_Macron_Below";
  CharCode2[CharCode2["U_Combining_Low_Line"] = 818] = "U_Combining_Low_Line";
  CharCode2[CharCode2["U_Combining_Double_Low_Line"] = 819] = "U_Combining_Double_Low_Line";
  CharCode2[CharCode2["U_Combining_Tilde_Overlay"] = 820] = "U_Combining_Tilde_Overlay";
  CharCode2[CharCode2["U_Combining_Short_Stroke_Overlay"] = 821] = "U_Combining_Short_Stroke_Overlay";
  CharCode2[CharCode2["U_Combining_Long_Stroke_Overlay"] = 822] = "U_Combining_Long_Stroke_Overlay";
  CharCode2[CharCode2["U_Combining_Short_Solidus_Overlay"] = 823] = "U_Combining_Short_Solidus_Overlay";
  CharCode2[CharCode2["U_Combining_Long_Solidus_Overlay"] = 824] = "U_Combining_Long_Solidus_Overlay";
  CharCode2[CharCode2["U_Combining_Right_Half_Ring_Below"] = 825] = "U_Combining_Right_Half_Ring_Below";
  CharCode2[CharCode2["U_Combining_Inverted_Bridge_Below"] = 826] = "U_Combining_Inverted_Bridge_Below";
  CharCode2[CharCode2["U_Combining_Square_Below"] = 827] = "U_Combining_Square_Below";
  CharCode2[CharCode2["U_Combining_Seagull_Below"] = 828] = "U_Combining_Seagull_Below";
  CharCode2[CharCode2["U_Combining_X_Above"] = 829] = "U_Combining_X_Above";
  CharCode2[CharCode2["U_Combining_Vertical_Tilde"] = 830] = "U_Combining_Vertical_Tilde";
  CharCode2[CharCode2["U_Combining_Double_Overline"] = 831] = "U_Combining_Double_Overline";
  CharCode2[CharCode2["U_Combining_Grave_Tone_Mark"] = 832] = "U_Combining_Grave_Tone_Mark";
  CharCode2[CharCode2["U_Combining_Acute_Tone_Mark"] = 833] = "U_Combining_Acute_Tone_Mark";
  CharCode2[CharCode2["U_Combining_Greek_Perispomeni"] = 834] = "U_Combining_Greek_Perispomeni";
  CharCode2[CharCode2["U_Combining_Greek_Koronis"] = 835] = "U_Combining_Greek_Koronis";
  CharCode2[CharCode2["U_Combining_Greek_Dialytika_Tonos"] = 836] = "U_Combining_Greek_Dialytika_Tonos";
  CharCode2[CharCode2["U_Combining_Greek_Ypogegrammeni"] = 837] = "U_Combining_Greek_Ypogegrammeni";
  CharCode2[CharCode2["U_Combining_Bridge_Above"] = 838] = "U_Combining_Bridge_Above";
  CharCode2[CharCode2["U_Combining_Equals_Sign_Below"] = 839] = "U_Combining_Equals_Sign_Below";
  CharCode2[CharCode2["U_Combining_Double_Vertical_Line_Below"] = 840] = "U_Combining_Double_Vertical_Line_Below";
  CharCode2[CharCode2["U_Combining_Left_Angle_Below"] = 841] = "U_Combining_Left_Angle_Below";
  CharCode2[CharCode2["U_Combining_Not_Tilde_Above"] = 842] = "U_Combining_Not_Tilde_Above";
  CharCode2[CharCode2["U_Combining_Homothetic_Above"] = 843] = "U_Combining_Homothetic_Above";
  CharCode2[CharCode2["U_Combining_Almost_Equal_To_Above"] = 844] = "U_Combining_Almost_Equal_To_Above";
  CharCode2[CharCode2["U_Combining_Left_Right_Arrow_Below"] = 845] = "U_Combining_Left_Right_Arrow_Below";
  CharCode2[CharCode2["U_Combining_Upwards_Arrow_Below"] = 846] = "U_Combining_Upwards_Arrow_Below";
  CharCode2[CharCode2["U_Combining_Grapheme_Joiner"] = 847] = "U_Combining_Grapheme_Joiner";
  CharCode2[CharCode2["U_Combining_Right_Arrowhead_Above"] = 848] = "U_Combining_Right_Arrowhead_Above";
  CharCode2[CharCode2["U_Combining_Left_Half_Ring_Above"] = 849] = "U_Combining_Left_Half_Ring_Above";
  CharCode2[CharCode2["U_Combining_Fermata"] = 850] = "U_Combining_Fermata";
  CharCode2[CharCode2["U_Combining_X_Below"] = 851] = "U_Combining_X_Below";
  CharCode2[CharCode2["U_Combining_Left_Arrowhead_Below"] = 852] = "U_Combining_Left_Arrowhead_Below";
  CharCode2[CharCode2["U_Combining_Right_Arrowhead_Below"] = 853] = "U_Combining_Right_Arrowhead_Below";
  CharCode2[CharCode2["U_Combining_Right_Arrowhead_And_Up_Arrowhead_Below"] = 854] = "U_Combining_Right_Arrowhead_And_Up_Arrowhead_Below";
  CharCode2[CharCode2["U_Combining_Right_Half_Ring_Above"] = 855] = "U_Combining_Right_Half_Ring_Above";
  CharCode2[CharCode2["U_Combining_Dot_Above_Right"] = 856] = "U_Combining_Dot_Above_Right";
  CharCode2[CharCode2["U_Combining_Asterisk_Below"] = 857] = "U_Combining_Asterisk_Below";
  CharCode2[CharCode2["U_Combining_Double_Ring_Below"] = 858] = "U_Combining_Double_Ring_Below";
  CharCode2[CharCode2["U_Combining_Zigzag_Above"] = 859] = "U_Combining_Zigzag_Above";
  CharCode2[CharCode2["U_Combining_Double_Breve_Below"] = 860] = "U_Combining_Double_Breve_Below";
  CharCode2[CharCode2["U_Combining_Double_Breve"] = 861] = "U_Combining_Double_Breve";
  CharCode2[CharCode2["U_Combining_Double_Macron"] = 862] = "U_Combining_Double_Macron";
  CharCode2[CharCode2["U_Combining_Double_Macron_Below"] = 863] = "U_Combining_Double_Macron_Below";
  CharCode2[CharCode2["U_Combining_Double_Tilde"] = 864] = "U_Combining_Double_Tilde";
  CharCode2[CharCode2["U_Combining_Double_Inverted_Breve"] = 865] = "U_Combining_Double_Inverted_Breve";
  CharCode2[CharCode2["U_Combining_Double_Rightwards_Arrow_Below"] = 866] = "U_Combining_Double_Rightwards_Arrow_Below";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_A"] = 867] = "U_Combining_Latin_Small_Letter_A";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_E"] = 868] = "U_Combining_Latin_Small_Letter_E";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_I"] = 869] = "U_Combining_Latin_Small_Letter_I";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_O"] = 870] = "U_Combining_Latin_Small_Letter_O";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_U"] = 871] = "U_Combining_Latin_Small_Letter_U";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_C"] = 872] = "U_Combining_Latin_Small_Letter_C";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_D"] = 873] = "U_Combining_Latin_Small_Letter_D";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_H"] = 874] = "U_Combining_Latin_Small_Letter_H";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_M"] = 875] = "U_Combining_Latin_Small_Letter_M";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_R"] = 876] = "U_Combining_Latin_Small_Letter_R";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_T"] = 877] = "U_Combining_Latin_Small_Letter_T";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_V"] = 878] = "U_Combining_Latin_Small_Letter_V";
  CharCode2[CharCode2["U_Combining_Latin_Small_Letter_X"] = 879] = "U_Combining_Latin_Small_Letter_X";
  CharCode2[CharCode2["LINE_SEPARATOR"] = 8232] = "LINE_SEPARATOR";
  CharCode2[CharCode2["PARAGRAPH_SEPARATOR"] = 8233] = "PARAGRAPH_SEPARATOR";
  CharCode2[CharCode2["NEXT_LINE"] = 133] = "NEXT_LINE";
  CharCode2[CharCode2["U_CIRCUMFLEX"] = 94] = "U_CIRCUMFLEX";
  CharCode2[CharCode2["U_GRAVE_ACCENT"] = 96] = "U_GRAVE_ACCENT";
  CharCode2[CharCode2["U_DIAERESIS"] = 168] = "U_DIAERESIS";
  CharCode2[CharCode2["U_MACRON"] = 175] = "U_MACRON";
  CharCode2[CharCode2["U_ACUTE_ACCENT"] = 180] = "U_ACUTE_ACCENT";
  CharCode2[CharCode2["U_CEDILLA"] = 184] = "U_CEDILLA";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LEFT_ARROWHEAD"] = 706] = "U_MODIFIER_LETTER_LEFT_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_RIGHT_ARROWHEAD"] = 707] = "U_MODIFIER_LETTER_RIGHT_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_UP_ARROWHEAD"] = 708] = "U_MODIFIER_LETTER_UP_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_DOWN_ARROWHEAD"] = 709] = "U_MODIFIER_LETTER_DOWN_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_CENTRED_RIGHT_HALF_RING"] = 722] = "U_MODIFIER_LETTER_CENTRED_RIGHT_HALF_RING";
  CharCode2[CharCode2["U_MODIFIER_LETTER_CENTRED_LEFT_HALF_RING"] = 723] = "U_MODIFIER_LETTER_CENTRED_LEFT_HALF_RING";
  CharCode2[CharCode2["U_MODIFIER_LETTER_UP_TACK"] = 724] = "U_MODIFIER_LETTER_UP_TACK";
  CharCode2[CharCode2["U_MODIFIER_LETTER_DOWN_TACK"] = 725] = "U_MODIFIER_LETTER_DOWN_TACK";
  CharCode2[CharCode2["U_MODIFIER_LETTER_PLUS_SIGN"] = 726] = "U_MODIFIER_LETTER_PLUS_SIGN";
  CharCode2[CharCode2["U_MODIFIER_LETTER_MINUS_SIGN"] = 727] = "U_MODIFIER_LETTER_MINUS_SIGN";
  CharCode2[CharCode2["U_BREVE"] = 728] = "U_BREVE";
  CharCode2[CharCode2["U_DOT_ABOVE"] = 729] = "U_DOT_ABOVE";
  CharCode2[CharCode2["U_RING_ABOVE"] = 730] = "U_RING_ABOVE";
  CharCode2[CharCode2["U_OGONEK"] = 731] = "U_OGONEK";
  CharCode2[CharCode2["U_SMALL_TILDE"] = 732] = "U_SMALL_TILDE";
  CharCode2[CharCode2["U_DOUBLE_ACUTE_ACCENT"] = 733] = "U_DOUBLE_ACUTE_ACCENT";
  CharCode2[CharCode2["U_MODIFIER_LETTER_RHOTIC_HOOK"] = 734] = "U_MODIFIER_LETTER_RHOTIC_HOOK";
  CharCode2[CharCode2["U_MODIFIER_LETTER_CROSS_ACCENT"] = 735] = "U_MODIFIER_LETTER_CROSS_ACCENT";
  CharCode2[CharCode2["U_MODIFIER_LETTER_EXTRA_HIGH_TONE_BAR"] = 741] = "U_MODIFIER_LETTER_EXTRA_HIGH_TONE_BAR";
  CharCode2[CharCode2["U_MODIFIER_LETTER_HIGH_TONE_BAR"] = 742] = "U_MODIFIER_LETTER_HIGH_TONE_BAR";
  CharCode2[CharCode2["U_MODIFIER_LETTER_MID_TONE_BAR"] = 743] = "U_MODIFIER_LETTER_MID_TONE_BAR";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_TONE_BAR"] = 744] = "U_MODIFIER_LETTER_LOW_TONE_BAR";
  CharCode2[CharCode2["U_MODIFIER_LETTER_EXTRA_LOW_TONE_BAR"] = 745] = "U_MODIFIER_LETTER_EXTRA_LOW_TONE_BAR";
  CharCode2[CharCode2["U_MODIFIER_LETTER_YIN_DEPARTING_TONE_MARK"] = 746] = "U_MODIFIER_LETTER_YIN_DEPARTING_TONE_MARK";
  CharCode2[CharCode2["U_MODIFIER_LETTER_YANG_DEPARTING_TONE_MARK"] = 747] = "U_MODIFIER_LETTER_YANG_DEPARTING_TONE_MARK";
  CharCode2[CharCode2["U_MODIFIER_LETTER_UNASPIRATED"] = 749] = "U_MODIFIER_LETTER_UNASPIRATED";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_DOWN_ARROWHEAD"] = 751] = "U_MODIFIER_LETTER_LOW_DOWN_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_UP_ARROWHEAD"] = 752] = "U_MODIFIER_LETTER_LOW_UP_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_LEFT_ARROWHEAD"] = 753] = "U_MODIFIER_LETTER_LOW_LEFT_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_RIGHT_ARROWHEAD"] = 754] = "U_MODIFIER_LETTER_LOW_RIGHT_ARROWHEAD";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_RING"] = 755] = "U_MODIFIER_LETTER_LOW_RING";
  CharCode2[CharCode2["U_MODIFIER_LETTER_MIDDLE_GRAVE_ACCENT"] = 756] = "U_MODIFIER_LETTER_MIDDLE_GRAVE_ACCENT";
  CharCode2[CharCode2["U_MODIFIER_LETTER_MIDDLE_DOUBLE_GRAVE_ACCENT"] = 757] = "U_MODIFIER_LETTER_MIDDLE_DOUBLE_GRAVE_ACCENT";
  CharCode2[CharCode2["U_MODIFIER_LETTER_MIDDLE_DOUBLE_ACUTE_ACCENT"] = 758] = "U_MODIFIER_LETTER_MIDDLE_DOUBLE_ACUTE_ACCENT";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_TILDE"] = 759] = "U_MODIFIER_LETTER_LOW_TILDE";
  CharCode2[CharCode2["U_MODIFIER_LETTER_RAISED_COLON"] = 760] = "U_MODIFIER_LETTER_RAISED_COLON";
  CharCode2[CharCode2["U_MODIFIER_LETTER_BEGIN_HIGH_TONE"] = 761] = "U_MODIFIER_LETTER_BEGIN_HIGH_TONE";
  CharCode2[CharCode2["U_MODIFIER_LETTER_END_HIGH_TONE"] = 762] = "U_MODIFIER_LETTER_END_HIGH_TONE";
  CharCode2[CharCode2["U_MODIFIER_LETTER_BEGIN_LOW_TONE"] = 763] = "U_MODIFIER_LETTER_BEGIN_LOW_TONE";
  CharCode2[CharCode2["U_MODIFIER_LETTER_END_LOW_TONE"] = 764] = "U_MODIFIER_LETTER_END_LOW_TONE";
  CharCode2[CharCode2["U_MODIFIER_LETTER_SHELF"] = 765] = "U_MODIFIER_LETTER_SHELF";
  CharCode2[CharCode2["U_MODIFIER_LETTER_OPEN_SHELF"] = 766] = "U_MODIFIER_LETTER_OPEN_SHELF";
  CharCode2[CharCode2["U_MODIFIER_LETTER_LOW_LEFT_ARROW"] = 767] = "U_MODIFIER_LETTER_LOW_LEFT_ARROW";
  CharCode2[CharCode2["U_GREEK_LOWER_NUMERAL_SIGN"] = 885] = "U_GREEK_LOWER_NUMERAL_SIGN";
  CharCode2[CharCode2["U_GREEK_TONOS"] = 900] = "U_GREEK_TONOS";
  CharCode2[CharCode2["U_GREEK_DIALYTIKA_TONOS"] = 901] = "U_GREEK_DIALYTIKA_TONOS";
  CharCode2[CharCode2["U_GREEK_KORONIS"] = 8125] = "U_GREEK_KORONIS";
  CharCode2[CharCode2["U_GREEK_PSILI"] = 8127] = "U_GREEK_PSILI";
  CharCode2[CharCode2["U_GREEK_PERISPOMENI"] = 8128] = "U_GREEK_PERISPOMENI";
  CharCode2[CharCode2["U_GREEK_DIALYTIKA_AND_PERISPOMENI"] = 8129] = "U_GREEK_DIALYTIKA_AND_PERISPOMENI";
  CharCode2[CharCode2["U_GREEK_PSILI_AND_VARIA"] = 8141] = "U_GREEK_PSILI_AND_VARIA";
  CharCode2[CharCode2["U_GREEK_PSILI_AND_OXIA"] = 8142] = "U_GREEK_PSILI_AND_OXIA";
  CharCode2[CharCode2["U_GREEK_PSILI_AND_PERISPOMENI"] = 8143] = "U_GREEK_PSILI_AND_PERISPOMENI";
  CharCode2[CharCode2["U_GREEK_DASIA_AND_VARIA"] = 8157] = "U_GREEK_DASIA_AND_VARIA";
  CharCode2[CharCode2["U_GREEK_DASIA_AND_OXIA"] = 8158] = "U_GREEK_DASIA_AND_OXIA";
  CharCode2[CharCode2["U_GREEK_DASIA_AND_PERISPOMENI"] = 8159] = "U_GREEK_DASIA_AND_PERISPOMENI";
  CharCode2[CharCode2["U_GREEK_DIALYTIKA_AND_VARIA"] = 8173] = "U_GREEK_DIALYTIKA_AND_VARIA";
  CharCode2[CharCode2["U_GREEK_DIALYTIKA_AND_OXIA"] = 8174] = "U_GREEK_DIALYTIKA_AND_OXIA";
  CharCode2[CharCode2["U_GREEK_VARIA"] = 8175] = "U_GREEK_VARIA";
  CharCode2[CharCode2["U_GREEK_OXIA"] = 8189] = "U_GREEK_OXIA";
  CharCode2[CharCode2["U_GREEK_DASIA"] = 8190] = "U_GREEK_DASIA";
  CharCode2[CharCode2["U_IDEOGRAPHIC_FULL_STOP"] = 12290] = "U_IDEOGRAPHIC_FULL_STOP";
  CharCode2[CharCode2["U_LEFT_CORNER_BRACKET"] = 12300] = "U_LEFT_CORNER_BRACKET";
  CharCode2[CharCode2["U_RIGHT_CORNER_BRACKET"] = 12301] = "U_RIGHT_CORNER_BRACKET";
  CharCode2[CharCode2["U_LEFT_BLACK_LENTICULAR_BRACKET"] = 12304] = "U_LEFT_BLACK_LENTICULAR_BRACKET";
  CharCode2[CharCode2["U_RIGHT_BLACK_LENTICULAR_BRACKET"] = 12305] = "U_RIGHT_BLACK_LENTICULAR_BRACKET";
  CharCode2[CharCode2["U_OVERLINE"] = 8254] = "U_OVERLINE";
  CharCode2[CharCode2["UTF8_BOM"] = 65279] = "UTF8_BOM";
  CharCode2[CharCode2["U_FULLWIDTH_SEMICOLON"] = 65307] = "U_FULLWIDTH_SEMICOLON";
  CharCode2[CharCode2["U_FULLWIDTH_COMMA"] = 65292] = "U_FULLWIDTH_COMMA";
  return CharCode2;
})(CharCode || {});
function roundFloat(number, decimalPoints) {
  const decimal = Math.pow(10, decimalPoints);
  return Math.round(number * decimal) / decimal;
}
class RGBA {
  constructor(r, g, b, a = 1) {
    __publicField(this, "_rgbaBrand");
    /**
     * Red: integer in [0-255]
     */
    __publicField(this, "r");
    /**
     * Green: integer in [0-255]
     */
    __publicField(this, "g");
    /**
     * Blue: integer in [0-255]
     */
    __publicField(this, "b");
    /**
     * Alpha: float in [0-1]
     */
    __publicField(this, "a");
    this.r = Math.min(255, Math.max(0, r)) | 0;
    this.g = Math.min(255, Math.max(0, g)) | 0;
    this.b = Math.min(255, Math.max(0, b)) | 0;
    this.a = roundFloat(Math.max(Math.min(1, a), 0), 3);
  }
  static equals(a, b) {
    return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
  }
}
class HSLA {
  constructor(h, s, l, a) {
    __publicField(this, "_hslaBrand");
    /**
     * Hue: integer in [0, 360]
     */
    __publicField(this, "h");
    /**
     * Saturation: float in [0, 1]
     */
    __publicField(this, "s");
    /**
     * Luminosity: float in [0, 1]
     */
    __publicField(this, "l");
    /**
     * Alpha: float in [0, 1]
     */
    __publicField(this, "a");
    this.h = Math.max(Math.min(360, h), 0) | 0;
    this.s = roundFloat(Math.max(Math.min(1, s), 0), 3);
    this.l = roundFloat(Math.max(Math.min(1, l), 0), 3);
    this.a = roundFloat(Math.max(Math.min(1, a), 0), 3);
  }
  static equals(a, b) {
    return a.h === b.h && a.s === b.s && a.l === b.l && a.a === b.a;
  }
  /**
   * Converts an RGB color value to HSL. Conversion formula
   * adapted from http://en.wikipedia.org/wiki/HSL_color_space.
   * Assumes r, g, and b are contained in the set [0, 255] and
   * returns h in the set [0, 360], s, and l in the set [0, 1].
   */
  static fromRGBA(rgba) {
    const r = rgba.r / 255;
    const g = rgba.g / 255;
    const b = rgba.b / 255;
    const a = rgba.a;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (min + max) / 2;
    const chroma = max - min;
    if (chroma > 0) {
      s = Math.min(l <= 0.5 ? chroma / (2 * l) : chroma / (2 - 2 * l), 1);
      switch (max) {
        case r:
          h = (g - b) / chroma + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / chroma + 2;
          break;
        case b:
          h = (r - g) / chroma + 4;
          break;
      }
      h *= 60;
      h = Math.round(h);
    }
    return new HSLA(h, s, l, a);
  }
  static _hue2rgb(p, q, t) {
    if (t < 0) {
      t += 1;
    }
    if (t > 1) {
      t -= 1;
    }
    if (t < 1 / 6) {
      return p + (q - p) * 6 * t;
    }
    if (t < 1 / 2) {
      return q;
    }
    if (t < 2 / 3) {
      return p + (q - p) * (2 / 3 - t) * 6;
    }
    return p;
  }
  /**
   * Converts an HSL color value to RGB. Conversion formula
   * adapted from http://en.wikipedia.org/wiki/HSL_color_space.
   * Assumes h in the set [0, 360] s, and l are contained in the set [0, 1] and
   * returns r, g, and b in the set [0, 255].
   */
  static toRGBA(hsla) {
    const h = hsla.h / 360;
    const { s, l, a } = hsla;
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = HSLA._hue2rgb(p, q, h + 1 / 3);
      g = HSLA._hue2rgb(p, q, h);
      b = HSLA._hue2rgb(p, q, h - 1 / 3);
    }
    return new RGBA(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), a);
  }
}
class HSVA {
  constructor(h, s, v, a) {
    __publicField(this, "_hsvaBrand");
    /**
     * Hue: integer in [0, 360]
     */
    __publicField(this, "h");
    /**
     * Saturation: float in [0, 1]
     */
    __publicField(this, "s");
    /**
     * Value: float in [0, 1]
     */
    __publicField(this, "v");
    /**
     * Alpha: float in [0, 1]
     */
    __publicField(this, "a");
    this.h = Math.max(Math.min(360, h), 0) | 0;
    this.s = roundFloat(Math.max(Math.min(1, s), 0), 3);
    this.v = roundFloat(Math.max(Math.min(1, v), 0), 3);
    this.a = roundFloat(Math.max(Math.min(1, a), 0), 3);
  }
  static equals(a, b) {
    return a.h === b.h && a.s === b.s && a.v === b.v && a.a === b.a;
  }
  // from http://www.rapidtables.com/convert/color/rgb-to-hsv.htm
  static fromRGBA(rgba) {
    const r = rgba.r / 255;
    const g = rgba.g / 255;
    const b = rgba.b / 255;
    const cmax = Math.max(r, g, b);
    const cmin = Math.min(r, g, b);
    const delta = cmax - cmin;
    const s = cmax === 0 ? 0 : delta / cmax;
    let m;
    if (delta === 0) {
      m = 0;
    } else if (cmax === r) {
      m = ((g - b) / delta % 6 + 6) % 6;
    } else if (cmax === g) {
      m = (b - r) / delta + 2;
    } else {
      m = (r - g) / delta + 4;
    }
    return new HSVA(Math.round(m * 60), s, cmax, rgba.a);
  }
  // from http://www.rapidtables.com/convert/color/hsv-to-rgb.htm
  static toRGBA(hsva) {
    const { h, s, v, a } = hsva;
    const c = v * s;
    const x = c * (1 - Math.abs(h / 60 % 2 - 1));
    const m = v - c;
    let [r, g, b] = [0, 0, 0];
    if (h < 60) {
      r = c;
      g = x;
    } else if (h < 120) {
      r = x;
      g = c;
    } else if (h < 180) {
      g = c;
      b = x;
    } else if (h < 240) {
      g = x;
      b = c;
    } else if (h < 300) {
      r = x;
      b = c;
    } else if (h <= 360) {
      r = c;
      b = x;
    }
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);
    return new RGBA(r, g, b, a);
  }
}
class Color {
  constructor(arg) {
    __publicField(this, "rgba");
    __publicField(this, "_hsla");
    __publicField(this, "_hsva");
    __publicField(this, "_toString");
    if (!arg) {
      throw new Error("Color needs a value");
    } else if (arg instanceof RGBA) {
      this.rgba = arg;
    } else if (arg instanceof HSLA) {
      this._hsla = arg;
      this.rgba = HSLA.toRGBA(arg);
    } else if (arg instanceof HSVA) {
      this._hsva = arg;
      this.rgba = HSVA.toRGBA(arg);
    } else {
      throw new Error("Invalid color ctor argument");
    }
  }
  static fromHex(hex) {
    return Color.Format.CSS.parseHex(hex) || Color.red;
  }
  get hsla() {
    if (this._hsla) {
      return this._hsla;
    } else {
      return HSLA.fromRGBA(this.rgba);
    }
  }
  get hsva() {
    if (this._hsva) {
      return this._hsva;
    }
    return HSVA.fromRGBA(this.rgba);
  }
  equals(other) {
    return !!other && RGBA.equals(this.rgba, other.rgba) && HSLA.equals(this.hsla, other.hsla) && HSVA.equals(this.hsva, other.hsva);
  }
  /**
   * http://www.w3.org/TR/WCAG20/#relativeluminancedef
   * Returns the number in the set [0, 1]. O => Darkest Black. 1 => Lightest white.
   */
  getRelativeLuminance() {
    const R = Color._relativeLuminanceForComponent(this.rgba.r);
    const G = Color._relativeLuminanceForComponent(this.rgba.g);
    const B = Color._relativeLuminanceForComponent(this.rgba.b);
    const luminance = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    return roundFloat(luminance, 4);
  }
  static _relativeLuminanceForComponent(color) {
    const c = color / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  /**
   * http://www.w3.org/TR/WCAG20/#contrast-ratiodef
   * Returns the contrast ration number in the set [1, 21].
   */
  getContrastRatio(another) {
    const lum1 = this.getRelativeLuminance();
    const lum2 = another.getRelativeLuminance();
    return lum1 > lum2 ? (lum1 + 0.05) / (lum2 + 0.05) : (lum2 + 0.05) / (lum1 + 0.05);
  }
  /**
   *	http://24ways.org/2010/calculating-color-contrast
   *  Return 'true' if darker color otherwise 'false'
   */
  isDarker() {
    const yiq = (this.rgba.r * 299 + this.rgba.g * 587 + this.rgba.b * 114) / 1e3;
    return yiq < 128;
  }
  /**
   *	http://24ways.org/2010/calculating-color-contrast
   *  Return 'true' if lighter color otherwise 'false'
   */
  isLighter() {
    const yiq = (this.rgba.r * 299 + this.rgba.g * 587 + this.rgba.b * 114) / 1e3;
    return yiq >= 128;
  }
  isLighterThan(another) {
    const lum1 = this.getRelativeLuminance();
    const lum2 = another.getRelativeLuminance();
    return lum1 > lum2;
  }
  isDarkerThan(another) {
    const lum1 = this.getRelativeLuminance();
    const lum2 = another.getRelativeLuminance();
    return lum1 < lum2;
  }
  lighten(factor) {
    return new Color(new HSLA(this.hsla.h, this.hsla.s, this.hsla.l + this.hsla.l * factor, this.hsla.a));
  }
  darken(factor) {
    return new Color(new HSLA(this.hsla.h, this.hsla.s, this.hsla.l - this.hsla.l * factor, this.hsla.a));
  }
  transparent(factor) {
    const { r, g, b, a } = this.rgba;
    return new Color(new RGBA(r, g, b, a * factor));
  }
  isTransparent() {
    return this.rgba.a === 0;
  }
  isOpaque() {
    return this.rgba.a === 1;
  }
  opposite() {
    return new Color(new RGBA(255 - this.rgba.r, 255 - this.rgba.g, 255 - this.rgba.b, this.rgba.a));
  }
  blend(c) {
    const rgba = c.rgba;
    const thisA = this.rgba.a;
    const colorA = rgba.a;
    const a = thisA + colorA * (1 - thisA);
    if (a < 1e-6) {
      return Color.transparent;
    }
    const r = this.rgba.r * thisA / a + rgba.r * colorA * (1 - thisA) / a;
    const g = this.rgba.g * thisA / a + rgba.g * colorA * (1 - thisA) / a;
    const b = this.rgba.b * thisA / a + rgba.b * colorA * (1 - thisA) / a;
    return new Color(new RGBA(r, g, b, a));
  }
  makeOpaque(opaqueBackground) {
    if (this.isOpaque() || opaqueBackground.rgba.a !== 1) {
      return this;
    }
    const { r, g, b, a } = this.rgba;
    return new Color(new RGBA(
      opaqueBackground.rgba.r - a * (opaqueBackground.rgba.r - r),
      opaqueBackground.rgba.g - a * (opaqueBackground.rgba.g - g),
      opaqueBackground.rgba.b - a * (opaqueBackground.rgba.b - b),
      1
    ));
  }
  flatten(...backgrounds) {
    const background = backgrounds.reduceRight((accumulator, color) => {
      return Color._flatten(color, accumulator);
    });
    return Color._flatten(this, background);
  }
  static _flatten(foreground, background) {
    const backgroundAlpha = 1 - foreground.rgba.a;
    return new Color(new RGBA(
      backgroundAlpha * background.rgba.r + foreground.rgba.a * foreground.rgba.r,
      backgroundAlpha * background.rgba.g + foreground.rgba.a * foreground.rgba.g,
      backgroundAlpha * background.rgba.b + foreground.rgba.a * foreground.rgba.b
    ));
  }
  toString() {
    this._toString ??= Color.Format.CSS.format(this);
    return this._toString;
  }
  static getLighterColor(of, relative, factor) {
    if (of.isLighterThan(relative)) {
      return of;
    }
    factor = factor ? factor : 0.5;
    const lum1 = of.getRelativeLuminance();
    const lum2 = relative.getRelativeLuminance();
    factor = factor * (lum2 - lum1) / lum2;
    return of.lighten(factor);
  }
  static getDarkerColor(of, relative, factor) {
    if (of.isDarkerThan(relative)) {
      return of;
    }
    factor = factor ? factor : 0.5;
    const lum1 = of.getRelativeLuminance();
    const lum2 = relative.getRelativeLuminance();
    factor = factor * (lum1 - lum2) / lum1;
    return of.darken(factor);
  }
  static white = new Color(new RGBA(255, 255, 255, 1));
  static black = new Color(new RGBA(0, 0, 0, 1));
  static red = new Color(new RGBA(255, 0, 0, 1));
  static blue = new Color(new RGBA(0, 0, 255, 1));
  static green = new Color(new RGBA(0, 255, 0, 1));
  static cyan = new Color(new RGBA(0, 255, 255, 1));
  static lightgrey = new Color(new RGBA(211, 211, 211, 1));
  static transparent = new Color(new RGBA(0, 0, 0, 0));
}
((Color2) => {
  let Format;
  ((Format2) => {
    let CSS;
    ((CSS2) => {
      function formatRGB(color) {
        if (color.rgba.a === 1) {
          return `rgb(${color.rgba.r}, ${color.rgba.g}, ${color.rgba.b})`;
        }
        return Color2.Format.CSS.formatRGBA(color);
      }
      CSS2.formatRGB = formatRGB;
      function formatRGBA(color) {
        return `rgba(${color.rgba.r}, ${color.rgba.g}, ${color.rgba.b}, ${+color.rgba.a.toFixed(2)})`;
      }
      CSS2.formatRGBA = formatRGBA;
      function formatHSL(color) {
        if (color.hsla.a === 1) {
          return `hsl(${color.hsla.h}, ${(color.hsla.s * 100).toFixed(2)}%, ${(color.hsla.l * 100).toFixed(2)}%)`;
        }
        return Color2.Format.CSS.formatHSLA(color);
      }
      CSS2.formatHSL = formatHSL;
      function formatHSLA(color) {
        return `hsla(${color.hsla.h}, ${(color.hsla.s * 100).toFixed(2)}%, ${(color.hsla.l * 100).toFixed(2)}%, ${color.hsla.a.toFixed(2)})`;
      }
      CSS2.formatHSLA = formatHSLA;
      function _toTwoDigitHex(n) {
        const r = n.toString(16);
        return r.length !== 2 ? "0" + r : r;
      }
      function formatHex(color) {
        return `#${_toTwoDigitHex(color.rgba.r)}${_toTwoDigitHex(color.rgba.g)}${_toTwoDigitHex(color.rgba.b)}`;
      }
      CSS2.formatHex = formatHex;
      function formatHexA(color, compact = false) {
        if (compact && color.rgba.a === 1) {
          return Color2.Format.CSS.formatHex(color);
        }
        return `#${_toTwoDigitHex(color.rgba.r)}${_toTwoDigitHex(color.rgba.g)}${_toTwoDigitHex(color.rgba.b)}${_toTwoDigitHex(Math.round(color.rgba.a * 255))}`;
      }
      CSS2.formatHexA = formatHexA;
      function format(color) {
        if (color.isOpaque()) {
          return Color2.Format.CSS.formatHex(color);
        }
        return Color2.Format.CSS.formatRGBA(color);
      }
      CSS2.format = format;
      function parseHex(hex) {
        const length = hex.length;
        if (length === 0) {
          return null;
        }
        if (hex.charCodeAt(0) !== 35 /* Hash */) {
          return null;
        }
        if (length === 7) {
          const r = 16 * _parseHexDigit(hex.charCodeAt(1)) + _parseHexDigit(hex.charCodeAt(2));
          const g = 16 * _parseHexDigit(hex.charCodeAt(3)) + _parseHexDigit(hex.charCodeAt(4));
          const b = 16 * _parseHexDigit(hex.charCodeAt(5)) + _parseHexDigit(hex.charCodeAt(6));
          return new Color2(new RGBA(r, g, b, 1));
        }
        if (length === 9) {
          const r = 16 * _parseHexDigit(hex.charCodeAt(1)) + _parseHexDigit(hex.charCodeAt(2));
          const g = 16 * _parseHexDigit(hex.charCodeAt(3)) + _parseHexDigit(hex.charCodeAt(4));
          const b = 16 * _parseHexDigit(hex.charCodeAt(5)) + _parseHexDigit(hex.charCodeAt(6));
          const a = 16 * _parseHexDigit(hex.charCodeAt(7)) + _parseHexDigit(hex.charCodeAt(8));
          return new Color2(new RGBA(r, g, b, a / 255));
        }
        if (length === 4) {
          const r = _parseHexDigit(hex.charCodeAt(1));
          const g = _parseHexDigit(hex.charCodeAt(2));
          const b = _parseHexDigit(hex.charCodeAt(3));
          return new Color2(new RGBA(16 * r + r, 16 * g + g, 16 * b + b));
        }
        if (length === 5) {
          const r = _parseHexDigit(hex.charCodeAt(1));
          const g = _parseHexDigit(hex.charCodeAt(2));
          const b = _parseHexDigit(hex.charCodeAt(3));
          const a = _parseHexDigit(hex.charCodeAt(4));
          return new Color2(new RGBA(16 * r + r, 16 * g + g, 16 * b + b, (16 * a + a) / 255));
        }
        return null;
      }
      CSS2.parseHex = parseHex;
      function _parseHexDigit(charCode) {
        switch (charCode) {
          case 48 /* Digit0 */:
            return 0;
          case 49 /* Digit1 */:
            return 1;
          case 50 /* Digit2 */:
            return 2;
          case 51 /* Digit3 */:
            return 3;
          case 52 /* Digit4 */:
            return 4;
          case 53 /* Digit5 */:
            return 5;
          case 54 /* Digit6 */:
            return 6;
          case 55 /* Digit7 */:
            return 7;
          case 56 /* Digit8 */:
            return 8;
          case 57 /* Digit9 */:
            return 9;
          case 97 /* a */:
            return 10;
          case 65 /* A */:
            return 10;
          case 98 /* b */:
            return 11;
          case 66 /* B */:
            return 11;
          case 99 /* c */:
            return 12;
          case 67 /* C */:
            return 12;
          case 100 /* d */:
            return 13;
          case 68 /* D */:
            return 13;
          case 101 /* e */:
            return 14;
          case 69 /* E */:
            return 14;
          case 102 /* f */:
            return 15;
          case 70 /* F */:
            return 15;
        }
        return 0;
      }
    })(CSS = Format2.CSS || (Format2.CSS = {}));
  })(Format = Color2.Format || (Color2.Format = {}));
})(Color || (Color = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CharCode,
  Color,
  HSLA,
  HSVA,
  RGBA
});
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcY29sb3IudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuZXhwb3J0IGNvbnN0IGVudW0gQ2hhckNvZGUge1xyXG5cdE51bGwgPSAwLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgXFxiYCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0QmFja3NwYWNlID0gOCxcclxuXHQvKipcclxuXHQgKiBUaGUgYFxcdGAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdFRhYiA9IDksXHJcblx0LyoqXHJcblx0ICogVGhlIGBcXG5gIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRMaW5lRmVlZCA9IDEwLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgXFxyYCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0Q2FycmlhZ2VSZXR1cm4gPSAxMyxcclxuXHRTcGFjZSA9IDMyLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgIWAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEV4Y2xhbWF0aW9uTWFyayA9IDMzLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgXCJgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHREb3VibGVRdW90ZSA9IDM0LFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgI2AgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEhhc2ggPSAzNSxcclxuXHQvKipcclxuXHQgKiBUaGUgYCRgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHREb2xsYXJTaWduID0gMzYsXHJcblx0LyoqXHJcblx0ICogVGhlIGAlYCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0UGVyY2VudFNpZ24gPSAzNyxcclxuXHQvKipcclxuXHQgKiBUaGUgYCZgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRBbXBlcnNhbmQgPSAzOCxcclxuXHQvKipcclxuXHQgKiBUaGUgYCdgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRTaW5nbGVRdW90ZSA9IDM5LFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgKGAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdE9wZW5QYXJlbiA9IDQwLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgKWAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdENsb3NlUGFyZW4gPSA0MSxcclxuXHQvKipcclxuXHQgKiBUaGUgYCpgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRBc3RlcmlzayA9IDQyLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgK2AgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdFBsdXMgPSA0MyxcclxuXHQvKipcclxuXHQgKiBUaGUgYCxgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRDb21tYSA9IDQ0LFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgLWAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdERhc2ggPSA0NSxcclxuXHQvKipcclxuXHQgKiBUaGUgYC5gIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRQZXJpb2QgPSA0NixcclxuXHQvKipcclxuXHQgKiBUaGUgYC9gIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRTbGFzaCA9IDQ3LFxyXG5cclxuXHREaWdpdDAgPSA0OCxcclxuXHREaWdpdDEgPSA0OSxcclxuXHREaWdpdDIgPSA1MCxcclxuXHREaWdpdDMgPSA1MSxcclxuXHREaWdpdDQgPSA1MixcclxuXHREaWdpdDUgPSA1MyxcclxuXHREaWdpdDYgPSA1NCxcclxuXHREaWdpdDcgPSA1NSxcclxuXHREaWdpdDggPSA1NixcclxuXHREaWdpdDkgPSA1NyxcclxuXHJcblx0LyoqXHJcblx0ICogVGhlIGA6YCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0Q29sb24gPSA1OCxcclxuXHQvKipcclxuXHQgKiBUaGUgYDtgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRTZW1pY29sb24gPSA1OSxcclxuXHQvKipcclxuXHQgKiBUaGUgYDxgIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRMZXNzVGhhbiA9IDYwLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgPWAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEVxdWFscyA9IDYxLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgPmAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEdyZWF0ZXJUaGFuID0gNjIsXHJcblx0LyoqXHJcblx0ICogVGhlIGA/YCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0UXVlc3Rpb25NYXJrID0gNjMsXHJcblx0LyoqXHJcblx0ICogVGhlIGBAYCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0QXRTaWduID0gNjQsXHJcblxyXG5cdEEgPSA2NSxcclxuXHRCID0gNjYsXHJcblx0QyA9IDY3LFxyXG5cdEQgPSA2OCxcclxuXHRFID0gNjksXHJcblx0RiA9IDcwLFxyXG5cdEcgPSA3MSxcclxuXHRIID0gNzIsXHJcblx0SSA9IDczLFxyXG5cdEogPSA3NCxcclxuXHRLID0gNzUsXHJcblx0TCA9IDc2LFxyXG5cdE0gPSA3NyxcclxuXHROID0gNzgsXHJcblx0TyA9IDc5LFxyXG5cdFAgPSA4MCxcclxuXHRRID0gODEsXHJcblx0UiA9IDgyLFxyXG5cdFMgPSA4MyxcclxuXHRUID0gODQsXHJcblx0VSA9IDg1LFxyXG5cdFYgPSA4NixcclxuXHRXID0gODcsXHJcblx0WCA9IDg4LFxyXG5cdFkgPSA4OSxcclxuXHRaID0gOTAsXHJcblxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgW2AgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdE9wZW5TcXVhcmVCcmFja2V0ID0gOTEsXHJcblx0LyoqXHJcblx0ICogVGhlIGBcXGAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEJhY2tzbGFzaCA9IDkyLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgXWAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdENsb3NlU3F1YXJlQnJhY2tldCA9IDkzLFxyXG5cdC8qKlxyXG5cdCAqIFRoZSBgXmAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdENhcmV0ID0gOTQsXHJcblx0LyoqXHJcblx0ICogVGhlIGBfYCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0VW5kZXJsaW5lID0gOTUsXHJcblx0LyoqXHJcblx0ICogVGhlIGBgKGApYGAgY2hhcmFjdGVyLlxyXG5cdCAqL1xyXG5cdEJhY2tUaWNrID0gOTYsXHJcblxyXG5cdGEgPSA5NyxcclxuXHRiID0gOTgsXHJcblx0YyA9IDk5LFxyXG5cdGQgPSAxMDAsXHJcblx0ZSA9IDEwMSxcclxuXHRmID0gMTAyLFxyXG5cdGcgPSAxMDMsXHJcblx0aCA9IDEwNCxcclxuXHRpID0gMTA1LFxyXG5cdGogPSAxMDYsXHJcblx0ayA9IDEwNyxcclxuXHRsID0gMTA4LFxyXG5cdG0gPSAxMDksXHJcblx0biA9IDExMCxcclxuXHRvID0gMTExLFxyXG5cdHAgPSAxMTIsXHJcblx0cSA9IDExMyxcclxuXHRyID0gMTE0LFxyXG5cdHMgPSAxMTUsXHJcblx0dCA9IDExNixcclxuXHR1ID0gMTE3LFxyXG5cdHYgPSAxMTgsXHJcblx0dyA9IDExOSxcclxuXHR4ID0gMTIwLFxyXG5cdHkgPSAxMjEsXHJcblx0eiA9IDEyMixcclxuXHJcblx0LyoqXHJcblx0ICogVGhlIGB7YCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0T3BlbkN1cmx5QnJhY2UgPSAxMjMsXHJcblx0LyoqXHJcblx0ICogVGhlIGB8YCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0UGlwZSA9IDEyNCxcclxuXHQvKipcclxuXHQgKiBUaGUgYH1gIGNoYXJhY3Rlci5cclxuXHQgKi9cclxuXHRDbG9zZUN1cmx5QnJhY2UgPSAxMjUsXHJcblx0LyoqXHJcblx0ICogVGhlIGB+YCBjaGFyYWN0ZXIuXHJcblx0ICovXHJcblx0VGlsZGUgPSAxMjYsXHJcblxyXG5cdFVfQ29tYmluaW5nX0dyYXZlX0FjY2VudCA9IDB4MDMwMCxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwMFx0Q29tYmluaW5nIEdyYXZlIEFjY2VudFxyXG5cdFVfQ29tYmluaW5nX0FjdXRlX0FjY2VudCA9IDB4MDMwMSxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwMVx0Q29tYmluaW5nIEFjdXRlIEFjY2VudFxyXG5cdFVfQ29tYmluaW5nX0NpcmN1bWZsZXhfQWNjZW50ID0gMHgwMzAyLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwMlx0Q29tYmluaW5nIENpcmN1bWZsZXggQWNjZW50XHJcblx0VV9Db21iaW5pbmdfVGlsZGUgPSAweDAzMDMsXHRcdFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzAzXHRDb21iaW5pbmcgVGlsZGVcclxuXHRVX0NvbWJpbmluZ19NYWNyb24gPSAweDAzMDQsXHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwNFx0Q29tYmluaW5nIE1hY3JvblxyXG5cdFVfQ29tYmluaW5nX092ZXJsaW5lID0gMHgwMzA1LFx0XHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMDVcdENvbWJpbmluZyBPdmVybGluZVxyXG5cdFVfQ29tYmluaW5nX0JyZXZlID0gMHgwMzA2LFx0XHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwNlx0Q29tYmluaW5nIEJyZXZlXHJcblx0VV9Db21iaW5pbmdfRG90X0Fib3ZlID0gMHgwMzA3LFx0XHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMDdcdENvbWJpbmluZyBEb3QgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19EaWFlcmVzaXMgPSAweDAzMDgsXHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwOFx0Q29tYmluaW5nIERpYWVyZXNpc1xyXG5cdFVfQ29tYmluaW5nX0hvb2tfQWJvdmUgPSAweDAzMDksXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMDlcdENvbWJpbmluZyBIb29rIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfUmluZ19BYm92ZSA9IDB4MDMwQSxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMwQVx0Q29tYmluaW5nIFJpbmcgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfQWN1dGVfQWNjZW50ID0gMHgwMzBCLFx0XHRcdFx0XHRcdC8vXHRVKzAzMEJcdENvbWJpbmluZyBEb3VibGUgQWN1dGUgQWNjZW50XHJcblx0VV9Db21iaW5pbmdfQ2Fyb24gPSAweDAzMEMsXHRcdFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzBDXHRDb21iaW5pbmcgQ2Fyb25cclxuXHRVX0NvbWJpbmluZ19WZXJ0aWNhbF9MaW5lX0Fib3ZlID0gMHgwMzBELFx0XHRcdFx0XHRcdC8vXHRVKzAzMERcdENvbWJpbmluZyBWZXJ0aWNhbCBMaW5lIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfRG91YmxlX1ZlcnRpY2FsX0xpbmVfQWJvdmUgPSAweDAzMEUsXHRcdFx0XHQvL1x0VSswMzBFXHRDb21iaW5pbmcgRG91YmxlIFZlcnRpY2FsIExpbmUgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfR3JhdmVfQWNjZW50ID0gMHgwMzBGLFx0XHRcdFx0XHRcdC8vXHRVKzAzMEZcdENvbWJpbmluZyBEb3VibGUgR3JhdmUgQWNjZW50XHJcblx0VV9Db21iaW5pbmdfQ2FuZHJhYmluZHUgPSAweDAzMTAsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMTBcdENvbWJpbmluZyBDYW5kcmFiaW5kdVxyXG5cdFVfQ29tYmluaW5nX0ludmVydGVkX0JyZXZlID0gMHgwMzExLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMxMVx0Q29tYmluaW5nIEludmVydGVkIEJyZXZlXHJcblx0VV9Db21iaW5pbmdfVHVybmVkX0NvbW1hX0Fib3ZlID0gMHgwMzEyLFx0XHRcdFx0XHRcdC8vXHRVKzAzMTJcdENvbWJpbmluZyBUdXJuZWQgQ29tbWEgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19Db21tYV9BYm92ZSA9IDB4MDMxMyxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMxM1x0Q29tYmluaW5nIENvbW1hIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfUmV2ZXJzZWRfQ29tbWFfQWJvdmUgPSAweDAzMTQsXHRcdFx0XHRcdFx0Ly9cdFUrMDMxNFx0Q29tYmluaW5nIFJldmVyc2VkIENvbW1hIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfQ29tbWFfQWJvdmVfUmlnaHQgPSAweDAzMTUsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzE1XHRDb21iaW5pbmcgQ29tbWEgQWJvdmUgUmlnaHRcclxuXHRVX0NvbWJpbmluZ19HcmF2ZV9BY2NlbnRfQmVsb3cgPSAweDAzMTYsXHRcdFx0XHRcdFx0Ly9cdFUrMDMxNlx0Q29tYmluaW5nIEdyYXZlIEFjY2VudCBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0FjdXRlX0FjY2VudF9CZWxvdyA9IDB4MDMxNyxcdFx0XHRcdFx0XHQvL1x0VSswMzE3XHRDb21iaW5pbmcgQWN1dGUgQWNjZW50IEJlbG93XHJcblx0VV9Db21iaW5pbmdfTGVmdF9UYWNrX0JlbG93ID0gMHgwMzE4LFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMxOFx0Q29tYmluaW5nIExlZnQgVGFjayBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1JpZ2h0X1RhY2tfQmVsb3cgPSAweDAzMTksXHRcdFx0XHRcdFx0XHQvL1x0VSswMzE5XHRDb21iaW5pbmcgUmlnaHQgVGFjayBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0xlZnRfQW5nbGVfQWJvdmUgPSAweDAzMUEsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzFBXHRDb21iaW5pbmcgTGVmdCBBbmdsZSBBYm92ZVxyXG5cdFVfQ29tYmluaW5nX0hvcm4gPSAweDAzMUIsXHRcdFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzFCXHRDb21iaW5pbmcgSG9yblxyXG5cdFVfQ29tYmluaW5nX0xlZnRfSGFsZl9SaW5nX0JlbG93ID0gMHgwMzFDLFx0XHRcdFx0XHRcdC8vXHRVKzAzMUNcdENvbWJpbmluZyBMZWZ0IEhhbGYgUmluZyBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1VwX1RhY2tfQmVsb3cgPSAweDAzMUQsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMURcdENvbWJpbmluZyBVcCBUYWNrIEJlbG93XHJcblx0VV9Db21iaW5pbmdfRG93bl9UYWNrX0JlbG93ID0gMHgwMzFFLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMxRVx0Q29tYmluaW5nIERvd24gVGFjayBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1BsdXNfU2lnbl9CZWxvdyA9IDB4MDMxRixcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMUZcdENvbWJpbmluZyBQbHVzIFNpZ24gQmVsb3dcclxuXHRVX0NvbWJpbmluZ19NaW51c19TaWduX0JlbG93ID0gMHgwMzIwLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMyMFx0Q29tYmluaW5nIE1pbnVzIFNpZ24gQmVsb3dcclxuXHRVX0NvbWJpbmluZ19QYWxhdGFsaXplZF9Ib29rX0JlbG93ID0gMHgwMzIxLFx0XHRcdFx0XHQvL1x0VSswMzIxXHRDb21iaW5pbmcgUGFsYXRhbGl6ZWQgSG9vayBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1JldHJvZmxleF9Ib29rX0JlbG93ID0gMHgwMzIyLFx0XHRcdFx0XHRcdC8vXHRVKzAzMjJcdENvbWJpbmluZyBSZXRyb2ZsZXggSG9vayBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0RvdF9CZWxvdyA9IDB4MDMyMyxcdFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzIzXHRDb21iaW5pbmcgRG90IEJlbG93XHJcblx0VV9Db21iaW5pbmdfRGlhZXJlc2lzX0JlbG93ID0gMHgwMzI0LFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMyNFx0Q29tYmluaW5nIERpYWVyZXNpcyBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1JpbmdfQmVsb3cgPSAweDAzMjUsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMjVcdENvbWJpbmluZyBSaW5nIEJlbG93XHJcblx0VV9Db21iaW5pbmdfQ29tbWFfQmVsb3cgPSAweDAzMjYsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMjZcdENvbWJpbmluZyBDb21tYSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0NlZGlsbGEgPSAweDAzMjcsXHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMyN1x0Q29tYmluaW5nIENlZGlsbGFcclxuXHRVX0NvbWJpbmluZ19PZ29uZWsgPSAweDAzMjgsXHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMyOFx0Q29tYmluaW5nIE9nb25la1xyXG5cdFVfQ29tYmluaW5nX1ZlcnRpY2FsX0xpbmVfQmVsb3cgPSAweDAzMjksXHRcdFx0XHRcdFx0Ly9cdFUrMDMyOVx0Q29tYmluaW5nIFZlcnRpY2FsIExpbmUgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19CcmlkZ2VfQmVsb3cgPSAweDAzMkEsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMkFcdENvbWJpbmluZyBCcmlkZ2UgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19JbnZlcnRlZF9Eb3VibGVfQXJjaF9CZWxvdyA9IDB4MDMyQixcdFx0XHRcdC8vXHRVKzAzMkJcdENvbWJpbmluZyBJbnZlcnRlZCBEb3VibGUgQXJjaCBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0Nhcm9uX0JlbG93ID0gMHgwMzJDLFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzJDXHRDb21iaW5pbmcgQ2Fyb24gQmVsb3dcclxuXHRVX0NvbWJpbmluZ19DaXJjdW1mbGV4X0FjY2VudF9CZWxvdyA9IDB4MDMyRCxcdFx0XHRcdFx0Ly9cdFUrMDMyRFx0Q29tYmluaW5nIENpcmN1bWZsZXggQWNjZW50IEJlbG93XHJcblx0VV9Db21iaW5pbmdfQnJldmVfQmVsb3cgPSAweDAzMkUsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMkVcdENvbWJpbmluZyBCcmV2ZSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0ludmVydGVkX0JyZXZlX0JlbG93ID0gMHgwMzJGLFx0XHRcdFx0XHRcdC8vXHRVKzAzMkZcdENvbWJpbmluZyBJbnZlcnRlZCBCcmV2ZSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1RpbGRlX0JlbG93ID0gMHgwMzMwLFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzMwXHRDb21iaW5pbmcgVGlsZGUgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19NYWNyb25fQmVsb3cgPSAweDAzMzEsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzMzFcdENvbWJpbmluZyBNYWNyb24gQmVsb3dcclxuXHRVX0NvbWJpbmluZ19Mb3dfTGluZSA9IDB4MDMzMixcdFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzMyXHRDb21iaW5pbmcgTG93IExpbmVcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfTG93X0xpbmUgPSAweDAzMzMsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzMzXHRDb21iaW5pbmcgRG91YmxlIExvdyBMaW5lXHJcblx0VV9Db21iaW5pbmdfVGlsZGVfT3ZlcmxheSA9IDB4MDMzNCxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMzNFx0Q29tYmluaW5nIFRpbGRlIE92ZXJsYXlcclxuXHRVX0NvbWJpbmluZ19TaG9ydF9TdHJva2VfT3ZlcmxheSA9IDB4MDMzNSxcdFx0XHRcdFx0XHQvL1x0VSswMzM1XHRDb21iaW5pbmcgU2hvcnQgU3Ryb2tlIE92ZXJsYXlcclxuXHRVX0NvbWJpbmluZ19Mb25nX1N0cm9rZV9PdmVybGF5ID0gMHgwMzM2LFx0XHRcdFx0XHRcdC8vXHRVKzAzMzZcdENvbWJpbmluZyBMb25nIFN0cm9rZSBPdmVybGF5XHJcblx0VV9Db21iaW5pbmdfU2hvcnRfU29saWR1c19PdmVybGF5ID0gMHgwMzM3LFx0XHRcdFx0XHRcdC8vXHRVKzAzMzdcdENvbWJpbmluZyBTaG9ydCBTb2xpZHVzIE92ZXJsYXlcclxuXHRVX0NvbWJpbmluZ19Mb25nX1NvbGlkdXNfT3ZlcmxheSA9IDB4MDMzOCxcdFx0XHRcdFx0XHQvL1x0VSswMzM4XHRDb21iaW5pbmcgTG9uZyBTb2xpZHVzIE92ZXJsYXlcclxuXHRVX0NvbWJpbmluZ19SaWdodF9IYWxmX1JpbmdfQmVsb3cgPSAweDAzMzksXHRcdFx0XHRcdFx0Ly9cdFUrMDMzOVx0Q29tYmluaW5nIFJpZ2h0IEhhbGYgUmluZyBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0ludmVydGVkX0JyaWRnZV9CZWxvdyA9IDB4MDMzQSxcdFx0XHRcdFx0XHQvL1x0VSswMzNBXHRDb21iaW5pbmcgSW52ZXJ0ZWQgQnJpZGdlIEJlbG93XHJcblx0VV9Db21iaW5pbmdfU3F1YXJlX0JlbG93ID0gMHgwMzNCLFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzNCXHRDb21iaW5pbmcgU3F1YXJlIEJlbG93XHJcblx0VV9Db21iaW5pbmdfU2VhZ3VsbF9CZWxvdyA9IDB4MDMzQyxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDMzQ1x0Q29tYmluaW5nIFNlYWd1bGwgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19YX0Fib3ZlID0gMHgwMzNELFx0XHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzM0RcdENvbWJpbmluZyBYIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfVmVydGljYWxfVGlsZGUgPSAweDAzM0UsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzNFXHRDb21iaW5pbmcgVmVydGljYWwgVGlsZGVcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfT3ZlcmxpbmUgPSAweDAzM0YsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzNGXHRDb21iaW5pbmcgRG91YmxlIE92ZXJsaW5lXHJcblx0VV9Db21iaW5pbmdfR3JhdmVfVG9uZV9NYXJrID0gMHgwMzQwLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM0MFx0Q29tYmluaW5nIEdyYXZlIFRvbmUgTWFya1xyXG5cdFVfQ29tYmluaW5nX0FjdXRlX1RvbmVfTWFyayA9IDB4MDM0MSxcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNDFcdENvbWJpbmluZyBBY3V0ZSBUb25lIE1hcmtcclxuXHRVX0NvbWJpbmluZ19HcmVla19QZXJpc3BvbWVuaSA9IDB4MDM0MixcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNDJcdENvbWJpbmluZyBHcmVlayBQZXJpc3BvbWVuaVxyXG5cdFVfQ29tYmluaW5nX0dyZWVrX0tvcm9uaXMgPSAweDAzNDMsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNDNcdENvbWJpbmluZyBHcmVlayBLb3JvbmlzXHJcblx0VV9Db21iaW5pbmdfR3JlZWtfRGlhbHl0aWthX1Rvbm9zID0gMHgwMzQ0LFx0XHRcdFx0XHRcdC8vXHRVKzAzNDRcdENvbWJpbmluZyBHcmVlayBEaWFseXRpa2EgVG9ub3NcclxuXHRVX0NvbWJpbmluZ19HcmVla19ZcG9nZWdyYW1tZW5pID0gMHgwMzQ1LFx0XHRcdFx0XHRcdC8vXHRVKzAzNDVcdENvbWJpbmluZyBHcmVlayBZcG9nZWdyYW1tZW5pXHJcblx0VV9Db21iaW5pbmdfQnJpZGdlX0Fib3ZlID0gMHgwMzQ2LFx0XHRcdFx0XHRcdFx0XHQvL1x0VSswMzQ2XHRDb21iaW5pbmcgQnJpZGdlIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfRXF1YWxzX1NpZ25fQmVsb3cgPSAweDAzNDcsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzQ3XHRDb21iaW5pbmcgRXF1YWxzIFNpZ24gQmVsb3dcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfVmVydGljYWxfTGluZV9CZWxvdyA9IDB4MDM0OCxcdFx0XHRcdC8vXHRVKzAzNDhcdENvbWJpbmluZyBEb3VibGUgVmVydGljYWwgTGluZSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0xlZnRfQW5nbGVfQmVsb3cgPSAweDAzNDksXHRcdFx0XHRcdFx0XHQvL1x0VSswMzQ5XHRDb21iaW5pbmcgTGVmdCBBbmdsZSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX05vdF9UaWxkZV9BYm92ZSA9IDB4MDM0QSxcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNEFcdENvbWJpbmluZyBOb3QgVGlsZGUgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19Ib21vdGhldGljX0Fib3ZlID0gMHgwMzRCLFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM0Qlx0Q29tYmluaW5nIEhvbW90aGV0aWMgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19BbG1vc3RfRXF1YWxfVG9fQWJvdmUgPSAweDAzNEMsXHRcdFx0XHRcdFx0Ly9cdFUrMDM0Q1x0Q29tYmluaW5nIEFsbW9zdCBFcXVhbCBUbyBBYm92ZVxyXG5cdFVfQ29tYmluaW5nX0xlZnRfUmlnaHRfQXJyb3dfQmVsb3cgPSAweDAzNEQsXHRcdFx0XHRcdC8vXHRVKzAzNERcdENvbWJpbmluZyBMZWZ0IFJpZ2h0IEFycm93IEJlbG93XHJcblx0VV9Db21iaW5pbmdfVXB3YXJkc19BcnJvd19CZWxvdyA9IDB4MDM0RSxcdFx0XHRcdFx0XHQvL1x0VSswMzRFXHRDb21iaW5pbmcgVXB3YXJkcyBBcnJvdyBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0dyYXBoZW1lX0pvaW5lciA9IDB4MDM0RixcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNEZcdENvbWJpbmluZyBHcmFwaGVtZSBKb2luZXJcclxuXHRVX0NvbWJpbmluZ19SaWdodF9BcnJvd2hlYWRfQWJvdmUgPSAweDAzNTAsXHRcdFx0XHRcdFx0Ly9cdFUrMDM1MFx0Q29tYmluaW5nIFJpZ2h0IEFycm93aGVhZCBBYm92ZVxyXG5cdFVfQ29tYmluaW5nX0xlZnRfSGFsZl9SaW5nX0Fib3ZlID0gMHgwMzUxLFx0XHRcdFx0XHRcdC8vXHRVKzAzNTFcdENvbWJpbmluZyBMZWZ0IEhhbGYgUmluZyBBYm92ZVxyXG5cdFVfQ29tYmluaW5nX0Zlcm1hdGEgPSAweDAzNTIsXHRcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM1Mlx0Q29tYmluaW5nIEZlcm1hdGFcclxuXHRVX0NvbWJpbmluZ19YX0JlbG93ID0gMHgwMzUzLFx0XHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNTNcdENvbWJpbmluZyBYIEJlbG93XHJcblx0VV9Db21iaW5pbmdfTGVmdF9BcnJvd2hlYWRfQmVsb3cgPSAweDAzNTQsXHRcdFx0XHRcdFx0Ly9cdFUrMDM1NFx0Q29tYmluaW5nIExlZnQgQXJyb3doZWFkIEJlbG93XHJcblx0VV9Db21iaW5pbmdfUmlnaHRfQXJyb3doZWFkX0JlbG93ID0gMHgwMzU1LFx0XHRcdFx0XHRcdC8vXHRVKzAzNTVcdENvbWJpbmluZyBSaWdodCBBcnJvd2hlYWQgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19SaWdodF9BcnJvd2hlYWRfQW5kX1VwX0Fycm93aGVhZF9CZWxvdyA9IDB4MDM1NixcdC8vXHRVKzAzNTZcdENvbWJpbmluZyBSaWdodCBBcnJvd2hlYWQgQW5kIFVwIEFycm93aGVhZCBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX1JpZ2h0X0hhbGZfUmluZ19BYm92ZSA9IDB4MDM1NyxcdFx0XHRcdFx0XHQvL1x0VSswMzU3XHRDb21iaW5pbmcgUmlnaHQgSGFsZiBSaW5nIEFib3ZlXHJcblx0VV9Db21iaW5pbmdfRG90X0Fib3ZlX1JpZ2h0ID0gMHgwMzU4LFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM1OFx0Q29tYmluaW5nIERvdCBBYm92ZSBSaWdodFxyXG5cdFVfQ29tYmluaW5nX0FzdGVyaXNrX0JlbG93ID0gMHgwMzU5LFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM1OVx0Q29tYmluaW5nIEFzdGVyaXNrIEJlbG93XHJcblx0VV9Db21iaW5pbmdfRG91YmxlX1JpbmdfQmVsb3cgPSAweDAzNUEsXHRcdFx0XHRcdFx0XHQvL1x0VSswMzVBXHRDb21iaW5pbmcgRG91YmxlIFJpbmcgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19aaWd6YWdfQWJvdmUgPSAweDAzNUIsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNUJcdENvbWJpbmluZyBaaWd6YWcgQWJvdmVcclxuXHRVX0NvbWJpbmluZ19Eb3VibGVfQnJldmVfQmVsb3cgPSAweDAzNUMsXHRcdFx0XHRcdFx0Ly9cdFUrMDM1Q1x0Q29tYmluaW5nIERvdWJsZSBCcmV2ZSBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0RvdWJsZV9CcmV2ZSA9IDB4MDM1RCxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM1RFx0Q29tYmluaW5nIERvdWJsZSBCcmV2ZVxyXG5cdFVfQ29tYmluaW5nX0RvdWJsZV9NYWNyb24gPSAweDAzNUUsXHRcdFx0XHRcdFx0XHRcdC8vXHRVKzAzNUVcdENvbWJpbmluZyBEb3VibGUgTWFjcm9uXHJcblx0VV9Db21iaW5pbmdfRG91YmxlX01hY3Jvbl9CZWxvdyA9IDB4MDM1RixcdFx0XHRcdFx0XHQvL1x0VSswMzVGXHRDb21iaW5pbmcgRG91YmxlIE1hY3JvbiBCZWxvd1xyXG5cdFVfQ29tYmluaW5nX0RvdWJsZV9UaWxkZSA9IDB4MDM2MCxcdFx0XHRcdFx0XHRcdFx0Ly9cdFUrMDM2MFx0Q29tYmluaW5nIERvdWJsZSBUaWxkZVxyXG5cdFVfQ29tYmluaW5nX0RvdWJsZV9JbnZlcnRlZF9CcmV2ZSA9IDB4MDM2MSxcdFx0XHRcdFx0XHQvL1x0VSswMzYxXHRDb21iaW5pbmcgRG91YmxlIEludmVydGVkIEJyZXZlXHJcblx0VV9Db21iaW5pbmdfRG91YmxlX1JpZ2h0d2FyZHNfQXJyb3dfQmVsb3cgPSAweDAzNjIsXHRcdFx0XHQvL1x0VSswMzYyXHRDb21iaW5pbmcgRG91YmxlIFJpZ2h0d2FyZHMgQXJyb3cgQmVsb3dcclxuXHRVX0NvbWJpbmluZ19MYXRpbl9TbWFsbF9MZXR0ZXJfQSA9IDB4MDM2MywgXHRcdFx0XHRcdFx0Ly9cdFUrMDM2M1x0Q29tYmluaW5nIExhdGluIFNtYWxsIExldHRlciBBXHJcblx0VV9Db21iaW5pbmdfTGF0aW5fU21hbGxfTGV0dGVyX0UgPSAweDAzNjQsIFx0XHRcdFx0XHRcdC8vXHRVKzAzNjRcdENvbWJpbmluZyBMYXRpbiBTbWFsbCBMZXR0ZXIgRVxyXG5cdFVfQ29tYmluaW5nX0xhdGluX1NtYWxsX0xldHRlcl9JID0gMHgwMzY1LCBcdFx0XHRcdFx0XHQvL1x0VSswMzY1XHRDb21iaW5pbmcgTGF0aW4gU21hbGwgTGV0dGVyIElcclxuXHRVX0NvbWJpbmluZ19MYXRpbl9TbWFsbF9MZXR0ZXJfTyA9IDB4MDM2NiwgXHRcdFx0XHRcdFx0Ly9cdFUrMDM2Nlx0Q29tYmluaW5nIExhdGluIFNtYWxsIExldHRlciBPXHJcblx0VV9Db21iaW5pbmdfTGF0aW5fU21hbGxfTGV0dGVyX1UgPSAweDAzNjcsIFx0XHRcdFx0XHRcdC8vXHRVKzAzNjdcdENvbWJpbmluZyBMYXRpbiBTbWFsbCBMZXR0ZXIgVVxyXG5cdFVfQ29tYmluaW5nX0xhdGluX1NtYWxsX0xldHRlcl9DID0gMHgwMzY4LCBcdFx0XHRcdFx0XHQvL1x0VSswMzY4XHRDb21iaW5pbmcgTGF0aW4gU21hbGwgTGV0dGVyIENcclxuXHRVX0NvbWJpbmluZ19MYXRpbl9TbWFsbF9MZXR0ZXJfRCA9IDB4MDM2OSwgXHRcdFx0XHRcdFx0Ly9cdFUrMDM2OVx0Q29tYmluaW5nIExhdGluIFNtYWxsIExldHRlciBEXHJcblx0VV9Db21iaW5pbmdfTGF0aW5fU21hbGxfTGV0dGVyX0ggPSAweDAzNkEsIFx0XHRcdFx0XHRcdC8vXHRVKzAzNkFcdENvbWJpbmluZyBMYXRpbiBTbWFsbCBMZXR0ZXIgSFxyXG5cdFVfQ29tYmluaW5nX0xhdGluX1NtYWxsX0xldHRlcl9NID0gMHgwMzZCLCBcdFx0XHRcdFx0XHQvL1x0VSswMzZCXHRDb21iaW5pbmcgTGF0aW4gU21hbGwgTGV0dGVyIE1cclxuXHRVX0NvbWJpbmluZ19MYXRpbl9TbWFsbF9MZXR0ZXJfUiA9IDB4MDM2QywgXHRcdFx0XHRcdFx0Ly9cdFUrMDM2Q1x0Q29tYmluaW5nIExhdGluIFNtYWxsIExldHRlciBSXHJcblx0VV9Db21iaW5pbmdfTGF0aW5fU21hbGxfTGV0dGVyX1QgPSAweDAzNkQsIFx0XHRcdFx0XHRcdC8vXHRVKzAzNkRcdENvbWJpbmluZyBMYXRpbiBTbWFsbCBMZXR0ZXIgVFxyXG5cdFVfQ29tYmluaW5nX0xhdGluX1NtYWxsX0xldHRlcl9WID0gMHgwMzZFLCBcdFx0XHRcdFx0XHQvL1x0VSswMzZFXHRDb21iaW5pbmcgTGF0aW4gU21hbGwgTGV0dGVyIFZcclxuXHRVX0NvbWJpbmluZ19MYXRpbl9TbWFsbF9MZXR0ZXJfWCA9IDB4MDM2RiwgXHRcdFx0XHRcdFx0Ly9cdFUrMDM2Rlx0Q29tYmluaW5nIExhdGluIFNtYWxsIExldHRlciBYXHJcblxyXG5cdC8qKlxyXG5cdCAqIFVuaWNvZGUgQ2hhcmFjdGVyICdMSU5FIFNFUEFSQVRPUicgKFUrMjAyOClcclxuXHQgKiBodHRwOi8vd3d3LmZpbGVmb3JtYXQuaW5mby9pbmZvL3VuaWNvZGUvY2hhci8yMDI4L2luZGV4Lmh0bVxyXG5cdCAqL1xyXG5cdExJTkVfU0VQQVJBVE9SID0gMHgyMDI4LFxyXG5cdC8qKlxyXG5cdCAqIFVuaWNvZGUgQ2hhcmFjdGVyICdQQVJBR1JBUEggU0VQQVJBVE9SJyAoVSsyMDI5KVxyXG5cdCAqIGh0dHA6Ly93d3cuZmlsZWZvcm1hdC5pbmZvL2luZm8vdW5pY29kZS9jaGFyLzIwMjkvaW5kZXguaHRtXHJcblx0ICovXHJcblx0UEFSQUdSQVBIX1NFUEFSQVRPUiA9IDB4MjAyOSxcclxuXHQvKipcclxuXHQgKiBVbmljb2RlIENoYXJhY3RlciAnTkVYVCBMSU5FJyAoVSswMDg1KVxyXG5cdCAqIGh0dHA6Ly93d3cuZmlsZWZvcm1hdC5pbmZvL2luZm8vdW5pY29kZS9jaGFyLzAwODUvaW5kZXguaHRtXHJcblx0ICovXHJcblx0TkVYVF9MSU5FID0gMHgwMDg1LFxyXG5cclxuXHQvLyBodHRwOi8vd3d3LmZpbGVmb3JtYXQuaW5mby9pbmZvL3VuaWNvZGUvY2F0ZWdvcnkvU2svbGlzdC5odG1cclxuXHRVX0NJUkNVTUZMRVggPSAweDAwNUUsXHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSswMDVFXHRDSVJDVU1GTEVYXHJcblx0VV9HUkFWRV9BQ0NFTlQgPSAweDAwNjAsXHRcdFx0XHRcdFx0XHRcdC8vIFUrMDA2MFx0R1JBVkUgQUNDRU5UXHJcblx0VV9ESUFFUkVTSVMgPSAweDAwQTgsXHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSswMEE4XHRESUFFUkVTSVNcclxuXHRVX01BQ1JPTiA9IDB4MDBBRixcdFx0XHRcdFx0XHRcdFx0XHRcdC8vIFUrMDBBRlx0TUFDUk9OXHJcblx0VV9BQ1VURV9BQ0NFTlQgPSAweDAwQjQsXHRcdFx0XHRcdFx0XHRcdC8vIFUrMDBCNFx0QUNVVEUgQUNDRU5UXHJcblx0VV9DRURJTExBID0gMHgwMEI4LFx0XHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSswMEI4XHRDRURJTExBXHJcblx0VV9NT0RJRklFUl9MRVRURVJfTEVGVF9BUlJPV0hFQUQgPSAweDAyQzIsXHRcdFx0XHQvLyBVKzAyQzJcdE1PRElGSUVSIExFVFRFUiBMRUZUIEFSUk9XSEVBRFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX1JJR0hUX0FSUk9XSEVBRCA9IDB4MDJDMyxcdFx0XHRcdC8vIFUrMDJDM1x0TU9ESUZJRVIgTEVUVEVSIFJJR0hUIEFSUk9XSEVBRFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX1VQX0FSUk9XSEVBRCA9IDB4MDJDNCxcdFx0XHRcdC8vIFUrMDJDNFx0TU9ESUZJRVIgTEVUVEVSIFVQIEFSUk9XSEVBRFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0RPV05fQVJST1dIRUFEID0gMHgwMkM1LFx0XHRcdFx0Ly8gVSswMkM1XHRNT0RJRklFUiBMRVRURVIgRE9XTiBBUlJPV0hFQURcclxuXHRVX01PRElGSUVSX0xFVFRFUl9DRU5UUkVEX1JJR0hUX0hBTEZfUklORyA9IDB4MDJEMixcdFx0Ly8gVSswMkQyXHRNT0RJRklFUiBMRVRURVIgQ0VOVFJFRCBSSUdIVCBIQUxGIFJJTkdcclxuXHRVX01PRElGSUVSX0xFVFRFUl9DRU5UUkVEX0xFRlRfSEFMRl9SSU5HID0gMHgwMkQzLFx0XHQvLyBVKzAyRDNcdE1PRElGSUVSIExFVFRFUiBDRU5UUkVEIExFRlQgSEFMRiBSSU5HXHJcblx0VV9NT0RJRklFUl9MRVRURVJfVVBfVEFDSyA9IDB4MDJENCxcdFx0XHRcdFx0XHQvLyBVKzAyRDRcdE1PRElGSUVSIExFVFRFUiBVUCBUQUNLXHJcblx0VV9NT0RJRklFUl9MRVRURVJfRE9XTl9UQUNLID0gMHgwMkQ1LFx0XHRcdFx0XHQvLyBVKzAyRDVcdE1PRElGSUVSIExFVFRFUiBET1dOIFRBQ0tcclxuXHRVX01PRElGSUVSX0xFVFRFUl9QTFVTX1NJR04gPSAweDAyRDYsXHRcdFx0XHRcdC8vIFUrMDJENlx0TU9ESUZJRVIgTEVUVEVSIFBMVVMgU0lHTlxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX01JTlVTX1NJR04gPSAweDAyRDcsXHRcdFx0XHRcdC8vIFUrMDJEN1x0TU9ESUZJRVIgTEVUVEVSIE1JTlVTIFNJR05cclxuXHRVX0JSRVZFID0gMHgwMkQ4LFx0XHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSswMkQ4XHRCUkVWRVxyXG5cdFVfRE9UX0FCT1ZFID0gMHgwMkQ5LFx0XHRcdFx0XHRcdFx0XHRcdC8vIFUrMDJEOVx0RE9UIEFCT1ZFXHJcblx0VV9SSU5HX0FCT1ZFID0gMHgwMkRBLFx0XHRcdFx0XHRcdFx0XHRcdC8vIFUrMDJEQVx0UklORyBBQk9WRVxyXG5cdFVfT0dPTkVLID0gMHgwMkRCLFx0XHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSswMkRCXHRPR09ORUtcclxuXHRVX1NNQUxMX1RJTERFID0gMHgwMkRDLFx0XHRcdFx0XHRcdFx0XHRcdC8vIFUrMDJEQ1x0U01BTEwgVElMREVcclxuXHRVX0RPVUJMRV9BQ1VURV9BQ0NFTlQgPSAweDAyREQsXHRcdFx0XHRcdFx0XHQvLyBVKzAyRERcdERPVUJMRSBBQ1VURSBBQ0NFTlRcclxuXHRVX01PRElGSUVSX0xFVFRFUl9SSE9USUNfSE9PSyA9IDB4MDJERSxcdFx0XHRcdFx0Ly8gVSswMkRFXHRNT0RJRklFUiBMRVRURVIgUkhPVElDIEhPT0tcclxuXHRVX01PRElGSUVSX0xFVFRFUl9DUk9TU19BQ0NFTlQgPSAweDAyREYsXHRcdFx0XHQvLyBVKzAyREZcdE1PRElGSUVSIExFVFRFUiBDUk9TUyBBQ0NFTlRcclxuXHRVX01PRElGSUVSX0xFVFRFUl9FWFRSQV9ISUdIX1RPTkVfQkFSID0gMHgwMkU1LFx0XHRcdC8vIFUrMDJFNVx0TU9ESUZJRVIgTEVUVEVSIEVYVFJBLUhJR0ggVE9ORSBCQVJcclxuXHRVX01PRElGSUVSX0xFVFRFUl9ISUdIX1RPTkVfQkFSID0gMHgwMkU2LFx0XHRcdFx0Ly8gVSswMkU2XHRNT0RJRklFUiBMRVRURVIgSElHSCBUT05FIEJBUlxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX01JRF9UT05FX0JBUiA9IDB4MDJFNyxcdFx0XHRcdC8vIFUrMDJFN1x0TU9ESUZJRVIgTEVUVEVSIE1JRCBUT05FIEJBUlxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0xPV19UT05FX0JBUiA9IDB4MDJFOCxcdFx0XHRcdC8vIFUrMDJFOFx0TU9ESUZJRVIgTEVUVEVSIExPVyBUT05FIEJBUlxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0VYVFJBX0xPV19UT05FX0JBUiA9IDB4MDJFOSxcdFx0XHQvLyBVKzAyRTlcdE1PRElGSUVSIExFVFRFUiBFWFRSQS1MT1cgVE9ORSBCQVJcclxuXHRVX01PRElGSUVSX0xFVFRFUl9ZSU5fREVQQVJUSU5HX1RPTkVfTUFSSyA9IDB4MDJFQSxcdFx0Ly8gVSswMkVBXHRNT0RJRklFUiBMRVRURVIgWUlOIERFUEFSVElORyBUT05FIE1BUktcclxuXHRVX01PRElGSUVSX0xFVFRFUl9ZQU5HX0RFUEFSVElOR19UT05FX01BUksgPSAweDAyRUIsXHQvLyBVKzAyRUJcdE1PRElGSUVSIExFVFRFUiBZQU5HIERFUEFSVElORyBUT05FIE1BUktcclxuXHRVX01PRElGSUVSX0xFVFRFUl9VTkFTUElSQVRFRCA9IDB4MDJFRCxcdFx0XHRcdFx0Ly8gVSswMkVEXHRNT0RJRklFUiBMRVRURVIgVU5BU1BJUkFURURcclxuXHRVX01PRElGSUVSX0xFVFRFUl9MT1dfRE9XTl9BUlJPV0hFQUQgPSAweDAyRUYsXHRcdFx0Ly8gVSswMkVGXHRNT0RJRklFUiBMRVRURVIgTE9XIERPV04gQVJST1dIRUFEXHJcblx0VV9NT0RJRklFUl9MRVRURVJfTE9XX1VQX0FSUk9XSEVBRCA9IDB4MDJGMCxcdFx0XHQvLyBVKzAyRjBcdE1PRElGSUVSIExFVFRFUiBMT1cgVVAgQVJST1dIRUFEXHJcblx0VV9NT0RJRklFUl9MRVRURVJfTE9XX0xFRlRfQVJST1dIRUFEID0gMHgwMkYxLFx0XHRcdC8vIFUrMDJGMVx0TU9ESUZJRVIgTEVUVEVSIExPVyBMRUZUIEFSUk9XSEVBRFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0xPV19SSUdIVF9BUlJPV0hFQUQgPSAweDAyRjIsXHRcdFx0Ly8gVSswMkYyXHRNT0RJRklFUiBMRVRURVIgTE9XIFJJR0hUIEFSUk9XSEVBRFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0xPV19SSU5HID0gMHgwMkYzLFx0XHRcdFx0XHQvLyBVKzAyRjNcdE1PRElGSUVSIExFVFRFUiBMT1cgUklOR1xyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX01JRERMRV9HUkFWRV9BQ0NFTlQgPSAweDAyRjQsXHRcdFx0Ly8gVSswMkY0XHRNT0RJRklFUiBMRVRURVIgTUlERExFIEdSQVZFIEFDQ0VOVFxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX01JRERMRV9ET1VCTEVfR1JBVkVfQUNDRU5UID0gMHgwMkY1LFx0Ly8gVSswMkY1XHRNT0RJRklFUiBMRVRURVIgTUlERExFIERPVUJMRSBHUkFWRSBBQ0NFTlRcclxuXHRVX01PRElGSUVSX0xFVFRFUl9NSURETEVfRE9VQkxFX0FDVVRFX0FDQ0VOVCA9IDB4MDJGNixcdC8vIFUrMDJGNlx0TU9ESUZJRVIgTEVUVEVSIE1JRERMRSBET1VCTEUgQUNVVEUgQUNDRU5UXHJcblx0VV9NT0RJRklFUl9MRVRURVJfTE9XX1RJTERFID0gMHgwMkY3LFx0XHRcdFx0XHQvLyBVKzAyRjdcdE1PRElGSUVSIExFVFRFUiBMT1cgVElMREVcclxuXHRVX01PRElGSUVSX0xFVFRFUl9SQUlTRURfQ09MT04gPSAweDAyRjgsXHRcdFx0XHQvLyBVKzAyRjhcdE1PRElGSUVSIExFVFRFUiBSQUlTRUQgQ09MT05cclxuXHRVX01PRElGSUVSX0xFVFRFUl9CRUdJTl9ISUdIX1RPTkUgPSAweDAyRjksXHRcdFx0XHQvLyBVKzAyRjlcdE1PRElGSUVSIExFVFRFUiBCRUdJTiBISUdIIFRPTkVcclxuXHRVX01PRElGSUVSX0xFVFRFUl9FTkRfSElHSF9UT05FID0gMHgwMkZBLFx0XHRcdFx0Ly8gVSswMkZBXHRNT0RJRklFUiBMRVRURVIgRU5EIEhJR0ggVE9ORVxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX0JFR0lOX0xPV19UT05FID0gMHgwMkZCLFx0XHRcdFx0Ly8gVSswMkZCXHRNT0RJRklFUiBMRVRURVIgQkVHSU4gTE9XIFRPTkVcclxuXHRVX01PRElGSUVSX0xFVFRFUl9FTkRfTE9XX1RPTkUgPSAweDAyRkMsXHRcdFx0XHQvLyBVKzAyRkNcdE1PRElGSUVSIExFVFRFUiBFTkQgTE9XIFRPTkVcclxuXHRVX01PRElGSUVSX0xFVFRFUl9TSEVMRiA9IDB4MDJGRCxcdFx0XHRcdFx0XHQvLyBVKzAyRkRcdE1PRElGSUVSIExFVFRFUiBTSEVMRlxyXG5cdFVfTU9ESUZJRVJfTEVUVEVSX09QRU5fU0hFTEYgPSAweDAyRkUsXHRcdFx0XHRcdC8vIFUrMDJGRVx0TU9ESUZJRVIgTEVUVEVSIE9QRU4gU0hFTEZcclxuXHRVX01PRElGSUVSX0xFVFRFUl9MT1dfTEVGVF9BUlJPVyA9IDB4MDJGRixcdFx0XHRcdC8vIFUrMDJGRlx0TU9ESUZJRVIgTEVUVEVSIExPVyBMRUZUIEFSUk9XXHJcblx0VV9HUkVFS19MT1dFUl9OVU1FUkFMX1NJR04gPSAweDAzNzUsXHRcdFx0XHRcdC8vIFUrMDM3NVx0R1JFRUsgTE9XRVIgTlVNRVJBTCBTSUdOXHJcblx0VV9HUkVFS19UT05PUyA9IDB4MDM4NCxcdFx0XHRcdFx0XHRcdFx0XHQvLyBVKzAzODRcdEdSRUVLIFRPTk9TXHJcblx0VV9HUkVFS19ESUFMWVRJS0FfVE9OT1MgPSAweDAzODUsXHRcdFx0XHRcdFx0Ly8gVSswMzg1XHRHUkVFSyBESUFMWVRJS0EgVE9OT1NcclxuXHRVX0dSRUVLX0tPUk9OSVMgPSAweDFGQkQsXHRcdFx0XHRcdFx0XHRcdC8vIFUrMUZCRFx0R1JFRUsgS09ST05JU1xyXG5cdFVfR1JFRUtfUFNJTEkgPSAweDFGQkYsXHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSsxRkJGXHRHUkVFSyBQU0lMSVxyXG5cdFVfR1JFRUtfUEVSSVNQT01FTkkgPSAweDFGQzAsXHRcdFx0XHRcdFx0XHQvLyBVKzFGQzBcdEdSRUVLIFBFUklTUE9NRU5JXHJcblx0VV9HUkVFS19ESUFMWVRJS0FfQU5EX1BFUklTUE9NRU5JID0gMHgxRkMxLFx0XHRcdFx0Ly8gVSsxRkMxXHRHUkVFSyBESUFMWVRJS0EgQU5EIFBFUklTUE9NRU5JXHJcblx0VV9HUkVFS19QU0lMSV9BTkRfVkFSSUEgPSAweDFGQ0QsXHRcdFx0XHRcdFx0Ly8gVSsxRkNEXHRHUkVFSyBQU0lMSSBBTkQgVkFSSUFcclxuXHRVX0dSRUVLX1BTSUxJX0FORF9PWElBID0gMHgxRkNFLFx0XHRcdFx0XHRcdC8vIFUrMUZDRVx0R1JFRUsgUFNJTEkgQU5EIE9YSUFcclxuXHRVX0dSRUVLX1BTSUxJX0FORF9QRVJJU1BPTUVOSSA9IDB4MUZDRixcdFx0XHRcdFx0Ly8gVSsxRkNGXHRHUkVFSyBQU0lMSSBBTkQgUEVSSVNQT01FTklcclxuXHRVX0dSRUVLX0RBU0lBX0FORF9WQVJJQSA9IDB4MUZERCxcdFx0XHRcdFx0XHQvLyBVKzFGRERcdEdSRUVLIERBU0lBIEFORCBWQVJJQVxyXG5cdFVfR1JFRUtfREFTSUFfQU5EX09YSUEgPSAweDFGREUsXHRcdFx0XHRcdFx0Ly8gVSsxRkRFXHRHUkVFSyBEQVNJQSBBTkQgT1hJQVxyXG5cdFVfR1JFRUtfREFTSUFfQU5EX1BFUklTUE9NRU5JID0gMHgxRkRGLFx0XHRcdFx0XHQvLyBVKzFGREZcdEdSRUVLIERBU0lBIEFORCBQRVJJU1BPTUVOSVxyXG5cdFVfR1JFRUtfRElBTFlUSUtBX0FORF9WQVJJQSA9IDB4MUZFRCxcdFx0XHRcdFx0Ly8gVSsxRkVEXHRHUkVFSyBESUFMWVRJS0EgQU5EIFZBUklBXHJcblx0VV9HUkVFS19ESUFMWVRJS0FfQU5EX09YSUEgPSAweDFGRUUsXHRcdFx0XHRcdC8vIFUrMUZFRVx0R1JFRUsgRElBTFlUSUtBIEFORCBPWElBXHJcblx0VV9HUkVFS19WQVJJQSA9IDB4MUZFRixcdFx0XHRcdFx0XHRcdFx0XHQvLyBVKzFGRUZcdEdSRUVLIFZBUklBXHJcblx0VV9HUkVFS19PWElBID0gMHgxRkZELFx0XHRcdFx0XHRcdFx0XHRcdC8vIFUrMUZGRFx0R1JFRUsgT1hJQVxyXG5cdFVfR1JFRUtfREFTSUEgPSAweDFGRkUsXHRcdFx0XHRcdFx0XHRcdFx0Ly8gVSsxRkZFXHRHUkVFSyBEQVNJQVxyXG5cclxuXHRVX0lERU9HUkFQSElDX0ZVTExfU1RPUCA9IDB4MzAwMixcdFx0XHRcdFx0XHQvLyBVKzMwMDJcdElERU9HUkFQSElDIEZVTEwgU1RPUFxyXG5cdFVfTEVGVF9DT1JORVJfQlJBQ0tFVCA9IDB4MzAwQyxcdFx0XHRcdFx0XHRcdC8vIFUrMzAwQ1x0TEVGVCBDT1JORVIgQlJBQ0tFVFxyXG5cdFVfUklHSFRfQ09STkVSX0JSQUNLRVQgPSAweDMwMEQsXHRcdFx0XHRcdFx0Ly8gVSszMDBEXHRSSUdIVCBDT1JORVIgQlJBQ0tFVFxyXG5cdFVfTEVGVF9CTEFDS19MRU5USUNVTEFSX0JSQUNLRVQgPSAweDMwMTAsXHRcdFx0XHQvLyBVKzMwMTBcdExFRlQgQkxBQ0sgTEVOVElDVUxBUiBCUkFDS0VUXHJcblx0VV9SSUdIVF9CTEFDS19MRU5USUNVTEFSX0JSQUNLRVQgPSAweDMwMTEsXHRcdFx0XHQvLyBVKzMwMTFcdFJJR0hUIEJMQUNLIExFTlRJQ1VMQVIgQlJBQ0tFVFxyXG5cclxuXHJcblx0VV9PVkVSTElORSA9IDB4MjAzRSwgLy8gVW5pY29kZSBDaGFyYWN0ZXIgJ09WRVJMSU5FJ1xyXG5cclxuXHQvKipcclxuXHQgKiBVVEYtOCBCT01cclxuXHQgKiBVbmljb2RlIENoYXJhY3RlciAnWkVSTyBXSURUSCBOTy1CUkVBSyBTUEFDRScgKFUrRkVGRilcclxuXHQgKiBodHRwOi8vd3d3LmZpbGVmb3JtYXQuaW5mby9pbmZvL3VuaWNvZGUvY2hhci9mZWZmL2luZGV4Lmh0bVxyXG5cdCAqL1xyXG5cdFVURjhfQk9NID0gNjUyNzksXHJcblxyXG5cdFVfRlVMTFdJRFRIX1NFTUlDT0xPTiA9IDB4RkYxQixcdFx0XHRcdFx0XHRcdC8vIFUrRkYxQlx0RlVMTFdJRFRIIFNFTUlDT0xPTlxyXG5cdFVfRlVMTFdJRFRIX0NPTU1BID0gMHhGRjBDLFx0XHRcdFx0XHRcdFx0XHQvLyBVK0ZGMENcdEZVTExXSURUSCBDT01NQVxyXG59XHJcblxyXG5mdW5jdGlvbiByb3VuZEZsb2F0KG51bWJlcjogbnVtYmVyLCBkZWNpbWFsUG9pbnRzOiBudW1iZXIpOiBudW1iZXIge1xyXG5cdGNvbnN0IGRlY2ltYWwgPSBNYXRoLnBvdygxMCwgZGVjaW1hbFBvaW50cyk7XHJcblx0cmV0dXJuIE1hdGgucm91bmQobnVtYmVyICogZGVjaW1hbCkgLyBkZWNpbWFsO1xyXG59XHJcblxyXG5leHBvcnQgY2xhc3MgUkdCQSB7XHJcblx0X3JnYmFCcmFuZDogdm9pZCA9IHVuZGVmaW5lZDtcclxuXHJcblx0LyoqXHJcblx0ICogUmVkOiBpbnRlZ2VyIGluIFswLTI1NV1cclxuXHQgKi9cclxuXHRyZWFkb25seSByOiBudW1iZXI7XHJcblxyXG5cdC8qKlxyXG5cdCAqIEdyZWVuOiBpbnRlZ2VyIGluIFswLTI1NV1cclxuXHQgKi9cclxuXHRyZWFkb25seSBnOiBudW1iZXI7XHJcblxyXG5cdC8qKlxyXG5cdCAqIEJsdWU6IGludGVnZXIgaW4gWzAtMjU1XVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IGI6IG51bWJlcjtcclxuXHJcblx0LyoqXHJcblx0ICogQWxwaGE6IGZsb2F0IGluIFswLTFdXHJcblx0ICovXHJcblx0cmVhZG9ubHkgYTogbnVtYmVyO1xyXG5cclxuXHRjb25zdHJ1Y3RvcihyOiBudW1iZXIsIGc6IG51bWJlciwgYjogbnVtYmVyLCBhOiBudW1iZXIgPSAxKSB7XHJcblx0XHR0aGlzLnIgPSBNYXRoLm1pbigyNTUsIE1hdGgubWF4KDAsIHIpKSB8IDA7XHJcblx0XHR0aGlzLmcgPSBNYXRoLm1pbigyNTUsIE1hdGgubWF4KDAsIGcpKSB8IDA7XHJcblx0XHR0aGlzLmIgPSBNYXRoLm1pbigyNTUsIE1hdGgubWF4KDAsIGIpKSB8IDA7XHJcblx0XHR0aGlzLmEgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIGEpLCAwKSwgMyk7XHJcblx0fVxyXG5cclxuXHRzdGF0aWMgZXF1YWxzKGE6IFJHQkEsIGI6IFJHQkEpOiBib29sZWFuIHtcclxuXHRcdHJldHVybiBhLnIgPT09IGIuciAmJiBhLmcgPT09IGIuZyAmJiBhLmIgPT09IGIuYiAmJiBhLmEgPT09IGIuYTtcclxuXHR9XHJcbn1cclxuXHJcbmV4cG9ydCBjbGFzcyBIU0xBIHtcclxuXHJcblx0X2hzbGFCcmFuZDogdm9pZCA9IHVuZGVmaW5lZDtcclxuXHJcblx0LyoqXHJcblx0ICogSHVlOiBpbnRlZ2VyIGluIFswLCAzNjBdXHJcblx0ICovXHJcblx0cmVhZG9ubHkgaDogbnVtYmVyO1xyXG5cclxuXHQvKipcclxuXHQgKiBTYXR1cmF0aW9uOiBmbG9hdCBpbiBbMCwgMV1cclxuXHQgKi9cclxuXHRyZWFkb25seSBzOiBudW1iZXI7XHJcblxyXG5cdC8qKlxyXG5cdCAqIEx1bWlub3NpdHk6IGZsb2F0IGluIFswLCAxXVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IGw6IG51bWJlcjtcclxuXHJcblx0LyoqXHJcblx0ICogQWxwaGE6IGZsb2F0IGluIFswLCAxXVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IGE6IG51bWJlcjtcclxuXHJcblx0Y29uc3RydWN0b3IoaDogbnVtYmVyLCBzOiBudW1iZXIsIGw6IG51bWJlciwgYTogbnVtYmVyKSB7XHJcblx0XHR0aGlzLmggPSBNYXRoLm1heChNYXRoLm1pbigzNjAsIGgpLCAwKSB8IDA7XHJcblx0XHR0aGlzLnMgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIHMpLCAwKSwgMyk7XHJcblx0XHR0aGlzLmwgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIGwpLCAwKSwgMyk7XHJcblx0XHR0aGlzLmEgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIGEpLCAwKSwgMyk7XHJcblx0fVxyXG5cclxuXHRzdGF0aWMgZXF1YWxzKGE6IEhTTEEsIGI6IEhTTEEpOiBib29sZWFuIHtcclxuXHRcdHJldHVybiBhLmggPT09IGIuaCAmJiBhLnMgPT09IGIucyAmJiBhLmwgPT09IGIubCAmJiBhLmEgPT09IGIuYTtcclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIENvbnZlcnRzIGFuIFJHQiBjb2xvciB2YWx1ZSB0byBIU0wuIENvbnZlcnNpb24gZm9ybXVsYVxyXG5cdCAqIGFkYXB0ZWQgZnJvbSBodHRwOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL0hTTF9jb2xvcl9zcGFjZS5cclxuXHQgKiBBc3N1bWVzIHIsIGcsIGFuZCBiIGFyZSBjb250YWluZWQgaW4gdGhlIHNldCBbMCwgMjU1XSBhbmRcclxuXHQgKiByZXR1cm5zIGggaW4gdGhlIHNldCBbMCwgMzYwXSwgcywgYW5kIGwgaW4gdGhlIHNldCBbMCwgMV0uXHJcblx0ICovXHJcblx0c3RhdGljIGZyb21SR0JBKHJnYmE6IFJHQkEpOiBIU0xBIHtcclxuXHRcdGNvbnN0IHIgPSByZ2JhLnIgLyAyNTU7XHJcblx0XHRjb25zdCBnID0gcmdiYS5nIC8gMjU1O1xyXG5cdFx0Y29uc3QgYiA9IHJnYmEuYiAvIDI1NTtcclxuXHRcdGNvbnN0IGEgPSByZ2JhLmE7XHJcblxyXG5cdFx0Y29uc3QgbWF4ID0gTWF0aC5tYXgociwgZywgYik7XHJcblx0XHRjb25zdCBtaW4gPSBNYXRoLm1pbihyLCBnLCBiKTtcclxuXHRcdGxldCBoID0gMDtcclxuXHRcdGxldCBzID0gMDtcclxuXHRcdGNvbnN0IGwgPSAobWluICsgbWF4KSAvIDI7XHJcblx0XHRjb25zdCBjaHJvbWEgPSBtYXggLSBtaW47XHJcblxyXG5cdFx0aWYgKGNocm9tYSA+IDApIHtcclxuXHRcdFx0cyA9IE1hdGgubWluKChsIDw9IDAuNSA/IGNocm9tYSAvICgyICogbCkgOiBjaHJvbWEgLyAoMiAtICgyICogbCkpKSwgMSk7XHJcblxyXG5cdFx0XHRzd2l0Y2ggKG1heCkge1xyXG5cdFx0XHRcdGNhc2UgcjogaCA9IChnIC0gYikgLyBjaHJvbWEgKyAoZyA8IGIgPyA2IDogMCk7IGJyZWFrO1xyXG5cdFx0XHRcdGNhc2UgZzogaCA9IChiIC0gcikgLyBjaHJvbWEgKyAyOyBicmVhaztcclxuXHRcdFx0XHRjYXNlIGI6IGggPSAociAtIGcpIC8gY2hyb21hICsgNDsgYnJlYWs7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGggKj0gNjA7XHJcblx0XHRcdGggPSBNYXRoLnJvdW5kKGgpO1xyXG5cdFx0fVxyXG5cdFx0cmV0dXJuIG5ldyBIU0xBKGgsIHMsIGwsIGEpO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBzdGF0aWMgX2h1ZTJyZ2IocDogbnVtYmVyLCBxOiBudW1iZXIsIHQ6IG51bWJlcik6IG51bWJlciB7XHJcblx0XHRpZiAodCA8IDApIHtcclxuXHRcdFx0dCArPSAxO1xyXG5cdFx0fVxyXG5cdFx0aWYgKHQgPiAxKSB7XHJcblx0XHRcdHQgLT0gMTtcclxuXHRcdH1cclxuXHRcdGlmICh0IDwgMSAvIDYpIHtcclxuXHRcdFx0cmV0dXJuIHAgKyAocSAtIHApICogNiAqIHQ7XHJcblx0XHR9XHJcblx0XHRpZiAodCA8IDEgLyAyKSB7XHJcblx0XHRcdHJldHVybiBxO1xyXG5cdFx0fVxyXG5cdFx0aWYgKHQgPCAyIC8gMykge1xyXG5cdFx0XHRyZXR1cm4gcCArIChxIC0gcCkgKiAoMiAvIDMgLSB0KSAqIDY7XHJcblx0XHR9XHJcblx0XHRyZXR1cm4gcDtcclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIENvbnZlcnRzIGFuIEhTTCBjb2xvciB2YWx1ZSB0byBSR0IuIENvbnZlcnNpb24gZm9ybXVsYVxyXG5cdCAqIGFkYXB0ZWQgZnJvbSBodHRwOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL0hTTF9jb2xvcl9zcGFjZS5cclxuXHQgKiBBc3N1bWVzIGggaW4gdGhlIHNldCBbMCwgMzYwXSBzLCBhbmQgbCBhcmUgY29udGFpbmVkIGluIHRoZSBzZXQgWzAsIDFdIGFuZFxyXG5cdCAqIHJldHVybnMgciwgZywgYW5kIGIgaW4gdGhlIHNldCBbMCwgMjU1XS5cclxuXHQgKi9cclxuXHRzdGF0aWMgdG9SR0JBKGhzbGE6IEhTTEEpOiBSR0JBIHtcclxuXHRcdGNvbnN0IGggPSBoc2xhLmggLyAzNjA7XHJcblx0XHRjb25zdCB7IHMsIGwsIGEgfSA9IGhzbGE7XHJcblx0XHRsZXQgcjogbnVtYmVyLCBnOiBudW1iZXIsIGI6IG51bWJlcjtcclxuXHJcblx0XHRpZiAocyA9PT0gMCkge1xyXG5cdFx0XHRyID0gZyA9IGIgPSBsOyAvLyBhY2hyb21hdGljXHJcblx0XHR9IGVsc2Uge1xyXG5cdFx0XHRjb25zdCBxID0gbCA8IDAuNSA/IGwgKiAoMSArIHMpIDogbCArIHMgLSBsICogcztcclxuXHRcdFx0Y29uc3QgcCA9IDIgKiBsIC0gcTtcclxuXHRcdFx0ciA9IEhTTEEuX2h1ZTJyZ2IocCwgcSwgaCArIDEgLyAzKTtcclxuXHRcdFx0ZyA9IEhTTEEuX2h1ZTJyZ2IocCwgcSwgaCk7XHJcblx0XHRcdGIgPSBIU0xBLl9odWUycmdiKHAsIHEsIGggLSAxIC8gMyk7XHJcblx0XHR9XHJcblxyXG5cdFx0cmV0dXJuIG5ldyBSR0JBKE1hdGgucm91bmQociAqIDI1NSksIE1hdGgucm91bmQoZyAqIDI1NSksIE1hdGgucm91bmQoYiAqIDI1NSksIGEpO1xyXG5cdH1cclxufVxyXG5cclxuZXhwb3J0IGNsYXNzIEhTVkEge1xyXG5cclxuXHRfaHN2YUJyYW5kOiB2b2lkID0gdW5kZWZpbmVkO1xyXG5cclxuXHQvKipcclxuXHQgKiBIdWU6IGludGVnZXIgaW4gWzAsIDM2MF1cclxuXHQgKi9cclxuXHRyZWFkb25seSBoOiBudW1iZXI7XHJcblxyXG5cdC8qKlxyXG5cdCAqIFNhdHVyYXRpb246IGZsb2F0IGluIFswLCAxXVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IHM6IG51bWJlcjtcclxuXHJcblx0LyoqXHJcblx0ICogVmFsdWU6IGZsb2F0IGluIFswLCAxXVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IHY6IG51bWJlcjtcclxuXHJcblx0LyoqXHJcblx0ICogQWxwaGE6IGZsb2F0IGluIFswLCAxXVxyXG5cdCAqL1xyXG5cdHJlYWRvbmx5IGE6IG51bWJlcjtcclxuXHJcblx0Y29uc3RydWN0b3IoaDogbnVtYmVyLCBzOiBudW1iZXIsIHY6IG51bWJlciwgYTogbnVtYmVyKSB7XHJcblx0XHR0aGlzLmggPSBNYXRoLm1heChNYXRoLm1pbigzNjAsIGgpLCAwKSB8IDA7XHJcblx0XHR0aGlzLnMgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIHMpLCAwKSwgMyk7XHJcblx0XHR0aGlzLnYgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIHYpLCAwKSwgMyk7XHJcblx0XHR0aGlzLmEgPSByb3VuZEZsb2F0KE1hdGgubWF4KE1hdGgubWluKDEsIGEpLCAwKSwgMyk7XHJcblx0fVxyXG5cclxuXHRzdGF0aWMgZXF1YWxzKGE6IEhTVkEsIGI6IEhTVkEpOiBib29sZWFuIHtcclxuXHRcdHJldHVybiBhLmggPT09IGIuaCAmJiBhLnMgPT09IGIucyAmJiBhLnYgPT09IGIudiAmJiBhLmEgPT09IGIuYTtcclxuXHR9XHJcblxyXG5cdC8vIGZyb20gaHR0cDovL3d3dy5yYXBpZHRhYmxlcy5jb20vY29udmVydC9jb2xvci9yZ2ItdG8taHN2Lmh0bVxyXG5cdHN0YXRpYyBmcm9tUkdCQShyZ2JhOiBSR0JBKTogSFNWQSB7XHJcblx0XHRjb25zdCByID0gcmdiYS5yIC8gMjU1O1xyXG5cdFx0Y29uc3QgZyA9IHJnYmEuZyAvIDI1NTtcclxuXHRcdGNvbnN0IGIgPSByZ2JhLmIgLyAyNTU7XHJcblx0XHRjb25zdCBjbWF4ID0gTWF0aC5tYXgociwgZywgYik7XHJcblx0XHRjb25zdCBjbWluID0gTWF0aC5taW4ociwgZywgYik7XHJcblx0XHRjb25zdCBkZWx0YSA9IGNtYXggLSBjbWluO1xyXG5cdFx0Y29uc3QgcyA9IGNtYXggPT09IDAgPyAwIDogKGRlbHRhIC8gY21heCk7XHJcblx0XHRsZXQgbTogbnVtYmVyO1xyXG5cclxuXHRcdGlmIChkZWx0YSA9PT0gMCkge1xyXG5cdFx0XHRtID0gMDtcclxuXHRcdH0gZWxzZSBpZiAoY21heCA9PT0gcikge1xyXG5cdFx0XHRtID0gKCgoKGcgLSBiKSAvIGRlbHRhKSAlIDYpICsgNikgJSA2O1xyXG5cdFx0fSBlbHNlIGlmIChjbWF4ID09PSBnKSB7XHJcblx0XHRcdG0gPSAoKGIgLSByKSAvIGRlbHRhKSArIDI7XHJcblx0XHR9IGVsc2Uge1xyXG5cdFx0XHRtID0gKChyIC0gZykgLyBkZWx0YSkgKyA0O1xyXG5cdFx0fVxyXG5cclxuXHRcdHJldHVybiBuZXcgSFNWQShNYXRoLnJvdW5kKG0gKiA2MCksIHMsIGNtYXgsIHJnYmEuYSk7XHJcblx0fVxyXG5cclxuXHQvLyBmcm9tIGh0dHA6Ly93d3cucmFwaWR0YWJsZXMuY29tL2NvbnZlcnQvY29sb3IvaHN2LXRvLXJnYi5odG1cclxuXHRzdGF0aWMgdG9SR0JBKGhzdmE6IEhTVkEpOiBSR0JBIHtcclxuXHRcdGNvbnN0IHsgaCwgcywgdiwgYSB9ID0gaHN2YTtcclxuXHRcdGNvbnN0IGMgPSB2ICogcztcclxuXHRcdGNvbnN0IHggPSBjICogKDEgLSBNYXRoLmFicygoaCAvIDYwKSAlIDIgLSAxKSk7XHJcblx0XHRjb25zdCBtID0gdiAtIGM7XHJcblx0XHRsZXQgW3IsIGcsIGJdID0gWzAsIDAsIDBdO1xyXG5cclxuXHRcdGlmIChoIDwgNjApIHtcclxuXHRcdFx0ciA9IGM7XHJcblx0XHRcdGcgPSB4O1xyXG5cdFx0fSBlbHNlIGlmIChoIDwgMTIwKSB7XHJcblx0XHRcdHIgPSB4O1xyXG5cdFx0XHRnID0gYztcclxuXHRcdH0gZWxzZSBpZiAoaCA8IDE4MCkge1xyXG5cdFx0XHRnID0gYztcclxuXHRcdFx0YiA9IHg7XHJcblx0XHR9IGVsc2UgaWYgKGggPCAyNDApIHtcclxuXHRcdFx0ZyA9IHg7XHJcblx0XHRcdGIgPSBjO1xyXG5cdFx0fSBlbHNlIGlmIChoIDwgMzAwKSB7XHJcblx0XHRcdHIgPSB4O1xyXG5cdFx0XHRiID0gYztcclxuXHRcdH0gZWxzZSBpZiAoaCA8PSAzNjApIHtcclxuXHRcdFx0ciA9IGM7XHJcblx0XHRcdGIgPSB4O1xyXG5cdFx0fVxyXG5cclxuXHRcdHIgPSBNYXRoLnJvdW5kKChyICsgbSkgKiAyNTUpO1xyXG5cdFx0ZyA9IE1hdGgucm91bmQoKGcgKyBtKSAqIDI1NSk7XHJcblx0XHRiID0gTWF0aC5yb3VuZCgoYiArIG0pICogMjU1KTtcclxuXHJcblx0XHRyZXR1cm4gbmV3IFJHQkEociwgZywgYiwgYSk7XHJcblx0fVxyXG59XHJcblxyXG5leHBvcnQgY2xhc3MgQ29sb3Ige1xyXG5cclxuXHRzdGF0aWMgZnJvbUhleChoZXg6IHN0cmluZyk6IENvbG9yIHtcclxuXHRcdHJldHVybiBDb2xvci5Gb3JtYXQuQ1NTLnBhcnNlSGV4KGhleCkgfHwgQ29sb3IucmVkO1xyXG5cdH1cclxuXHJcblx0cmVhZG9ubHkgcmdiYTogUkdCQTtcclxuXHRwcml2YXRlIF9oc2xhPzogSFNMQTtcclxuXHRnZXQgaHNsYSgpOiBIU0xBIHtcclxuXHRcdGlmICh0aGlzLl9oc2xhKSB7XHJcblx0XHRcdHJldHVybiB0aGlzLl9oc2xhO1xyXG5cdFx0fSBlbHNlIHtcclxuXHRcdFx0cmV0dXJuIEhTTEEuZnJvbVJHQkEodGhpcy5yZ2JhKTtcclxuXHRcdH1cclxuXHR9XHJcblxyXG5cdHByaXZhdGUgX2hzdmE/OiBIU1ZBO1xyXG5cdGdldCBoc3ZhKCk6IEhTVkEge1xyXG5cdFx0aWYgKHRoaXMuX2hzdmEpIHtcclxuXHRcdFx0cmV0dXJuIHRoaXMuX2hzdmE7XHJcblx0XHR9XHJcblx0XHRyZXR1cm4gSFNWQS5mcm9tUkdCQSh0aGlzLnJnYmEpO1xyXG5cdH1cclxuXHJcblx0Y29uc3RydWN0b3IoYXJnOiBSR0JBIHwgSFNMQSB8IEhTVkEpIHtcclxuXHRcdGlmICghYXJnKSB7XHJcblx0XHRcdHRocm93IG5ldyBFcnJvcignQ29sb3IgbmVlZHMgYSB2YWx1ZScpO1xyXG5cdFx0fSBlbHNlIGlmIChhcmcgaW5zdGFuY2VvZiBSR0JBKSB7XHJcblx0XHRcdHRoaXMucmdiYSA9IGFyZztcclxuXHRcdH0gZWxzZSBpZiAoYXJnIGluc3RhbmNlb2YgSFNMQSkge1xyXG5cdFx0XHR0aGlzLl9oc2xhID0gYXJnO1xyXG5cdFx0XHR0aGlzLnJnYmEgPSBIU0xBLnRvUkdCQShhcmcpO1xyXG5cdFx0fSBlbHNlIGlmIChhcmcgaW5zdGFuY2VvZiBIU1ZBKSB7XHJcblx0XHRcdHRoaXMuX2hzdmEgPSBhcmc7XHJcblx0XHRcdHRoaXMucmdiYSA9IEhTVkEudG9SR0JBKGFyZyk7XHJcblx0XHR9IGVsc2Uge1xyXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoJ0ludmFsaWQgY29sb3IgY3RvciBhcmd1bWVudCcpO1xyXG5cdFx0fVxyXG5cdH1cclxuXHJcblx0ZXF1YWxzKG90aGVyOiBDb2xvciB8IG51bGwpOiBib29sZWFuIHtcclxuXHRcdHJldHVybiAhIW90aGVyICYmIFJHQkEuZXF1YWxzKHRoaXMucmdiYSwgb3RoZXIucmdiYSkgJiYgSFNMQS5lcXVhbHModGhpcy5oc2xhLCBvdGhlci5oc2xhKSAmJiBIU1ZBLmVxdWFscyh0aGlzLmhzdmEsIG90aGVyLmhzdmEpO1xyXG5cdH1cclxuXHJcblx0LyoqXHJcblx0ICogaHR0cDovL3d3dy53My5vcmcvVFIvV0NBRzIwLyNyZWxhdGl2ZWx1bWluYW5jZWRlZlxyXG5cdCAqIFJldHVybnMgdGhlIG51bWJlciBpbiB0aGUgc2V0IFswLCAxXS4gTyA9PiBEYXJrZXN0IEJsYWNrLiAxID0+IExpZ2h0ZXN0IHdoaXRlLlxyXG5cdCAqL1xyXG5cdGdldFJlbGF0aXZlTHVtaW5hbmNlKCk6IG51bWJlciB7XHJcblx0XHRjb25zdCBSID0gQ29sb3IuX3JlbGF0aXZlTHVtaW5hbmNlRm9yQ29tcG9uZW50KHRoaXMucmdiYS5yKTtcclxuXHRcdGNvbnN0IEcgPSBDb2xvci5fcmVsYXRpdmVMdW1pbmFuY2VGb3JDb21wb25lbnQodGhpcy5yZ2JhLmcpO1xyXG5cdFx0Y29uc3QgQiA9IENvbG9yLl9yZWxhdGl2ZUx1bWluYW5jZUZvckNvbXBvbmVudCh0aGlzLnJnYmEuYik7XHJcblx0XHRjb25zdCBsdW1pbmFuY2UgPSAwLjIxMjYgKiBSICsgMC43MTUyICogRyArIDAuMDcyMiAqIEI7XHJcblxyXG5cdFx0cmV0dXJuIHJvdW5kRmxvYXQobHVtaW5hbmNlLCA0KTtcclxuXHR9XHJcblxyXG5cdHByaXZhdGUgc3RhdGljIF9yZWxhdGl2ZUx1bWluYW5jZUZvckNvbXBvbmVudChjb2xvcjogbnVtYmVyKTogbnVtYmVyIHtcclxuXHRcdGNvbnN0IGMgPSBjb2xvciAvIDI1NTtcclxuXHRcdHJldHVybiAoYyA8PSAwLjAzOTI4KSA/IGMgLyAxMi45MiA6IE1hdGgucG93KCgoYyArIDAuMDU1KSAvIDEuMDU1KSwgMi40KTtcclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqIGh0dHA6Ly93d3cudzMub3JnL1RSL1dDQUcyMC8jY29udHJhc3QtcmF0aW9kZWZcclxuXHQgKiBSZXR1cm5zIHRoZSBjb250cmFzdCByYXRpb24gbnVtYmVyIGluIHRoZSBzZXQgWzEsIDIxXS5cclxuXHQgKi9cclxuXHRnZXRDb250cmFzdFJhdGlvKGFub3RoZXI6IENvbG9yKTogbnVtYmVyIHtcclxuXHRcdGNvbnN0IGx1bTEgPSB0aGlzLmdldFJlbGF0aXZlTHVtaW5hbmNlKCk7XHJcblx0XHRjb25zdCBsdW0yID0gYW5vdGhlci5nZXRSZWxhdGl2ZUx1bWluYW5jZSgpO1xyXG5cdFx0cmV0dXJuIGx1bTEgPiBsdW0yID8gKGx1bTEgKyAwLjA1KSAvIChsdW0yICsgMC4wNSkgOiAobHVtMiArIDAuMDUpIC8gKGx1bTEgKyAwLjA1KTtcclxuXHR9XHJcblxyXG5cdC8qKlxyXG5cdCAqXHRodHRwOi8vMjR3YXlzLm9yZy8yMDEwL2NhbGN1bGF0aW5nLWNvbG9yLWNvbnRyYXN0XHJcblx0ICogIFJldHVybiAndHJ1ZScgaWYgZGFya2VyIGNvbG9yIG90aGVyd2lzZSAnZmFsc2UnXHJcblx0ICovXHJcblx0aXNEYXJrZXIoKTogYm9vbGVhbiB7XHJcblx0XHRjb25zdCB5aXEgPSAodGhpcy5yZ2JhLnIgKiAyOTkgKyB0aGlzLnJnYmEuZyAqIDU4NyArIHRoaXMucmdiYS5iICogMTE0KSAvIDEwMDA7XHJcblx0XHRyZXR1cm4geWlxIDwgMTI4O1xyXG5cdH1cclxuXHJcblx0LyoqXHJcblx0ICpcdGh0dHA6Ly8yNHdheXMub3JnLzIwMTAvY2FsY3VsYXRpbmctY29sb3ItY29udHJhc3RcclxuXHQgKiAgUmV0dXJuICd0cnVlJyBpZiBsaWdodGVyIGNvbG9yIG90aGVyd2lzZSAnZmFsc2UnXHJcblx0ICovXHJcblx0aXNMaWdodGVyKCk6IGJvb2xlYW4ge1xyXG5cdFx0Y29uc3QgeWlxID0gKHRoaXMucmdiYS5yICogMjk5ICsgdGhpcy5yZ2JhLmcgKiA1ODcgKyB0aGlzLnJnYmEuYiAqIDExNCkgLyAxMDAwO1xyXG5cdFx0cmV0dXJuIHlpcSA+PSAxMjg7XHJcblx0fVxyXG5cclxuXHRpc0xpZ2h0ZXJUaGFuKGFub3RoZXI6IENvbG9yKTogYm9vbGVhbiB7XHJcblx0XHRjb25zdCBsdW0xID0gdGhpcy5nZXRSZWxhdGl2ZUx1bWluYW5jZSgpO1xyXG5cdFx0Y29uc3QgbHVtMiA9IGFub3RoZXIuZ2V0UmVsYXRpdmVMdW1pbmFuY2UoKTtcclxuXHRcdHJldHVybiBsdW0xID4gbHVtMjtcclxuXHR9XHJcblxyXG5cdGlzRGFya2VyVGhhbihhbm90aGVyOiBDb2xvcik6IGJvb2xlYW4ge1xyXG5cdFx0Y29uc3QgbHVtMSA9IHRoaXMuZ2V0UmVsYXRpdmVMdW1pbmFuY2UoKTtcclxuXHRcdGNvbnN0IGx1bTIgPSBhbm90aGVyLmdldFJlbGF0aXZlTHVtaW5hbmNlKCk7XHJcblx0XHRyZXR1cm4gbHVtMSA8IGx1bTI7XHJcblx0fVxyXG5cclxuXHRsaWdodGVuKGZhY3RvcjogbnVtYmVyKTogQ29sb3Ige1xyXG5cdFx0cmV0dXJuIG5ldyBDb2xvcihuZXcgSFNMQSh0aGlzLmhzbGEuaCwgdGhpcy5oc2xhLnMsIHRoaXMuaHNsYS5sICsgdGhpcy5oc2xhLmwgKiBmYWN0b3IsIHRoaXMuaHNsYS5hKSk7XHJcblx0fVxyXG5cclxuXHRkYXJrZW4oZmFjdG9yOiBudW1iZXIpOiBDb2xvciB7XHJcblx0XHRyZXR1cm4gbmV3IENvbG9yKG5ldyBIU0xBKHRoaXMuaHNsYS5oLCB0aGlzLmhzbGEucywgdGhpcy5oc2xhLmwgLSB0aGlzLmhzbGEubCAqIGZhY3RvciwgdGhpcy5oc2xhLmEpKTtcclxuXHR9XHJcblxyXG5cdHRyYW5zcGFyZW50KGZhY3RvcjogbnVtYmVyKTogQ29sb3Ige1xyXG5cdFx0Y29uc3QgeyByLCBnLCBiLCBhIH0gPSB0aGlzLnJnYmE7XHJcblx0XHRyZXR1cm4gbmV3IENvbG9yKG5ldyBSR0JBKHIsIGcsIGIsIGEgKiBmYWN0b3IpKTtcclxuXHR9XHJcblxyXG5cdGlzVHJhbnNwYXJlbnQoKTogYm9vbGVhbiB7XHJcblx0XHRyZXR1cm4gdGhpcy5yZ2JhLmEgPT09IDA7XHJcblx0fVxyXG5cclxuXHRpc09wYXF1ZSgpOiBib29sZWFuIHtcclxuXHRcdHJldHVybiB0aGlzLnJnYmEuYSA9PT0gMTtcclxuXHR9XHJcblxyXG5cdG9wcG9zaXRlKCk6IENvbG9yIHtcclxuXHRcdHJldHVybiBuZXcgQ29sb3IobmV3IFJHQkEoMjU1IC0gdGhpcy5yZ2JhLnIsIDI1NSAtIHRoaXMucmdiYS5nLCAyNTUgLSB0aGlzLnJnYmEuYiwgdGhpcy5yZ2JhLmEpKTtcclxuXHR9XHJcblxyXG5cdGJsZW5kKGM6IENvbG9yKTogQ29sb3Ige1xyXG5cdFx0Y29uc3QgcmdiYSA9IGMucmdiYTtcclxuXHJcblx0XHQvLyBDb252ZXJ0IHRvIDAuLjEgb3BhY2l0eVxyXG5cdFx0Y29uc3QgdGhpc0EgPSB0aGlzLnJnYmEuYTtcclxuXHRcdGNvbnN0IGNvbG9yQSA9IHJnYmEuYTtcclxuXHJcblx0XHRjb25zdCBhID0gdGhpc0EgKyBjb2xvckEgKiAoMSAtIHRoaXNBKTtcclxuXHRcdGlmIChhIDwgMWUtNikge1xyXG5cdFx0XHRyZXR1cm4gQ29sb3IudHJhbnNwYXJlbnQ7XHJcblx0XHR9XHJcblxyXG5cdFx0Y29uc3QgciA9IHRoaXMucmdiYS5yICogdGhpc0EgLyBhICsgcmdiYS5yICogY29sb3JBICogKDEgLSB0aGlzQSkgLyBhO1xyXG5cdFx0Y29uc3QgZyA9IHRoaXMucmdiYS5nICogdGhpc0EgLyBhICsgcmdiYS5nICogY29sb3JBICogKDEgLSB0aGlzQSkgLyBhO1xyXG5cdFx0Y29uc3QgYiA9IHRoaXMucmdiYS5iICogdGhpc0EgLyBhICsgcmdiYS5iICogY29sb3JBICogKDEgLSB0aGlzQSkgLyBhO1xyXG5cclxuXHRcdHJldHVybiBuZXcgQ29sb3IobmV3IFJHQkEociwgZywgYiwgYSkpO1xyXG5cdH1cclxuXHJcblx0bWFrZU9wYXF1ZShvcGFxdWVCYWNrZ3JvdW5kOiBDb2xvcik6IENvbG9yIHtcclxuXHRcdGlmICh0aGlzLmlzT3BhcXVlKCkgfHwgb3BhcXVlQmFja2dyb3VuZC5yZ2JhLmEgIT09IDEpIHtcclxuXHRcdFx0Ly8gb25seSBhbGxvdyB0byBibGVuZCBvbnRvIGEgbm9uLW9wYXF1ZSBjb2xvciBvbnRvIGEgb3BhcXVlIGNvbG9yXHJcblx0XHRcdHJldHVybiB0aGlzO1xyXG5cdFx0fVxyXG5cclxuXHRcdGNvbnN0IHsgciwgZywgYiwgYSB9ID0gdGhpcy5yZ2JhO1xyXG5cclxuXHRcdC8vIGh0dHBzOi8vc3RhY2tvdmVyZmxvdy5jb20vcXVlc3Rpb25zLzEyMjI4NTQ4L2ZpbmRpbmctZXF1aXZhbGVudC1jb2xvci13aXRoLW9wYWNpdHlcclxuXHRcdHJldHVybiBuZXcgQ29sb3IobmV3IFJHQkEoXHJcblx0XHRcdG9wYXF1ZUJhY2tncm91bmQucmdiYS5yIC0gYSAqIChvcGFxdWVCYWNrZ3JvdW5kLnJnYmEuciAtIHIpLFxyXG5cdFx0XHRvcGFxdWVCYWNrZ3JvdW5kLnJnYmEuZyAtIGEgKiAob3BhcXVlQmFja2dyb3VuZC5yZ2JhLmcgLSBnKSxcclxuXHRcdFx0b3BhcXVlQmFja2dyb3VuZC5yZ2JhLmIgLSBhICogKG9wYXF1ZUJhY2tncm91bmQucmdiYS5iIC0gYiksXHJcblx0XHRcdDFcclxuXHRcdCkpO1xyXG5cdH1cclxuXHJcblx0ZmxhdHRlbiguLi5iYWNrZ3JvdW5kczogQ29sb3JbXSk6IENvbG9yIHtcclxuXHRcdGNvbnN0IGJhY2tncm91bmQgPSBiYWNrZ3JvdW5kcy5yZWR1Y2VSaWdodCgoYWNjdW11bGF0b3IsIGNvbG9yKSA9PiB7XHJcblx0XHRcdHJldHVybiBDb2xvci5fZmxhdHRlbihjb2xvciwgYWNjdW11bGF0b3IpO1xyXG5cdFx0fSk7XHJcblx0XHRyZXR1cm4gQ29sb3IuX2ZsYXR0ZW4odGhpcywgYmFja2dyb3VuZCk7XHJcblx0fVxyXG5cclxuXHRwcml2YXRlIHN0YXRpYyBfZmxhdHRlbihmb3JlZ3JvdW5kOiBDb2xvciwgYmFja2dyb3VuZDogQ29sb3IpIHtcclxuXHRcdGNvbnN0IGJhY2tncm91bmRBbHBoYSA9IDEgLSBmb3JlZ3JvdW5kLnJnYmEuYTtcclxuXHRcdHJldHVybiBuZXcgQ29sb3IobmV3IFJHQkEoXHJcblx0XHRcdGJhY2tncm91bmRBbHBoYSAqIGJhY2tncm91bmQucmdiYS5yICsgZm9yZWdyb3VuZC5yZ2JhLmEgKiBmb3JlZ3JvdW5kLnJnYmEucixcclxuXHRcdFx0YmFja2dyb3VuZEFscGhhICogYmFja2dyb3VuZC5yZ2JhLmcgKyBmb3JlZ3JvdW5kLnJnYmEuYSAqIGZvcmVncm91bmQucmdiYS5nLFxyXG5cdFx0XHRiYWNrZ3JvdW5kQWxwaGEgKiBiYWNrZ3JvdW5kLnJnYmEuYiArIGZvcmVncm91bmQucmdiYS5hICogZm9yZWdyb3VuZC5yZ2JhLmJcclxuXHRcdCkpO1xyXG5cdH1cclxuXHJcblx0cHJpdmF0ZSBfdG9TdHJpbmc/OiBzdHJpbmc7XHJcblx0dG9TdHJpbmcoKTogc3RyaW5nIHtcclxuXHRcdHRoaXMuX3RvU3RyaW5nID8/PSBDb2xvci5Gb3JtYXQuQ1NTLmZvcm1hdCh0aGlzKTtcclxuXHRcdHJldHVybiB0aGlzLl90b1N0cmluZztcclxuXHR9XHJcblxyXG5cdHN0YXRpYyBnZXRMaWdodGVyQ29sb3Iob2Y6IENvbG9yLCByZWxhdGl2ZTogQ29sb3IsIGZhY3Rvcj86IG51bWJlcik6IENvbG9yIHtcclxuXHRcdGlmIChvZi5pc0xpZ2h0ZXJUaGFuKHJlbGF0aXZlKSkge1xyXG5cdFx0XHRyZXR1cm4gb2Y7XHJcblx0XHR9XHJcblx0XHRmYWN0b3IgPSBmYWN0b3IgPyBmYWN0b3IgOiAwLjU7XHJcblx0XHRjb25zdCBsdW0xID0gb2YuZ2V0UmVsYXRpdmVMdW1pbmFuY2UoKTtcclxuXHRcdGNvbnN0IGx1bTIgPSByZWxhdGl2ZS5nZXRSZWxhdGl2ZUx1bWluYW5jZSgpO1xyXG5cdFx0ZmFjdG9yID0gZmFjdG9yICogKGx1bTIgLSBsdW0xKSAvIGx1bTI7XHJcblx0XHRyZXR1cm4gb2YubGlnaHRlbihmYWN0b3IpO1xyXG5cdH1cclxuXHJcblx0c3RhdGljIGdldERhcmtlckNvbG9yKG9mOiBDb2xvciwgcmVsYXRpdmU6IENvbG9yLCBmYWN0b3I/OiBudW1iZXIpOiBDb2xvciB7XHJcblx0XHRpZiAob2YuaXNEYXJrZXJUaGFuKHJlbGF0aXZlKSkge1xyXG5cdFx0XHRyZXR1cm4gb2Y7XHJcblx0XHR9XHJcblx0XHRmYWN0b3IgPSBmYWN0b3IgPyBmYWN0b3IgOiAwLjU7XHJcblx0XHRjb25zdCBsdW0xID0gb2YuZ2V0UmVsYXRpdmVMdW1pbmFuY2UoKTtcclxuXHRcdGNvbnN0IGx1bTIgPSByZWxhdGl2ZS5nZXRSZWxhdGl2ZUx1bWluYW5jZSgpO1xyXG5cdFx0ZmFjdG9yID0gZmFjdG9yICogKGx1bTEgLSBsdW0yKSAvIGx1bTE7XHJcblx0XHRyZXR1cm4gb2YuZGFya2VuKGZhY3Rvcik7XHJcblx0fVxyXG5cclxuXHRzdGF0aWMgcmVhZG9ubHkgd2hpdGUgPSBuZXcgQ29sb3IobmV3IFJHQkEoMjU1LCAyNTUsIDI1NSwgMSkpO1xyXG5cdHN0YXRpYyByZWFkb25seSBibGFjayA9IG5ldyBDb2xvcihuZXcgUkdCQSgwLCAwLCAwLCAxKSk7XHJcblx0c3RhdGljIHJlYWRvbmx5IHJlZCA9IG5ldyBDb2xvcihuZXcgUkdCQSgyNTUsIDAsIDAsIDEpKTtcclxuXHRzdGF0aWMgcmVhZG9ubHkgYmx1ZSA9IG5ldyBDb2xvcihuZXcgUkdCQSgwLCAwLCAyNTUsIDEpKTtcclxuXHRzdGF0aWMgcmVhZG9ubHkgZ3JlZW4gPSBuZXcgQ29sb3IobmV3IFJHQkEoMCwgMjU1LCAwLCAxKSk7XHJcblx0c3RhdGljIHJlYWRvbmx5IGN5YW4gPSBuZXcgQ29sb3IobmV3IFJHQkEoMCwgMjU1LCAyNTUsIDEpKTtcclxuXHRzdGF0aWMgcmVhZG9ubHkgbGlnaHRncmV5ID0gbmV3IENvbG9yKG5ldyBSR0JBKDIxMSwgMjExLCAyMTEsIDEpKTtcclxuXHRzdGF0aWMgcmVhZG9ubHkgdHJhbnNwYXJlbnQgPSBuZXcgQ29sb3IobmV3IFJHQkEoMCwgMCwgMCwgMCkpO1xyXG59XHJcblxyXG5leHBvcnQgbmFtZXNwYWNlIENvbG9yIHtcclxuXHRleHBvcnQgbmFtZXNwYWNlIEZvcm1hdCB7XHJcblx0XHRleHBvcnQgbmFtZXNwYWNlIENTUyB7XHJcblxyXG5cdFx0XHRleHBvcnQgZnVuY3Rpb24gZm9ybWF0UkdCKGNvbG9yOiBDb2xvcik6IHN0cmluZyB7XHJcblx0XHRcdFx0aWYgKGNvbG9yLnJnYmEuYSA9PT0gMSkge1xyXG5cdFx0XHRcdFx0cmV0dXJuIGByZ2IoJHtjb2xvci5yZ2JhLnJ9LCAke2NvbG9yLnJnYmEuZ30sICR7Y29sb3IucmdiYS5ifSlgO1xyXG5cdFx0XHRcdH1cclxuXHJcblx0XHRcdFx0cmV0dXJuIENvbG9yLkZvcm1hdC5DU1MuZm9ybWF0UkdCQShjb2xvcik7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGV4cG9ydCBmdW5jdGlvbiBmb3JtYXRSR0JBKGNvbG9yOiBDb2xvcik6IHN0cmluZyB7XHJcblx0XHRcdFx0cmV0dXJuIGByZ2JhKCR7Y29sb3IucmdiYS5yfSwgJHtjb2xvci5yZ2JhLmd9LCAke2NvbG9yLnJnYmEuYn0sICR7Kyhjb2xvci5yZ2JhLmEpLnRvRml4ZWQoMil9KWA7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIU0woY29sb3I6IENvbG9yKTogc3RyaW5nIHtcclxuXHRcdFx0XHRpZiAoY29sb3IuaHNsYS5hID09PSAxKSB7XHJcblx0XHRcdFx0XHRyZXR1cm4gYGhzbCgke2NvbG9yLmhzbGEuaH0sICR7KGNvbG9yLmhzbGEucyAqIDEwMCkudG9GaXhlZCgyKX0lLCAkeyhjb2xvci5oc2xhLmwgKiAxMDApLnRvRml4ZWQoMil9JSlgO1xyXG5cdFx0XHRcdH1cclxuXHJcblx0XHRcdFx0cmV0dXJuIENvbG9yLkZvcm1hdC5DU1MuZm9ybWF0SFNMQShjb2xvcik7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIU0xBKGNvbG9yOiBDb2xvcik6IHN0cmluZyB7XHJcblx0XHRcdFx0cmV0dXJuIGBoc2xhKCR7Y29sb3IuaHNsYS5ofSwgJHsoY29sb3IuaHNsYS5zICogMTAwKS50b0ZpeGVkKDIpfSUsICR7KGNvbG9yLmhzbGEubCAqIDEwMCkudG9GaXhlZCgyKX0lLCAke2NvbG9yLmhzbGEuYS50b0ZpeGVkKDIpfSlgO1xyXG5cdFx0XHR9XHJcblxyXG5cdFx0XHRmdW5jdGlvbiBfdG9Ud29EaWdpdEhleChuOiBudW1iZXIpOiBzdHJpbmcge1xyXG5cdFx0XHRcdGNvbnN0IHIgPSBuLnRvU3RyaW5nKDE2KTtcclxuXHRcdFx0XHRyZXR1cm4gci5sZW5ndGggIT09IDIgPyAnMCcgKyByIDogcjtcclxuXHRcdFx0fVxyXG5cclxuXHRcdFx0LyoqXHJcblx0XHRcdCAqIEZvcm1hdHMgdGhlIGNvbG9yIGFzICNSUkdHQkJcclxuXHRcdFx0ICovXHJcblx0XHRcdGV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIZXgoY29sb3I6IENvbG9yKTogc3RyaW5nIHtcclxuXHRcdFx0XHRyZXR1cm4gYCMke190b1R3b0RpZ2l0SGV4KGNvbG9yLnJnYmEucil9JHtfdG9Ud29EaWdpdEhleChjb2xvci5yZ2JhLmcpfSR7X3RvVHdvRGlnaXRIZXgoY29sb3IucmdiYS5iKX1gO1xyXG5cdFx0XHR9XHJcblxyXG5cdFx0XHQvKipcclxuXHRcdFx0ICogRm9ybWF0cyB0aGUgY29sb3IgYXMgI1JSR0dCQkFBXHJcblx0XHRcdCAqIElmICdjb21wYWN0JyBpcyBzZXQsIGNvbG9ycyB3aXRob3V0IHRyYW5zcGFyYW5jeSB3aWxsIGJlIHByaW50ZWQgYXMgI1JSR0dCQlxyXG5cdFx0XHQgKi9cclxuXHRcdFx0ZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEhleEEoY29sb3I6IENvbG9yLCBjb21wYWN0ID0gZmFsc2UpOiBzdHJpbmcge1xyXG5cdFx0XHRcdGlmIChjb21wYWN0ICYmIGNvbG9yLnJnYmEuYSA9PT0gMSkge1xyXG5cdFx0XHRcdFx0cmV0dXJuIENvbG9yLkZvcm1hdC5DU1MuZm9ybWF0SGV4KGNvbG9yKTtcclxuXHRcdFx0XHR9XHJcblxyXG5cdFx0XHRcdHJldHVybiBgIyR7X3RvVHdvRGlnaXRIZXgoY29sb3IucmdiYS5yKX0ke190b1R3b0RpZ2l0SGV4KGNvbG9yLnJnYmEuZyl9JHtfdG9Ud29EaWdpdEhleChjb2xvci5yZ2JhLmIpfSR7X3RvVHdvRGlnaXRIZXgoTWF0aC5yb3VuZChjb2xvci5yZ2JhLmEgKiAyNTUpKX1gO1xyXG5cdFx0XHR9XHJcblxyXG5cdFx0XHQvKipcclxuXHRcdFx0ICogVGhlIGRlZmF1bHQgZm9ybWF0IHdpbGwgdXNlIEhFWCBpZiBvcGFxdWUgYW5kIFJHQkEgb3RoZXJ3aXNlLlxyXG5cdFx0XHQgKi9cclxuXHRcdFx0ZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdChjb2xvcjogQ29sb3IpOiBzdHJpbmcge1xyXG5cdFx0XHRcdGlmIChjb2xvci5pc09wYXF1ZSgpKSB7XHJcblx0XHRcdFx0XHRyZXR1cm4gQ29sb3IuRm9ybWF0LkNTUy5mb3JtYXRIZXgoY29sb3IpO1xyXG5cdFx0XHRcdH1cclxuXHJcblx0XHRcdFx0cmV0dXJuIENvbG9yLkZvcm1hdC5DU1MuZm9ybWF0UkdCQShjb2xvcik7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdC8qKlxyXG5cdFx0XHQgKiBDb252ZXJ0cyBhbiBIZXggY29sb3IgdmFsdWUgdG8gYSBDb2xvci5cclxuXHRcdFx0ICogcmV0dXJucyByLCBnLCBhbmQgYiBhcmUgY29udGFpbmVkIGluIHRoZSBzZXQgWzAsIDI1NV1cclxuXHRcdFx0ICogQHBhcmFtIGhleCBzdHJpbmcgKCNSR0IsICNSR0JBLCAjUlJHR0JCIG9yICNSUkdHQkJBQSkuXHJcblx0XHRcdCAqL1xyXG5cdFx0XHRleHBvcnQgZnVuY3Rpb24gcGFyc2VIZXgoaGV4OiBzdHJpbmcpOiBDb2xvciB8IG51bGwge1xyXG5cdFx0XHRcdGNvbnN0IGxlbmd0aCA9IGhleC5sZW5ndGg7XHJcblxyXG5cdFx0XHRcdGlmIChsZW5ndGggPT09IDApIHtcclxuXHRcdFx0XHRcdC8vIEludmFsaWQgY29sb3JcclxuXHRcdFx0XHRcdHJldHVybiBudWxsO1xyXG5cdFx0XHRcdH1cclxuXHJcblx0XHRcdFx0aWYgKGhleC5jaGFyQ29kZUF0KDApICE9PSBDaGFyQ29kZS5IYXNoKSB7XHJcblx0XHRcdFx0XHQvLyBEb2VzIG5vdCBiZWdpbiB3aXRoIGEgI1xyXG5cdFx0XHRcdFx0cmV0dXJuIG51bGw7XHJcblx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHRpZiAobGVuZ3RoID09PSA3KSB7XHJcblx0XHRcdFx0XHQvLyAjUlJHR0JCIGZvcm1hdFxyXG5cdFx0XHRcdFx0Y29uc3QgciA9IDE2ICogX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoMSkpICsgX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoMikpO1xyXG5cdFx0XHRcdFx0Y29uc3QgZyA9IDE2ICogX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoMykpICsgX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoNCkpO1xyXG5cdFx0XHRcdFx0Y29uc3QgYiA9IDE2ICogX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoNSkpICsgX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoNikpO1xyXG5cdFx0XHRcdFx0cmV0dXJuIG5ldyBDb2xvcihuZXcgUkdCQShyLCBnLCBiLCAxKSk7XHJcblx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHRpZiAobGVuZ3RoID09PSA5KSB7XHJcblx0XHRcdFx0XHQvLyAjUlJHR0JCQUEgZm9ybWF0XHJcblx0XHRcdFx0XHRjb25zdCByID0gMTYgKiBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCgxKSkgKyBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCgyKSk7XHJcblx0XHRcdFx0XHRjb25zdCBnID0gMTYgKiBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCgzKSkgKyBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCg0KSk7XHJcblx0XHRcdFx0XHRjb25zdCBiID0gMTYgKiBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCg1KSkgKyBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCg2KSk7XHJcblx0XHRcdFx0XHRjb25zdCBhID0gMTYgKiBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCg3KSkgKyBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCg4KSk7XHJcblx0XHRcdFx0XHRyZXR1cm4gbmV3IENvbG9yKG5ldyBSR0JBKHIsIGcsIGIsIGEgLyAyNTUpKTtcclxuXHRcdFx0XHR9XHJcblxyXG5cdFx0XHRcdGlmIChsZW5ndGggPT09IDQpIHtcclxuXHRcdFx0XHRcdC8vICNSR0IgZm9ybWF0XHJcblx0XHRcdFx0XHRjb25zdCByID0gX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoMSkpO1xyXG5cdFx0XHRcdFx0Y29uc3QgZyA9IF9wYXJzZUhleERpZ2l0KGhleC5jaGFyQ29kZUF0KDIpKTtcclxuXHRcdFx0XHRcdGNvbnN0IGIgPSBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCgzKSk7XHJcblx0XHRcdFx0XHRyZXR1cm4gbmV3IENvbG9yKG5ldyBSR0JBKDE2ICogciArIHIsIDE2ICogZyArIGcsIDE2ICogYiArIGIpKTtcclxuXHRcdFx0XHR9XHJcblxyXG5cdFx0XHRcdGlmIChsZW5ndGggPT09IDUpIHtcclxuXHRcdFx0XHRcdC8vICNSR0JBIGZvcm1hdFxyXG5cdFx0XHRcdFx0Y29uc3QgciA9IF9wYXJzZUhleERpZ2l0KGhleC5jaGFyQ29kZUF0KDEpKTtcclxuXHRcdFx0XHRcdGNvbnN0IGcgPSBfcGFyc2VIZXhEaWdpdChoZXguY2hhckNvZGVBdCgyKSk7XHJcblx0XHRcdFx0XHRjb25zdCBiID0gX3BhcnNlSGV4RGlnaXQoaGV4LmNoYXJDb2RlQXQoMykpO1xyXG5cdFx0XHRcdFx0Y29uc3QgYSA9IF9wYXJzZUhleERpZ2l0KGhleC5jaGFyQ29kZUF0KDQpKTtcclxuXHRcdFx0XHRcdHJldHVybiBuZXcgQ29sb3IobmV3IFJHQkEoMTYgKiByICsgciwgMTYgKiBnICsgZywgMTYgKiBiICsgYiwgKDE2ICogYSArIGEpIC8gMjU1KSk7XHJcblx0XHRcdFx0fVxyXG5cclxuXHRcdFx0XHQvLyBJbnZhbGlkIGNvbG9yXHJcblx0XHRcdFx0cmV0dXJuIG51bGw7XHJcblx0XHRcdH1cclxuXHJcblx0XHRcdGZ1bmN0aW9uIF9wYXJzZUhleERpZ2l0KGNoYXJDb2RlOiBDaGFyQ29kZSk6IG51bWJlciB7XHJcblx0XHRcdFx0c3dpdGNoIChjaGFyQ29kZSkge1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDA6IHJldHVybiAwO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDE6IHJldHVybiAxO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDI6IHJldHVybiAyO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDM6IHJldHVybiAzO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDQ6IHJldHVybiA0O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDU6IHJldHVybiA1O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDY6IHJldHVybiA2O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDc6IHJldHVybiA3O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDg6IHJldHVybiA4O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5EaWdpdDk6IHJldHVybiA5O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5hOiByZXR1cm4gMTA7XHJcblx0XHRcdFx0XHRjYXNlIENoYXJDb2RlLkE6IHJldHVybiAxMDtcclxuXHRcdFx0XHRcdGNhc2UgQ2hhckNvZGUuYjogcmV0dXJuIDExO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5COiByZXR1cm4gMTE7XHJcblx0XHRcdFx0XHRjYXNlIENoYXJDb2RlLmM6IHJldHVybiAxMjtcclxuXHRcdFx0XHRcdGNhc2UgQ2hhckNvZGUuQzogcmV0dXJuIDEyO1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5kOiByZXR1cm4gMTM7XHJcblx0XHRcdFx0XHRjYXNlIENoYXJDb2RlLkQ6IHJldHVybiAxMztcclxuXHRcdFx0XHRcdGNhc2UgQ2hhckNvZGUuZTogcmV0dXJuIDE0O1xyXG5cdFx0XHRcdFx0Y2FzZSBDaGFyQ29kZS5FOiByZXR1cm4gMTQ7XHJcblx0XHRcdFx0XHRjYXNlIENoYXJDb2RlLmY6IHJldHVybiAxNTtcclxuXHRcdFx0XHRcdGNhc2UgQ2hhckNvZGUuRjogcmV0dXJuIDE1O1xyXG5cdFx0XHRcdH1cclxuXHRcdFx0XHRyZXR1cm4gMDtcclxuXHRcdFx0fVxyXG5cdFx0fVxyXG5cdH1cclxufVxyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUtPLElBQVcsV0FBWCxrQkFBV0EsY0FBWDtBQUNOLEVBQUFBLG9CQUFBLFVBQU8sS0FBUDtBQUlBLEVBQUFBLG9CQUFBLGVBQVksS0FBWjtBQUlBLEVBQUFBLG9CQUFBLFNBQU0sS0FBTjtBQUlBLEVBQUFBLG9CQUFBLGNBQVcsTUFBWDtBQUlBLEVBQUFBLG9CQUFBLG9CQUFpQixNQUFqQjtBQUNBLEVBQUFBLG9CQUFBLFdBQVEsTUFBUjtBQUlBLEVBQUFBLG9CQUFBLHFCQUFrQixNQUFsQjtBQUlBLEVBQUFBLG9CQUFBLGlCQUFjLE1BQWQ7QUFJQSxFQUFBQSxvQkFBQSxVQUFPLE1BQVA7QUFJQSxFQUFBQSxvQkFBQSxnQkFBYSxNQUFiO0FBSUEsRUFBQUEsb0JBQUEsaUJBQWMsTUFBZDtBQUlBLEVBQUFBLG9CQUFBLGVBQVksTUFBWjtBQUlBLEVBQUFBLG9CQUFBLGlCQUFjLE1BQWQ7QUFJQSxFQUFBQSxvQkFBQSxlQUFZLE1BQVo7QUFJQSxFQUFBQSxvQkFBQSxnQkFBYSxNQUFiO0FBSUEsRUFBQUEsb0JBQUEsY0FBVyxNQUFYO0FBSUEsRUFBQUEsb0JBQUEsVUFBTyxNQUFQO0FBSUEsRUFBQUEsb0JBQUEsV0FBUSxNQUFSO0FBSUEsRUFBQUEsb0JBQUEsVUFBTyxNQUFQO0FBSUEsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBSUEsRUFBQUEsb0JBQUEsV0FBUSxNQUFSO0FBRUEsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBQ0EsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBS0EsRUFBQUEsb0JBQUEsV0FBUSxNQUFSO0FBSUEsRUFBQUEsb0JBQUEsZUFBWSxNQUFaO0FBSUEsRUFBQUEsb0JBQUEsY0FBVyxNQUFYO0FBSUEsRUFBQUEsb0JBQUEsWUFBUyxNQUFUO0FBSUEsRUFBQUEsb0JBQUEsaUJBQWMsTUFBZDtBQUlBLEVBQUFBLG9CQUFBLGtCQUFlLE1BQWY7QUFJQSxFQUFBQSxvQkFBQSxZQUFTLE1BQVQ7QUFFQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFLQSxFQUFBQSxvQkFBQSx1QkFBb0IsTUFBcEI7QUFJQSxFQUFBQSxvQkFBQSxlQUFZLE1BQVo7QUFJQSxFQUFBQSxvQkFBQSx3QkFBcUIsTUFBckI7QUFJQSxFQUFBQSxvQkFBQSxXQUFRLE1BQVI7QUFJQSxFQUFBQSxvQkFBQSxlQUFZLE1BQVo7QUFJQSxFQUFBQSxvQkFBQSxjQUFXLE1BQVg7QUFFQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE1BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFDQSxFQUFBQSxvQkFBQSxPQUFJLE9BQUo7QUFLQSxFQUFBQSxvQkFBQSxvQkFBaUIsT0FBakI7QUFJQSxFQUFBQSxvQkFBQSxVQUFPLE9BQVA7QUFJQSxFQUFBQSxvQkFBQSxxQkFBa0IsT0FBbEI7QUFJQSxFQUFBQSxvQkFBQSxXQUFRLE9BQVI7QUFFQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSxtQ0FBZ0MsT0FBaEM7QUFDQSxFQUFBQSxvQkFBQSx1QkFBb0IsT0FBcEI7QUFDQSxFQUFBQSxvQkFBQSx3QkFBcUIsT0FBckI7QUFDQSxFQUFBQSxvQkFBQSwwQkFBdUIsT0FBdkI7QUFDQSxFQUFBQSxvQkFBQSx1QkFBb0IsT0FBcEI7QUFDQSxFQUFBQSxvQkFBQSwyQkFBd0IsT0FBeEI7QUFDQSxFQUFBQSxvQkFBQSwyQkFBd0IsT0FBeEI7QUFDQSxFQUFBQSxvQkFBQSw0QkFBeUIsT0FBekI7QUFDQSxFQUFBQSxvQkFBQSw0QkFBeUIsT0FBekI7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSx1QkFBb0IsT0FBcEI7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSw0Q0FBeUMsT0FBekM7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSxnQ0FBNkIsT0FBN0I7QUFDQSxFQUFBQSxvQkFBQSxvQ0FBaUMsT0FBakM7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxtQ0FBZ0MsT0FBaEM7QUFDQSxFQUFBQSxvQkFBQSxvQ0FBaUMsT0FBakM7QUFDQSxFQUFBQSxvQkFBQSxvQ0FBaUMsT0FBakM7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxrQ0FBK0IsT0FBL0I7QUFDQSxFQUFBQSxvQkFBQSxrQ0FBK0IsT0FBL0I7QUFDQSxFQUFBQSxvQkFBQSxzQkFBbUIsT0FBbkI7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSwrQkFBNEIsT0FBNUI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxrQ0FBK0IsT0FBL0I7QUFDQSxFQUFBQSxvQkFBQSx3Q0FBcUMsT0FBckM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSwyQkFBd0IsT0FBeEI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSw0QkFBeUIsT0FBekI7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSx5QkFBc0IsT0FBdEI7QUFDQSxFQUFBQSxvQkFBQSx3QkFBcUIsT0FBckI7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSw0Q0FBeUMsT0FBekM7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSx5Q0FBc0MsT0FBdEM7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSw2QkFBMEIsT0FBMUI7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSwwQkFBdUIsT0FBdkI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSwrQkFBNEIsT0FBNUI7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSwrQkFBNEIsT0FBNUI7QUFDQSxFQUFBQSxvQkFBQSx5QkFBc0IsT0FBdEI7QUFDQSxFQUFBQSxvQkFBQSxnQ0FBNkIsT0FBN0I7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxtQ0FBZ0MsT0FBaEM7QUFDQSxFQUFBQSxvQkFBQSwrQkFBNEIsT0FBNUI7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSxtQ0FBZ0MsT0FBaEM7QUFDQSxFQUFBQSxvQkFBQSw0Q0FBeUMsT0FBekM7QUFDQSxFQUFBQSxvQkFBQSxrQ0FBK0IsT0FBL0I7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxrQ0FBK0IsT0FBL0I7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSx3Q0FBcUMsT0FBckM7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSx5QkFBc0IsT0FBdEI7QUFDQSxFQUFBQSxvQkFBQSx5QkFBc0IsT0FBdEI7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSx3REFBcUQsT0FBckQ7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSxpQ0FBOEIsT0FBOUI7QUFDQSxFQUFBQSxvQkFBQSxnQ0FBNkIsT0FBN0I7QUFDQSxFQUFBQSxvQkFBQSxtQ0FBZ0MsT0FBaEM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSxvQ0FBaUMsT0FBakM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSwrQkFBNEIsT0FBNUI7QUFDQSxFQUFBQSxvQkFBQSxxQ0FBa0MsT0FBbEM7QUFDQSxFQUFBQSxvQkFBQSw4QkFBMkIsT0FBM0I7QUFDQSxFQUFBQSxvQkFBQSx1Q0FBb0MsT0FBcEM7QUFDQSxFQUFBQSxvQkFBQSwrQ0FBNEMsT0FBNUM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFDQSxFQUFBQSxvQkFBQSxzQ0FBbUMsT0FBbkM7QUFNQSxFQUFBQSxvQkFBQSxvQkFBaUIsUUFBakI7QUFLQSxFQUFBQSxvQkFBQSx5QkFBc0IsUUFBdEI7QUFLQSxFQUFBQSxvQkFBQSxlQUFZLE9BQVo7QUFHQSxFQUFBQSxvQkFBQSxrQkFBZSxNQUFmO0FBQ0EsRUFBQUEsb0JBQUEsb0JBQWlCLE1BQWpCO0FBQ0EsRUFBQUEsb0JBQUEsaUJBQWMsT0FBZDtBQUNBLEVBQUFBLG9CQUFBLGNBQVcsT0FBWDtBQUNBLEVBQUFBLG9CQUFBLG9CQUFpQixPQUFqQjtBQUNBLEVBQUFBLG9CQUFBLGVBQVksT0FBWjtBQUNBLEVBQUFBLG9CQUFBLHNDQUFtQyxPQUFuQztBQUNBLEVBQUFBLG9CQUFBLHVDQUFvQyxPQUFwQztBQUNBLEVBQUFBLG9CQUFBLG9DQUFpQyxPQUFqQztBQUNBLEVBQUFBLG9CQUFBLHNDQUFtQyxPQUFuQztBQUNBLEVBQUFBLG9CQUFBLCtDQUE0QyxPQUE1QztBQUNBLEVBQUFBLG9CQUFBLDhDQUEyQyxPQUEzQztBQUNBLEVBQUFBLG9CQUFBLCtCQUE0QixPQUE1QjtBQUNBLEVBQUFBLG9CQUFBLGlDQUE4QixPQUE5QjtBQUNBLEVBQUFBLG9CQUFBLGlDQUE4QixPQUE5QjtBQUNBLEVBQUFBLG9CQUFBLGtDQUErQixPQUEvQjtBQUNBLEVBQUFBLG9CQUFBLGFBQVUsT0FBVjtBQUNBLEVBQUFBLG9CQUFBLGlCQUFjLE9BQWQ7QUFDQSxFQUFBQSxvQkFBQSxrQkFBZSxPQUFmO0FBQ0EsRUFBQUEsb0JBQUEsY0FBVyxPQUFYO0FBQ0EsRUFBQUEsb0JBQUEsbUJBQWdCLE9BQWhCO0FBQ0EsRUFBQUEsb0JBQUEsMkJBQXdCLE9BQXhCO0FBQ0EsRUFBQUEsb0JBQUEsbUNBQWdDLE9BQWhDO0FBQ0EsRUFBQUEsb0JBQUEsb0NBQWlDLE9BQWpDO0FBQ0EsRUFBQUEsb0JBQUEsMkNBQXdDLE9BQXhDO0FBQ0EsRUFBQUEsb0JBQUEscUNBQWtDLE9BQWxDO0FBQ0EsRUFBQUEsb0JBQUEsb0NBQWlDLE9BQWpDO0FBQ0EsRUFBQUEsb0JBQUEsb0NBQWlDLE9BQWpDO0FBQ0EsRUFBQUEsb0JBQUEsMENBQXVDLE9BQXZDO0FBQ0EsRUFBQUEsb0JBQUEsK0NBQTRDLE9BQTVDO0FBQ0EsRUFBQUEsb0JBQUEsZ0RBQTZDLE9BQTdDO0FBQ0EsRUFBQUEsb0JBQUEsbUNBQWdDLE9BQWhDO0FBQ0EsRUFBQUEsb0JBQUEsMENBQXVDLE9BQXZDO0FBQ0EsRUFBQUEsb0JBQUEsd0NBQXFDLE9BQXJDO0FBQ0EsRUFBQUEsb0JBQUEsMENBQXVDLE9BQXZDO0FBQ0EsRUFBQUEsb0JBQUEsMkNBQXdDLE9BQXhDO0FBQ0EsRUFBQUEsb0JBQUEsZ0NBQTZCLE9BQTdCO0FBQ0EsRUFBQUEsb0JBQUEsMkNBQXdDLE9BQXhDO0FBQ0EsRUFBQUEsb0JBQUEsa0RBQStDLE9BQS9DO0FBQ0EsRUFBQUEsb0JBQUEsa0RBQStDLE9BQS9DO0FBQ0EsRUFBQUEsb0JBQUEsaUNBQThCLE9BQTlCO0FBQ0EsRUFBQUEsb0JBQUEsb0NBQWlDLE9BQWpDO0FBQ0EsRUFBQUEsb0JBQUEsdUNBQW9DLE9BQXBDO0FBQ0EsRUFBQUEsb0JBQUEscUNBQWtDLE9BQWxDO0FBQ0EsRUFBQUEsb0JBQUEsc0NBQW1DLE9BQW5DO0FBQ0EsRUFBQUEsb0JBQUEsb0NBQWlDLE9BQWpDO0FBQ0EsRUFBQUEsb0JBQUEsNkJBQTBCLE9BQTFCO0FBQ0EsRUFBQUEsb0JBQUEsa0NBQStCLE9BQS9CO0FBQ0EsRUFBQUEsb0JBQUEsc0NBQW1DLE9BQW5DO0FBQ0EsRUFBQUEsb0JBQUEsZ0NBQTZCLE9BQTdCO0FBQ0EsRUFBQUEsb0JBQUEsbUJBQWdCLE9BQWhCO0FBQ0EsRUFBQUEsb0JBQUEsNkJBQTBCLE9BQTFCO0FBQ0EsRUFBQUEsb0JBQUEscUJBQWtCLFFBQWxCO0FBQ0EsRUFBQUEsb0JBQUEsbUJBQWdCLFFBQWhCO0FBQ0EsRUFBQUEsb0JBQUEseUJBQXNCLFFBQXRCO0FBQ0EsRUFBQUEsb0JBQUEsdUNBQW9DLFFBQXBDO0FBQ0EsRUFBQUEsb0JBQUEsNkJBQTBCLFFBQTFCO0FBQ0Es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R0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQUEsUUFDOUQ7QUFFQSxZQUFJLFdBQVcsR0FBRztBQUVqQixnQkFBTSxJQUFJLGVBQWUsSUFBSSxXQUFXLENBQUMsQ0FBQztBQUMxQyxnQkFBTSxJQUFJLGVBQWUsSUFBSSxXQUFXLENBQUMsQ0FBQztBQUMxQyxnQkFBTSxJQUFJLGVBQWUsSUFBSSxXQUFXLENBQUMsQ0FBQztBQUMxQyxnQkFBTSxJQUFJLGVBQWUsSUFBSSxXQUFXLENBQUMsQ0FBQztBQUMxQyxpQkFBTyxJQUFJQSxPQUFNLElBQUksS0FBSyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxHQUFHLENBQUM7QUFBQSxRQUNsRjtBQUdBLGVBQU87QUFBQSxNQUNSO0FBakRPLE1BQUFFLEtBQVM7QUFtRGhCLGVBQVMsZUFBZSxVQUE0QjtBQUNuRCxnQkFBUSxVQUFVO0FBQUEsVUFDakIsS0FBSztBQUFpQixtQkFBTztBQUFBLFVBQzdCLEtBQUs7QUFBaUIsbUJBQU87QUFBQSxVQUM3QixLQUFLO0FBQWlCLG1CQUFPO0FBQUEsVUFDN0IsS0FBSztBQUFpQixtQkFBTztBQUFBLFVBQzdCLEtBQUs7QUFBaUIsbUJBQU87QUFBQSxVQUM3QixLQUFLO0FBQWlCLG1CQUFPO0FBQUEsVUFDN0IsS0FBSztBQUFpQixtQkFBTztBQUFBLFVBQzdCLEtBQUs7QUFBaUIsbUJBQU87QUFBQSxVQUM3QixLQUFLO0FBQWlCLG1CQUFPO0FBQUEsVUFDN0IsS0FBSztBQUFpQixtQkFBTztBQUFBLFVBQzdCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFVBQ3hCLEtBQUs7QUFBWSxtQkFBTztBQUFBLFFBQ3pCO0FBQ0EsZUFBTztBQUFBLE1BQ1I7QUFBQSxPQS9JZ0IsTUFBQUQsUUFBQSxRQUFBQSxRQUFBO0FBQUEsS0FERCxTQUFBRCxPQUFBLFdBQUFBLE9BQUE7QUFBQSxHQUREOyIsCiAgIm5hbWVzIjogWyJDaGFyQ29kZSIsICJDb2xvciIsICJGb3JtYXQiLCAiQ1NTIl0KfQo=
