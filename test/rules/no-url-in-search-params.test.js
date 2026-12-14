import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-url-in-search-params";

// `new URLSearchParams(text)` parses `text` as a query string, so a URL lands in
// the parameter name and `get` returns null. The fixture pins a string literal,
// a template literal with no substitution, a string that reaches a binding, a
// non-http scheme and a call inside a method body, and keeps a query string, an
// empty string, the record form, a binding and a `new URL(...)` call silent.
// Severity is `info`: the call exits 0 with and without `--error-on-warnings`.
const EXPECTED_LINES = [3, 8, 13, 19, 25];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // An `info` diagnostic fails nothing, with or without --error-on-warnings.
  assert.equal(status, 0, "biome lint must exit 0 on info");
});

test("the 5 diagnostics land on lines 3, 8, 13, 19 and 25", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the negative fixture reports 0 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "negative.js");

  assert.deepEqual(
    diagnostics.map((diagnostic) => diagnostic.line),
    [],
  );
  assert.equal(status, 0, "the negative fixture must stay silent");
});

test("every diagnostic carries severity info", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.ok(diagnostics.length > 0, "no diagnostics to check");
  for (const diagnostic of diagnostics) {
    assert.equal(diagnostic.severity, "info", `unexpected severity at line ${diagnostic.line}`);
  }
});
