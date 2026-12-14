import assert from "node:assert/strict";
import test from "node:test";

import { diagnosticLines, lintFixture } from "../helpers/lint.mjs";

const SLUG = "no-non-null-asserted-nullish-coalescing";

// The rule reports a TypeScript non-null assertion that is the left operand of
// a nullish coalescing expression. The two halves contradict each other: the
// assertion denies the nullish case that the operator exists to handle, so
// either the fallback is dead or the assertion is false. Severity is `warn`,
// because that contradiction holds in every hit.
const EXPECTED_LINES = [3, 7, 11, 15, 22];

test("the positive fixture reports exactly 5 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "positive.ts");

  assert.equal(
    diagnostics.length,
    5,
    `expected 5 diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  // A `warn` diagnostic exits 0 on its own and only fails the run under
  // `--error-on-warnings`, which is the dev/prod cut the issue asks for.
  assert.equal(status, 0, "biome lint must exit 0 on a warn diagnostic without the flag");
});

test("the 5 diagnostics land on lines 3, 7, 11, 15 and 22", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.ts");

  assert.deepEqual(diagnosticLines(diagnostics), EXPECTED_LINES);
});

test("the negative fixture reports 0 diagnostics", () => {
  const { status, diagnostics } = lintFixture(SLUG, "negative.ts");

  assert.deepEqual(
    diagnostics.map((diagnostic) => diagnostic.line),
    [],
    `expected no diagnostics, got:\n${JSON.stringify(diagnostics, null, 2)}`,
  );
  assert.equal(status, 0);
});

test("every reported diagnostic carries severity warn", () => {
  const { diagnostics } = lintFixture(SLUG, "positive.ts");

  assert.equal(diagnostics.length, 5, "the positive fixture must report 5 diagnostics");
  for (const diagnostic of diagnostics) {
    // The JSON reporter prints its severity enum, where a plugin `warn`
    // arrives as `warning` and a plugin `info` as `info`.
    assert.equal(diagnostic.severity, "warning", `line ${diagnostic.line}: ${diagnostic.category}`);
  }
});
