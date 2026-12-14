import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-non-existent-operator";

// `=+`, `=-` and `=!` are not operators: the parser reads an assignment whose
// right side is unary, so `total =+ 1` sets `total` to `1` and discards the
// accumulation. The fixture pins the three spellings plus a member target and a
// member operand, and keeps compound assignment, a binary right side, an
// increment, a declarator and a plain literal assignment silent.
// Severity is `warn`: plain lint exits 0, `--error-on-warnings` exits 1.
const EXPECTED_LINES = [3, 9, 15, 22, 29];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // A `warn` diagnostic does not fail a plain lint run.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on warn");
});

test("the 5 diagnostics land on lines 3, 9, 15, 22 and 29", () => {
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

test("every diagnostic carries severity warn", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.ok(diagnostics.length > 0, "no diagnostics to check");
  for (const diagnostic of diagnostics) {
    // The JSON reporter prints the severity enum, so a plugin `warn` arrives as
    // `warning`; the human reporter prints `warn`.
    assert.equal(diagnostic.severity, "warning", `unexpected severity at line ${diagnostic.line}`);
  }
});
