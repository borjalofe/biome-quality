import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { diagnosticLines, fixturePath, lintFixture } from "../helpers/lint.mjs";

const SLUG = "param-names";

// The rule reports the executor's parameter list of `new Promise` when the two
// parameters are not named `resolve` and `reject` in that order. The positive
// fixture pins the three shapes that must report: a renamed pair, an
// abbreviated pair in a `function` expression, and the swapped pair.
const EXPECTED_LINES = [2, 6, 10];
// The parameter list node starts after the opening parenthesis and ends
// before the closing one, so the underline covers the names and the comma,
// not the parentheses around them. Recorded as a deviation from the issue.
const EXPECTED_SPANS = ["ok, fail", "res, rej", "reject, resolve"];

/** Start and end columns of every plugin diagnostic, in report order. */
function diagnosticColumns(stdout) {
  const report = JSON.parse(stdout);
  return (report.diagnostics ?? []).map((diagnostic) => ({
    line: diagnostic.location.start.line,
    start: diagnostic.location.start.column,
    end: diagnostic.location.end.column,
  }));
}

test("the positive fixture reports exactly 3 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.js");

  assert.equal(
    diagnostics.length,
    3,
    `expected 3 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // An `info` diagnostic never fails a build, with or without
  // `--error-on-warnings`; that is the severity contract this rule ships with.
  assert.equal(status, 0, "biome lint must exit 0 on an info diagnostic");
});

test("the 3 diagnostics land on lines 2, 6 and 10", () => {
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

  assert.equal(diagnostics.length, 3, "the positive fixture must report 3 diagnostics");
  for (const diagnostic of diagnostics) {
    // The JSON reporter prints the enum: a plugin `info` arrives as `info`,
    // while the human reporter prints `info` as well.
    assert.equal(diagnostic.severity, "info", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});

test("every reported span covers the executor parameter names", () => {
  const { stdout } = lintFixture(SLUG, "positive.js");
  const columns = diagnosticColumns(stdout);

  assert.equal(columns.length, 3, `expected 3 spans, got ${columns.length}`);
  for (const [index, span] of columns.entries()) {
    assert.equal(span.line, EXPECTED_LINES[index]);
    // Columns are 1-based and the end column is exclusive, so slicing the
    // fixture line reproduces the underlined text.
    const source = readFileSync(fixturePath(SLUG, "positive.js"), "utf8").split("\n");
    assert.equal(
      source[span.line - 1].slice(span.start - 1, span.end - 1),
      EXPECTED_SPANS[index],
      `line ${span.line}: span ${span.start}-${span.end} does not cover ${EXPECTED_SPANS[index]}`,
    );
    assert.equal(
      source[span.line - 1].slice(span.start - 2, span.start - 1),
      "(",
      `line ${span.line}: the span must start right after the opening parenthesis`,
    );
  }
});
