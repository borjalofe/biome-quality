import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, fixturePath, lintFixture, runLint } from "../helpers/lint.mjs";

const SLUG = "no-undefined-assignment";

// Three shapes, not four. The issue's `## Cases` table also lists `let cache = undefined;`
// and `var timer = undefined;`, and `lint/complexity/noUselessUndefinedInitialization`
// reports both under the default preset: they left the scope with that measurement
// (`evidence/no-undefined-assignment/measurement.md`). What remains is what no built-in
// reports: the reassignment of an existing binding, a `const` declarator, and a logical
// assignment whose right-hand side is `undefined`.
const EXPECTED_LINES = [6, 9, 11];

const MESSAGE =
  "Assigning `undefined` states what a missing initializer already means, and a reader cannot tell it apart from a value that was never set. Omit the initializer, or assign the value the binding is meant to hold.";

test("the positive fixture reports exactly 3 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    3,
    `expected 3 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});

test("the 3 diagnostics land on lines 6, 9 and 11", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("every reported diagnostic carries severity info and the rule message", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(diagnostics.length, 3, "the severity loop needs every diagnostic to run");
  for (const diagnostic of diagnostics) {
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.severity}`);
    assert.equal(diagnostic.message, MESSAGE, `line ${diagnostic.line}`);
  }
});

test("the negative fixture reports 0 diagnostics, including the forms the built-ins cover", () => {
  const { status, diagnostics } = lintFixture(SLUG, "negative.js");

  assert.deepEqual(
    diagnosticLines(diagnostics),
    [],
    `expected no diagnostics, got:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  assert.equal(status, 0);
});

test("--error-on-warnings still exits 0 on both fixtures, which is what info means", () => {
  for (const file of ["positive.js", "negative.js"]) {
    const { status } = runLint({
      files: [fixturePath(SLUG, file)],
      args: ["--error-on-warnings"],
    });
    assert.equal(status, 0, `${file} must not fail on info severity`);
  }
});

test("each diagnostic covers one line, so the underline is the statement and not the file", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(diagnostics.length, 3, "the span loop needs every diagnostic to run");
  for (const diagnostic of diagnostics) {
    assert.equal(
      diagnostic.endLine,
      diagnostic.line,
      `line ${diagnostic.line} spans to ${diagnostic.endLine}`,
    );
  }
});
