// The boundary suite: every behaviour the rule page documents that the
// byte-exact fixture pair cannot pin. The pair under `test/fixtures/` stays
// untouched, so these cases live here with their own configuration, and the
// suite runs under the same `node --test 'test/**/*.test.js'` script.

import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

import { repoRoot, runLint } from "../helpers/lint.mjs";

const DIRECTORY = path.join(
  repoRoot,
  "test",
  "boundaries",
  "no-useless-promise-resolve-reject",
);

// One lint run for the whole directory: Biome resolves the configuration that
// sits next to the fixtures and prints every diagnostic in a single document.
let cache = null;

function lintBoundaries() {
  if (cache === null) {
    cache = runLint({ files: [DIRECTORY] });
  }
  return cache;
}

function diagnosticsFor(file) {
  return lintBoundaries().diagnostics.filter(
    (diagnostic) => path.basename(diagnostic.file) === file,
  );
}

const CASES = [
  {
    file: "multi-param.js",
    expected: 1,
    why: "a concise async arrow with several parameters is reported",
  },
  {
    file: "destructured.js",
    expected: 1,
    why: "a concise async arrow with a destructured parameter is reported",
  },
  {
    file: "defaulted.js",
    expected: 1,
    why: "a concise async arrow with a default value is reported",
  },
  {
    file: "no-argument.js",
    expected: 1,
    why: "a wrapper with no argument is reported",
  },
  {
    file: "then-async.js",
    expected: 3,
    why: "an async callback handed to then, catch or finally is reported",
  },
  {
    file: "reject-try.js",
    expected: 1,
    why: "a rejected wrapper inside a try is reported and never rewritten",
  },
  {
    file: "nested-plain.js",
    expected: 1,
    why: "the documented false positive stays reported: a plain function nested in an async one",
  },
  {
    file: "block-arrow.js",
    expected: 0,
    why: "a block-bodied async arrow is the documented false negative",
  },
  {
    file: "yield.js",
    expected: 0,
    why: "a wrapper yielded from an async generator is the documented false negative",
  },
  {
    file: "then-nonasync.js",
    expected: 0,
    why: "a wrapper inside a non-async callback has no adopting function",
  },
  {
    file: "no-adopt.js",
    expected: 0,
    why: "a wrapper stored, awaited into a variable or passed as an argument is not reported",
  },
];

for (const { file, expected, why } of CASES) {
  test(`${file}: ${why}`, () => {
    const diagnostics = diagnosticsFor(file);

    assert.equal(
      diagnostics.length,
      expected,
      `expected ${expected} diagnostics, got ${diagnostics.length}:\n${JSON.stringify(diagnostics, null, 2)}`,
    );
  });
}

test("every boundary diagnostic carries severity info, so no fixture fails the build", () => {
  const { status, diagnostics } = lintBoundaries();

  assert.ok(diagnostics.length > 0, "the reported cases must produce diagnostics to assert on");
  for (const diagnostic of diagnostics) {
    assert.equal(
      diagnostic.severity,
      "info",
      `${path.basename(diagnostic.file)}:${diagnostic.line} carries ${diagnostic.severity}`,
    );
  }
  assert.equal(status, 0, "biome lint without --error-on-warnings must exit 0 on info");
});
