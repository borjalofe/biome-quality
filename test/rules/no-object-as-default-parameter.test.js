import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-object-as-default-parameter";

// A parameter default that is an object or array literal is re-created on every
// call, so a write into it dies with the call while the signature reads like
// persisted state. The fixture pins five shapes: a declaration, an arrow, a
// class method, a callback parameter and a destructured pattern whose fallback
// is the literal. Severity is `warn`, so a plain lint exits 0 and
// `--error-on-warnings` is the gate the fixture harness uses.
const EXPECTED_LINES = [2, 8, 15, 21, 26];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // A `warn` diagnostic fails a build only under `--error-on-warnings`, which
  // the fixture gate passes and this plain run does not.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on warn");
});

test("the 5 diagnostics land on lines 2, 8, 15, 21 and 26", () => {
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

test("every reported diagnostic carries severity warn", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.ok(diagnostics.length > 0, "the positive fixture must report diagnostics to assert on");
  for (const diagnostic of diagnostics) {
    // The JSON reporter prints the enum, where a plugin `warn` arrives as
    // `warning`; the human reporter prints `warn`.
    assert.equal(diagnostic.severity, "warning", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
