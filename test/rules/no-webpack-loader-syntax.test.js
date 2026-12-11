import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-webpack-loader-syntax";

// Four positions, four forms: a `require` with `loader!resource`, a static
// import with the same request, a dynamic import with the leading `!` that
// skips configured loaders, a `loader?query!resource` and a re-export. The
// negative fixture pins what must stay silent, `const shout = "no! inline
// loader syntax here";` on line 3 above all: a `!` inside a string is not a
// loader request unless the statement asks the module system for that string.
const EXPECTED_LINES = [1, 2, 3, 4, 5];
const EXPECTED_QUOTE_LINES = [1, 2];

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

test("the 5 diagnostics land on lines 1, 2, 3, 4 and 5", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the negative fixture reports 0 diagnostics", () => {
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

// Measured on a webpack-era corpus, not assumed: `Etheremon/cubego.io` writes
// its inline requests with single quotes and the double-quote-only constraint
// reported none of them. The predicate is one `or` of two constraints, never an
// alternation, which reports line 0 in this dialect.
test("single-quoted specifiers report too, and a single-quoted ordinary string does not", () => {
  const { status, diagnostics } = lintFixture(SLUG, "quotes.js");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_QUOTE_LINES);
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});
