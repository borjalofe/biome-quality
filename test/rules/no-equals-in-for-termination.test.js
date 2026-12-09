import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-equals-in-for-termination";
const EXPECTED_LINES = [4, 13, 22, 31, 40];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // A `warn` diagnostic alone does not fail the build; only
  // `--error-on-warnings` turns it into a non-zero exit code.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on warnings");
});

test("the 5 diagnostics land on lines 4, 13, 22, 31 and 40", () => {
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
    // Biome's JSON reporter prints the lowercased Rust enum name, so the
    // `warn` severity reaches the test as `warning`.
    assert.equal(diagnostic.severity, "warning", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
