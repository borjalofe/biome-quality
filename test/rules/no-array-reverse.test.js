import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-array-reverse";

// The rule reports a zero-argument call to a member named `reverse`, in statement
// or expression position, at the span of the call. The positive fixture pins the
// statement form, the copy-shaped assignment, the returned array, the chained
// call and a method body; the negative fixture pins the four shapes the pattern
// must leave alone: the non-mutating sibling, a different mutating method, a call
// with an argument, the prototype path and a standalone helper. Severity is
// `warn`, so a plain lint exits 0 and `--error-on-warnings` is the gate the
// fixture harness passes.
const EXPECTED_LINES = [3, 9, 15, 20, 26];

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

test("the 5 diagnostics land on lines 3, 9, 15, 20 and 26", () => {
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
