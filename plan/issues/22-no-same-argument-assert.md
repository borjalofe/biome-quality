---
key: no-same-argument-assert
title: [UPDATE] Add noSameArgumentAssert rule (parity: sonarjs/no-same-argument-assert)
labels: rule, parity
milestone: v1.1.0
---

# noSameArgumentAssert

## Context

`assert.strictEqual(actual, actual)` compares a value with itself. The comparison is true for every value a value can
hold, and a deep comparison between one expression and the same expression is equally vacuous, so the assertion can
never fail and proves nothing about the code under test. It reads like a real check: the line has the shape of a test,
it passes, and the coverage report counts it. The defect is silent by construction. A test suite loses its guard over
exactly the behavior a reviewer believed was asserted, and the loss only surfaces when the bug it should have caught
reaches production. The same holds for the member and element paths, `assert.equal(record.id, record.id)` and
`assert.equal(list[index], list[index])`.

## Scope

Detects a call to a `node:assert` equality assertion whose first two arguments are the same expression, compared
textually:

- methods: `equal`, `strictEqual`, `deepEqual` and `strictDeepEqual`;
- operand shapes: an identifier, a member path, a computed element, or a literal;
- the message argument is irrelevant, so `assert.equal(value, value, "message")` is reported as well.

The diagnostic span is the whole call expression, so the reported line is the line that carries the assertion.

Not detected, by construction: distinct expressions, `assert.strictEqual(actual, expected)`; the same object with two
different members, `assert.equal(record.id, record.value)`; a single-operand assertion such as `assert.ok(isReady)`;
and a repeated argument inside a callback passed to the assertion, `assert.throws(() => run(seed, seed))`, which is a
call rather than an assertion comparison. Matcher-based assertion libraries are an explicit non-case: the rule matches
the `node:assert` forms only, so `expect(...)` chains are not reported (see the third negative case below).

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `warn`, with the correctness argument: the assertion can never fail, so a test that reads as a guard is not
one. Under `plan/00-discovery.md` the severity matrix is `info` exits 0 with and without `--error-on-warnings`, `warn`
exits 0 alone and 1 with the flag, `error` exits 1 alone. `warn` therefore fails only a project that opted into
`--error-on-warnings` in its own CI, which is the dev/prod cut S3 describes.

## Cases

Fixture files live at `test/fixtures/no-same-argument-assert/positive.js` and
`test/fixtures/no-same-argument-assert/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `assert.strictEqual(actual, actual);` | reports line 3 | the same binding on both sides, so the comparison is always true |
| positive, file line 8 | `assert.equal(record.id, record.id);` | reports line 8 | a member path compared with itself |
| positive, file line 13 | `assert.deepEqual(payload, payload);` | reports line 13 | structural equality against the same object |
| positive, file line 18 | `assert.strictDeepEqual(config, config);` | reports line 18 | the strict deep form of the same defect |
| positive, file line 23 | `assert.equal(value, value, "the same value twice");` | reports line 23 | a message argument does not make the comparison meaningful |
| negative, file line 3 | `assert.strictEqual(actual, expected);` | no diagnostic | two distinct bindings, a real assertion |
| negative, file line 8 | `assert.equal(record.id, record.value);` | no diagnostic | the same object, two different members |
| negative, file line 13 | `expect(total).toBe(total + 1);` | no diagnostic | an explicit non-case: the rule names the `node:assert` forms only |
| negative, file line 18 | `assert.ok(isReady);` | no diagnostic | a single operand has nothing to compare |
| negative, file line 23 | `assert.throws(() => run(seed, seed));` | no diagnostic | a repeated argument in a callback is not an assertion comparison |

`test/fixtures/no-same-argument-assert/positive.js` (24 lines, diagnostics on lines 3, 8, 13, 18, 23):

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

`test/fixtures/no-same-argument-assert/negative.js` (24 lines, zero diagnostics):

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

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/no-same-argument-assert\t' plan/parity-table.tsv`:

```text
sonarjs/no-same-argument-assert	Assertions should not be given twice the same argument	gap	none		problem
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id was found for this concept and no
migration row contradicts that.

No rule among the 882 rule ids in the Biome 2.6.10 configuration schema covers this form: the inventory is counted in
`plan/00-discovery.md` and the row above is the concept match against it. The measurement the implementation records in
`evidence/no-same-argument-assert/probe.md`: `npx biome lint test/fixtures/no-same-argument-assert/positive.js` with a
fixture-local `biome.json` that has `linter.rules.preset: "none"` and no plugin entry reports nothing on the case files,
and the same command after adding the plugin entry reports exactly the five diagnostics on lines 3, 8, 13, 18 and 23.
`biome lint --profile-rules` over the same file confirms the plugin rule is the only rule executing there.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect noSameArgumentAssert diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/no-same-argument-assert/biome.json`, `test/rules/no-same-argument-assert.test.js` with 4 assertions
   (diagnostic count on the positive fixture, exact reported lines 3, 8, 13, 18 and 23, zero diagnostics on the
   negative fixture, `severity` `warn` on every diagnostic), and the manifest entry
   `{"noSameArgumentAssert": "./rules/no-same-argument-assert.grit"}`. RED:
   `node --test test/rules/no-same-argument-assert.test.js` exits 1 with 0 passing, and `node --test
   test/manifest.test.js` fails on the missing rule file. Risk line, medium: the manifest entry lands before its file,
   so intermediate commits inside the pull request are red by design.
