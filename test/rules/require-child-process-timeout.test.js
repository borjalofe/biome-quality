import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "require-child-process-timeout";

// The rule reports a child process started through `spawn`, `exec` or `execFile`
// with neither a `timeout` nor a `signal`, including the options object that
// carries neither key. Severity is `info`: the call is correct JavaScript and the
// child usually finishes, so the missing bound is paid at the operational layer.
const EXPECTED_LINES = [5, 9, 13, 19];

test("the positive fixture reports exactly 4 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    4,
    `expected 4 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // An `info` diagnostic never changes an exit code, with or without the flag.
  assert.equal(status, 0, "biome lint must exit 0 on an info diagnostic");
});

test("the 4 diagnostics land on lines 5, 9, 13 and 19", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the negative fixture reports 0 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "negative.js");

  assert.deepEqual(
    diagnostics.map((diagnostic) => diagnostic.line),
    [],
    `expected no diagnostics, got:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  assert.equal(status, 0);
});

test("every reported diagnostic carries severity info", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(diagnostics.length, 4, "the positive fixture must report 4 diagnostics");
  for (const diagnostic of diagnostics) {
    // The JSON reporter prints its severity enum, where a plugin `warn`
    // arrives as `warning` and a plugin `info` as `info`.
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
