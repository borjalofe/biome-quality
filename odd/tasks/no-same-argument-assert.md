# noSameArgumentAssert

Issue #24 of epic #14 (milestone v1.1.0). Parity row `sonarjs/no-same-argument-assert`, verdict `gap`.
Branch `issue/24-no-same-argument-assert`.

## Specs

S1. Positive fixture `test/fixtures/no-same-argument-assert/positive.js`, byte-exact from the issue body, 24 lines,
diagnostics on lines 3, 8, 13, 18 and 23:

```js
// Case 1: the same binding on both sides of a strict equality.
export function strict(actual) {
  assert.strictEqual(actual, actual);
}

// Case 2: the same member path on both sides of a loose equality.
export function member(record) {
  assert.equal(record.id, record.id);
}

// Case 3: a deep equality against the same object.
export function deep(payload) {
  assert.deepEqual(payload, payload);
}

// Case 4: a strict deep equality against the same object.
export function strictDeep(config) {
  assert.strictDeepEqual(config, config);
}

// Case 5: the same binding twice, with a message as the third argument.
export function explained(value) {
  assert.equal(value, value, "the same value twice");
}
```

S2. Negative fixture `test/fixtures/no-same-argument-assert/negative.js`, byte-exact from the issue body, 24 lines,
zero diagnostics:

```js
// Two distinct expressions compared.
export function distinct(actual, expected) {
  assert.strictEqual(actual, expected);
}

// The same object, two different members.
export function members(record) {
  assert.equal(record.id, record.value);
}

// A matcher assertion from another library: the rule names node:assert only.
export function matched(total) {
  expect(total).toBe(total + 1);
}

// A single-operand assertion has nothing to compare.
export function single(isReady) {
  assert.ok(isReady);
}

// A repeated argument inside a callback is not an assertion comparison.
export function thrown(seed) {
  assert.throws(() => run(seed, seed));
}
```

S3. Methods: `equal`, `strictEqual`, `deepEqual`, `strictDeepEqual`. An operand is an identifier, a member path, a
computed element or a literal. The message argument is irrelevant, so `assert.equal(value, value, "message")` is
reported as well.

S4. Severity `warn`: `biome lint` exits 0 alone and 1 under `--error-on-warnings`; `--error-on-warnings` on the
negative fixture exits 0.

S5. The diagnostic span is the whole call expression, so the reported line is the line that carries the assertion.

S6. Not detected, by construction: distinct expressions, `assert.strictEqual(actual, expected)`; the same object with
two different members, `assert.equal(record.id, record.value)`; a single-operand assertion, `assert.ok(isReady)`; a
repeated argument inside a callback, `assert.throws(() => run(seed, seed))`; matcher-based libraries, `expect(...)`;
the negated forms, `assert.notEqual` and `assert.notStrictEqual`; other receivers, `strict.equal(a, a)` and the
destructured form; textually different but semantically equal operands; other arities, `assert.equal(a, a, b)`;
shadowing; and any type-aware question.

S7. Four assertions in `test/rules/no-same-argument-assert.test.js`: 5 diagnostics on the positive fixture, exact
lines 3/8/13/18/23, 0 on the negative fixture, severity `warn` on every diagnostic.

S8. False-positive budget from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the
rule is excluded or kept at `info`; it never ships at `warn`. Ten hand-classified hits with `path:line`, the
classification and one line of reasoning.

S9. Documentation: README row `noSameArgumentAssert`, `docs/rules/no-same-argument-assert.md` with the sections the
issue lists, `evidence/no-same-argument-assert/probe.md` and `evidence/no-same-argument-assert/fp-corpus.md`.

S10. Four work units, Conventional Commits, the first observing RED: `test(rules): expect noSameArgumentAssert
diagnostics`, `feat(rules): noSameArgumentAssert`, `docs: document noSameArgumentAssert`, `test: record the
false-positive budget for noSameArgumentAssert`. Trace: branch `issue/24-no-same-argument-assert`, pull request body
carries `Closes #24`, base `main`.

## Tasks

| ID | Specs | Route | Commit |
| --- | --- | --- | --- |
| T1 | S1, S2, S7, S10 | inline | `test(rules): expect noSameArgumentAssert diagnostics` |
| T2 | S3, S4, S5, S6, S10 | inline | `feat(rules): noSameArgumentAssert` |
| T3 | S9, S10 | inline | `docs: document noSameArgumentAssert` |
| T4 | S8, S9, S10 | inline | `test: record the false-positive budget for noSameArgumentAssert` |

## Log

L1. `mergeada, continúa`. Working agreement: one issue of epic #14 per turn, the issue body is the specification.

L2. Shape probe in `/tmp/b24/probe`, seven rule revisions over a 20-line shape file: two top-level patterns in one
file fail the plugin load, so the two arities are two branches of one `or`. `assert.$m($a, $a)` binds the method name
and a full-match regex over it selects the family. A repeated metavariable unifies source text, so `(a), a` stays
silent and the multi-line spelling still reports.

L3. False positive found in probe q6 and fixed in q7: a bare metavariable in the message position binds any
expression, so `assert.equal(a, a, b)` matched even though S6 puts it out of scope. The message position is now
constrained to a string or template node. Verified: q7 reports lines 1-9 and 20 of the shape file and nothing else.

L4. Method family: the issue lists `strictDeepEqual`, which the fixture pins byte-exact, and Node's actual name is
`deepStrictEqual`. The rule accepts both spellings; the addition is recorded in the issue comment.

L5. Acceptance arithmetic: the issue predicts `# pass 94` and 22 plugin rules. Pre-issue the suite is 94 tests and the
plugin count is 18, so the 94 is the count the criterion was written against; after this issue the same criteria read
98 tests and 19 plugins, and those are the numbers checked.

L6. Slice boundary: 608 authored lines in three commits when the documentation landed, past the ~400-line review
slice. Delivery stays one pull request: a manifest entry, its rule, its page and its two evidence records are one
change about one rule, and splitting them would separate the manifest entry from its page.

L7. Corpus before release: the declared 21 repositories carry 1,822 files and 376,380 lines with 0 hits, so a
code-search supplement added four repositories from GitHub search on the reported text: 257 files, 35,752 lines, 4
hits, all true positives, no false positive. The three `kotoba.js` hits are `assert.deepEqual(data, data)` where the
block's expected value is `result`, which is the copy-paste defect the rule exists for. Totals: 26 repositories,
2,079 files, 412,132 lines, 4 hits, 0.0097 per 1,000, maximum 3 in one file. Severity stays `warn`.
