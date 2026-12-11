import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-useless-promise-resolve-reject";
const EXPECTED_LINES = [3, 9, 15, 20, 27];
const RESOLVE_LINES = [3, 15, 20, 27];
const REJECT_LINES = [9];
const RESOLVE_MESSAGE =
  "The surrounding async function already adopts this value, so `return value` says the same thing without the wrapper.";
const REJECT_MESSAGE =
  "The surrounding async function already adopts this rejection, so `return Promise.reject(error)` equals throwing the error outside a `try`, and inside a `try` it bypasses a local `catch`.";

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

test("the resolve member reports the value message on lines 3, 15, 20 and 27", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  for (const line of RESOLVE_LINES) {
    const diagnostic = diagnostics.find((candidate) => candidate.line === line);
    assert.ok(diagnostic, `line ${line} must be reported`);
    assert.equal(diagnostic.message, RESOLVE_MESSAGE, `line ${line} message`);
  }
});

test("the reject member reports the rejection message on line 9", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  for (const line of REJECT_LINES) {
    const diagnostic = diagnostics.find((candidate) => candidate.line === line);
    assert.ok(diagnostic, `line ${line} must be reported`);
    assert.equal(diagnostic.message, REJECT_MESSAGE, `line ${line} message`);
  }
});

test("every reported diagnostic carries severity info", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.ok(diagnostics.length > 0, "the positive fixture must report diagnostics to assert on");
  for (const diagnostic of diagnostics) {
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
