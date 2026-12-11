import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-duplicate-module-imports";

// The rule reaches the statement right before another one with the same
// specifier. `positive.js:9` duplicates a specifier imported on line 3 with a
// different binding form and is out of reach of the plugin dialect; the docs
// record it as a known false negative and the fixture keeps it, so the gap is
// visible instead of deleted.
const EXPECTED_LINES = [2, 5, 7];

test("the positive fixture reports exactly 3 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    3,
    `expected 3 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // The rule ships at `info`, which never fails a build: not even
  // `--error-on-warnings` promotes it, and the gate promotes the severity in a
  // temp copy instead.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});

test("the 3 diagnostics land on lines 2, 5 and 7", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the type-only fixture reports exactly 1 diagnostic on line 2", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.ts");

  assert.deepEqual(diagnosticLines(diagnostics), [2]);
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
