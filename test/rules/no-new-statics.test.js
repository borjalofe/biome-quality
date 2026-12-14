import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-new-statics";

// The rule reports `new` applied to a `Promise` static, which throws
// `TypeError: ... is not a constructor` before any promise exists. The fixture
// pins the two synchronous statics, the collection statics, the async form and
// the newer `allSettled`. Severity is `info`, decided by the false-positive
// corpus in `evidence/no-new-statics/fp-corpus.md`: the named pattern reports a
// project that binds a promise library to the name `Promise` across its whole
// codebase, so every diagnostic is advisory.
const EXPECTED_LINES = [3, 8, 13, 18, 23];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // An `info` diagnostic never fails a run, with or without
  // `--error-on-warnings`; the fixture gate promotes the rule to `error` so the
  // positive fixture still has to report.
  assert.equal(status, 0, "biome lint must exit 0 on an info diagnostic");
});

test("the 5 diagnostics land on lines 3, 8, 13, 18 and 23", () => {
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
    // The JSON reporter prints the enum, where a plugin `info` arrives as
    // `info` and a plugin `warn` as `warning`.
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
