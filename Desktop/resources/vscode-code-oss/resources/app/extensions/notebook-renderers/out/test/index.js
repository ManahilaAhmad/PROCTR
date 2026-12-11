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
var path = __toESM(require("path"));
var testRunner = __toESM(require("../../../../test/integration/electron/testrunner"));
const options = {
  ui: "tdd",
  color: true,
  timeout: 6e4
};
let suite = "";
if (process.env.VSCODE_BROWSER) {
  suite = `${process.env.VSCODE_BROWSER} Browser Integration notebook output renderer Tests`;
} else if (process.env.REMOTE_VSCODE) {
  suite = "Remote Integration notebook output renderer Tests";
} else {
  suite = "Integration notebook output renderer Tests";
}
if (process.env.BUILD_ARTIFACTSTAGINGDIRECTORY || process.env.GITHUB_WORKSPACE) {
  options.reporter = "mocha-multi-reporters";
  options.reporterOptions = {
    reporterEnabled: "spec, mocha-junit-reporter",
    mochaJunitReporterReporterOptions: {
      testsuitesTitle: `${suite} ${process.platform}`,
      mochaFile: path.join(
        process.env.BUILD_ARTIFACTSTAGINGDIRECTORY || process.env.GITHUB_WORKSPACE || __dirname,
        `test-results/${process.platform}-${process.arch}-${suite.toLowerCase().replace(/[^\w]/g, "-")}-results.xml`
      )
    }
  };
}
testRunner.configure(options);
module.exports = testRunner;
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiQzpcXFVzZXJzXFxtYW5haFxcRG93bmxvYWRzXFxQUk9DVFIgUHJvamVjdFxcRGVza3RvcFxccHJvY3RyLWNvZGUtb3NzXFxleHRlbnNpb25zXFxub3RlYm9vay1yZW5kZXJlcnNcXHNyY1xcdGVzdFxcaW5kZXgudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAqICBDb3B5cmlnaHQgKGMpIE1pY3Jvc29mdCBDb3Jwb3JhdGlvbi4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cclxuICogIExpY2Vuc2VkIHVuZGVyIHRoZSBNSVQgTGljZW5zZS4gU2VlIExpY2Vuc2UudHh0IGluIHRoZSBwcm9qZWN0IHJvb3QgZm9yIGxpY2Vuc2UgaW5mb3JtYXRpb24uXHJcbiAqLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0qL1xyXG5cclxuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcclxuaW1wb3J0ICogYXMgdGVzdFJ1bm5lciBmcm9tICcuLi8uLi8uLi8uLi90ZXN0L2ludGVncmF0aW9uL2VsZWN0cm9uL3Rlc3RydW5uZXInO1xyXG5cclxuY29uc3Qgb3B0aW9uczogaW1wb3J0KCdtb2NoYScpLk1vY2hhT3B0aW9ucyA9IHtcclxuXHR1aTogJ3RkZCcsXHJcblx0Y29sb3I6IHRydWUsXHJcblx0dGltZW91dDogNjAwMDBcclxufTtcclxuXHJcbi8vIFRoZXNlIGludGVncmF0aW9uIHRlc3RzIGlzIGJlaW5nIHJ1biBpbiBtdWx0aXBsZSBlbnZpcm9ubWVudHMgKGVsZWN0cm9uLCB3ZWIsIHJlbW90ZSlcclxuLy8gc28gd2UgbmVlZCB0byBzZXQgdGhlIHN1aXRlIG5hbWUgYmFzZWQgb24gdGhlIGVudmlyb25tZW50IGFzIHRoZSBzdWl0ZSBuYW1lIGlzIHVzZWRcclxuLy8gZm9yIHRoZSB0ZXN0IHJlc3VsdHMgZmlsZSBuYW1lXHJcbmxldCBzdWl0ZSA9ICcnO1xyXG5pZiAocHJvY2Vzcy5lbnYuVlNDT0RFX0JST1dTRVIpIHtcclxuXHRzdWl0ZSA9IGAke3Byb2Nlc3MuZW52LlZTQ09ERV9CUk9XU0VSfSBCcm93c2VyIEludGVncmF0aW9uIG5vdGVib29rIG91dHB1dCByZW5kZXJlciBUZXN0c2A7XHJcbn0gZWxzZSBpZiAocHJvY2Vzcy5lbnYuUkVNT1RFX1ZTQ09ERSkge1xyXG5cdHN1aXRlID0gJ1JlbW90ZSBJbnRlZ3JhdGlvbiBub3RlYm9vayBvdXRwdXQgcmVuZGVyZXIgVGVzdHMnO1xyXG59IGVsc2Uge1xyXG5cdHN1aXRlID0gJ0ludGVncmF0aW9uIG5vdGVib29rIG91dHB1dCByZW5kZXJlciBUZXN0cyc7XHJcbn1cclxuXHJcbmlmIChwcm9jZXNzLmVudi5CVUlMRF9BUlRJRkFDVFNUQUdJTkdESVJFQ1RPUlkgfHwgcHJvY2Vzcy5lbnYuR0lUSFVCX1dPUktTUEFDRSkge1xyXG5cdG9wdGlvbnMucmVwb3J0ZXIgPSAnbW9jaGEtbXVsdGktcmVwb3J0ZXJzJztcclxuXHRvcHRpb25zLnJlcG9ydGVyT3B0aW9ucyA9IHtcclxuXHRcdHJlcG9ydGVyRW5hYmxlZDogJ3NwZWMsIG1vY2hhLWp1bml0LXJlcG9ydGVyJyxcclxuXHRcdG1vY2hhSnVuaXRSZXBvcnRlclJlcG9ydGVyT3B0aW9uczoge1xyXG5cdFx0XHR0ZXN0c3VpdGVzVGl0bGU6IGAke3N1aXRlfSAke3Byb2Nlc3MucGxhdGZvcm19YCxcclxuXHRcdFx0bW9jaGFGaWxlOiBwYXRoLmpvaW4oXHJcblx0XHRcdFx0cHJvY2Vzcy5lbnYuQlVJTERfQVJUSUZBQ1RTVEFHSU5HRElSRUNUT1JZIHx8IHByb2Nlc3MuZW52LkdJVEhVQl9XT1JLU1BBQ0UgfHwgX19kaXJuYW1lLFxyXG5cdFx0XHRcdGB0ZXN0LXJlc3VsdHMvJHtwcm9jZXNzLnBsYXRmb3JtfS0ke3Byb2Nlc3MuYXJjaH0tJHtzdWl0ZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoL1teXFx3XS9nLCAnLScpfS1yZXN1bHRzLnhtbGApXHJcblx0XHR9XHJcblx0fTtcclxufVxyXG5cclxudGVzdFJ1bm5lci5jb25maWd1cmUob3B0aW9ucyk7XHJcblxyXG5leHBvcnQgPSB0ZXN0UnVubmVyO1xyXG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUtBLFdBQXNCO0FBQ3RCLGlCQUE0QjtBQUU1QixNQUFNLFVBQXdDO0FBQUEsRUFDN0MsSUFBSTtBQUFBLEVBQ0osT0FBTztBQUFBLEVBQ1AsU0FBUztBQUNWO0FBS0EsSUFBSSxRQUFRO0FBQ1osSUFBSSxRQUFRLElBQUksZ0JBQWdCO0FBQy9CLFVBQVEsR0FBRyxRQUFRLElBQUksY0FBYztBQUN0QyxXQUFXLFFBQVEsSUFBSSxlQUFlO0FBQ3JDLFVBQVE7QUFDVCxPQUFPO0FBQ04sVUFBUTtBQUNUO0FBRUEsSUFBSSxRQUFRLElBQUksa0NBQWtDLFFBQVEsSUFBSSxrQkFBa0I7QUFDL0UsVUFBUSxXQUFXO0FBQ25CLFVBQVEsa0JBQWtCO0FBQUEsSUFDekIsaUJBQWlCO0FBQUEsSUFDakIsbUNBQW1DO0FBQUEsTUFDbEMsaUJBQWlCLEdBQUcsS0FBSyxJQUFJLFFBQVEsUUFBUTtBQUFBLE1BQzdDLFdBQVcsS0FBSztBQUFBLFFBQ2YsUUFBUSxJQUFJLGtDQUFrQyxRQUFRLElBQUksb0JBQW9CO0FBQUEsUUFDOUUsZ0JBQWdCLFFBQVEsUUFBUSxJQUFJLFFBQVEsSUFBSSxJQUFJLE1BQU0sWUFBWSxFQUFFLFFBQVEsVUFBVSxHQUFHLENBQUM7QUFBQSxNQUFjO0FBQUEsSUFDOUc7QUFBQSxFQUNEO0FBQ0Q7QUFFQSxXQUFXLFVBQVUsT0FBTztBQUU1QixpQkFBUzsiLAogICJuYW1lcyI6IFtdCn0K
