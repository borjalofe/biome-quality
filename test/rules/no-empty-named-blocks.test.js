import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-empty-named-blocks";

// Three statement forms, four positions. `positive.js:3` is the one the naive
// shape misses: a clause with two children (a default binding plus the named
// block) binds no metavariable in this dialect, so the rule anchors on the
// statement text instead of the clause. `negative.js:4` is the pin: `export {};`
// is a module marker with no module request, and reporting it would be a defect.
const EXPECTED_LINES = [1, 2, 3];
const EXPECTED_TYPE_LINES = [1];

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

test("the 3 diagnostics land on lines 1, 2 and 3", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the positive TypeScript fixture reports exactly 1 diagnostic at line 1", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.ts");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_TYPE_LINES);
  assert.equal(
    diagnostics.length,
    1,
    "import type {} declares a type dependency that names nothing",
  );
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});

test("the negative fixture reports 0 diagnostics, including line 4", () => {
  const { status, diagnostics } = lintFixture(SLUG, "negative.js");

  assert.deepEqual(
    diagnosticLines(diagnostics),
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
