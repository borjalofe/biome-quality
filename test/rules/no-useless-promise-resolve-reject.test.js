import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-useless-promise-resolve-reject";
const EXPECTED_LINES = [3, 9, 15, 20, 27];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // The rule ships at `info`, which never fails a build: not even
  // `--error-on-warnings` promotes it, and the gate promotes the severity in a
  // temp copy instead.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});

test("the 5 diagnostics land on lines 3, 9, 15, 20 and 27", () => {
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

  assert.ok(diagnostics.length > 0, "the positive fixture must report diagnostics to assert on");
  for (const diagnostic of diagnostics) {
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
