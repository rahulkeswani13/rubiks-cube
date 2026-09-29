// Loaded only by the lint script. typescript-eslint 8 parses with the
// TypeScript 6 compiler API, while the app typechecks with TypeScript 7.
const Module = require("module");

const typescript6 = require.resolve("typescript-6");
const original = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === "typescript") {
    return typescript6;
  }
  return original.call(this, request, parent, isMain, options);
};
