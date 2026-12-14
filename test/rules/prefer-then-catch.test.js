import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "prefer-then-catch";

// A two-argument `then` covers a rejection of the receiver but not a rejection
// thrown inside the first handler, so the chain loses the error exactly where a
// handler can throw. The fixture pins the four shapes the rule reports and keeps
// the single-argument call, the `then().catch()` chain, the `null` slot and
// `finally` silent. Severity is `info`, so neither plain lint nor
// `--error-on-warnings` fails on it.
const EXPECTED_LINES = [3, 8, 16, 21];

test("the positive fixture reports exactly 4 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    4,
    `expected 4 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // An `info` diagnostic never fails a build, with or without
  // `--error-on-warnings`.
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});

test("the 4 diagnostics land on lines 3, 8, 16 and 21", () => {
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