2. `feat(rules): noSameArgumentAssert`. `rules/no-same-argument-assert.grit`: one alternation per method, each binding
   the two operand positions through the same metavariable so the pattern only matches identical source text, plus the
   three-argument form for the message, with `register_diagnostic(span = $call, message = ..., severity = "warn")`.
   GREEN: the focused file 4 of 4 passing, the full suite green, and the exit-code pair from the acceptance list.
3. `docs: document noSameArgumentAssert`. README row, `docs/rules/no-same-argument-assert.md`, and
   `evidence/no-same-argument-assert/probe.md`.
4. `test: record the false-positive budget for noSameArgumentAssert`.
   `evidence/no-same-argument-assert/fp-corpus.md` with the corpus numbers and the ten classified hits. If the budget
   is exceeded the shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on this
   issue, never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 94` with `# fail 0` (6 manifest tests plus 4 tests for each of the 22 rules that
  exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/no-same-argument-assert.test.js` exits 0 with `# pass 4`. The four tests are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 3, 8, 13, 18 and 23; the negative fixture reports 0;
  every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-same-argument-assert/positive.js` exits 1 and reports exactly 5
  diagnostics, on lines 3, 8, 13, 18 and 23.
- `npx biome lint test/fixtures/no-same-argument-assert/positive.js` exits 0 and reports the same 5 diagnostics, the
  measured `warn` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-same-argument-assert/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 6`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 22 and contains the line
  `noSameArgumentAssert (listed directly)`.
- The GitHub Actions run on the pull request head is green on Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source once it has tests.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded the shipped severity drops to `info` (S7), or the
rule is excluded, and the decision with the measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-same-argument-assert/fp-corpus.md`.

Known false positives, named concretely:

- `assert.equal(state.next, state.next)` where `next` is a getter or a proxy trap that advances on each read. The two
  reads can return different values, so the comparison is real, and the pattern cannot see it.
- `assert.equal(counter, counter)` after a deliberate reset whose purpose is to document that the value stays equal
  across two reads. Debatable rather than false, but it is the shape a reviewer will argue about.
- The same expression written with different spacing or with a parenthesized copy, which the metavariable match treats
  as identical. That direction is a false negative by construction, not a false positive, and the evidence file records
  it as such.

Expected classification classes: a test author who pasted the same operand into both positions (true positive), a
getter read twice on purpose (false positive), and a shadowed local that makes the two texts refer to different
bindings (debatable).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noSameArgumentAssert"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

- `test/fixtures/no-same-argument-assert/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/noSameArgumentAssert` and nothing else.
- `test/rules/no-same-argument-assert.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-same-argument-assert/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output;
  positive and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  `biome lint --profile-rules` output; the exact config and manifest entries used.
- `evidence/no-same-argument-assert/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the keep, drop-to-`info` or exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noSameArgumentAssert` | `sonarjs/no-same-argument-assert` | `warn` | A `node:assert` equality assertion given the same expression twice, which can never fail. |

`docs/rules/no-same-argument-assert.md`, sections in this order: what it reports; why it matters (an assertion that
cannot fail proves nothing); examples (the positive and negative fixture shapes); severity `warn` and the exit-code
matrix that the dev/prod cut relies on; known false negatives and bypasses (the `Out of scope` list below); how to
enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint
ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- The negated forms, `assert.notEqual(value, value)` and `assert.notStrictEqual(value, value)`. They are the inverse
  defect, an assertion that can never pass, and they are a separate issue because the message and the fix differ.
- Assertion libraries other than `node:assert`, including the matcher style, which is the explicit non-case in the
  negative fixture. The matcher names that one module so a consumer's assertion style is never reported by accident.
- `assert.equal` called through a different receiver, `strict.equal(a, a)` from `node:assert/strict`, and any
  destructured form such as `const { equal } = assert`.
- Assertions where the two operands are semantically equal but textually different, `assert.equal(state.count,
  state.size)`. Text identity is the whole test the pattern can perform.
- Same-operand comparisons on other arities, `assert.equal(a, a, b)`, and same-operand comparisons inside a helper that
  wraps an assertion.
- Shadowing: a local `assert` binding, a re-exported assertion helper, and a test framework's global with the same
  name. The pattern matches by name and does no binding resolution.
- Type-aware questions: the pattern receives no type checker, so it cannot tell a getter read from a field read.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-same-argument-assert"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-same-argument-assert`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
