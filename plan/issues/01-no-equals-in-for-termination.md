---
key: no-equals-in-for-termination
title: [UPDATE] Add noEqualsInForTermination rule (parity: sonarjs/no-equals-in-for-termination)
labels: rule, parity
milestone: v1.0.0
---

# noEqualsInForTermination

## Context

`for (let index = 0; index != total; index += 2)` ends only when `index` is exactly equal to `total`. When the bound is
not a multiple of the step, `index` jumps past it and the loop never ends: the process hangs or the collected array
grows until the heap dies. A `==` or `===` termination fails the other way, silently: the test is false at the first
check, the body never runs and the caller receives an empty result instead of an error. Both defects are visible in
one header line, and Biome 2.6.10 reports neither.

## Scope

Detects a `for` statement whose termination condition is a binary equality against an identifier counter, when the
update expression changes that same counter:

- `!=` or `!==` with a step that is not a unit increment or decrement (`index += 2`, `cursor -= 3`);
- `==` or `===` with any increment or decrement update (`slot++`, `value -= 2`).

The diagnostic span is the termination condition, so the reported line is the `for` header line.

Not detected, by construction: relational operators (`<`, `<=`, `>`, `>=`), a unit step under `!=` (the classic
`for (let index = 0; index != total; index++)` form), member-expression counters, and every loop that is not a `for`
statement.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `warn`, with the correctness argument: the loop either never terminates or silently skips its body. Under
`plan/00-discovery.md` the severity matrix is `info` exits 0 with and without `--error-on-warnings`, `warn` exits 0
alone and 1 with the flag, `error` exits 1 alone. `warn` therefore fails only a project that opted into
`--error-on-warnings` in its own CI, which is the dev/prod cut S3 describes.

This issue also carries the package harness required by S8: repository scaffold, `npm test` runner, fixture pairs,
manifest schema validation, GitHub Actions CI in the first work unit, pre-commit hook, and
`docs/adr/0001-distribution.md`.

## Cases

Fixture files live at `test/fixtures/no-equals-in-for-termination/positive.js` and
`test/fixtures/no-equals-in-for-termination/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 4 | `for (let index = 0; index != limit; index += 2) {` | reports line 1 of this snippet (file line 4) | an odd `limit` is skipped, so the loop never ends |
| positive, file line 13 | `for (let cursor = start; cursor !== 0; cursor -= 3) {` | reports file line 13 | a start value that is not a multiple of 3 steps over 0 |
| positive, file line 22 | `for (let slot = 0; slot == 10; slot++) {` | reports file line 22 | the test is false on entry, the body never runs |
| positive, file line 31 | `for (let value = from; value === target; value -= 2) {` | reports file line 31 | strict equality with a decrementing counter, same dead-loop shape |
| positive, file line 40 | `for (let index = 0; index != this.size; index += 2) {` | reports file line 40 | the shape is not limited to top-level functions |
| negative, file line 4 | `for (let index = 0; index < limit; index += 2) {` | no diagnostic | a relational termination is the safe form |
| negative, file line 13 | `for (let index = 0; index != total; index++) {` | no diagnostic | unit step between visible integers, the classic exempt form |
| negative, file line 21 | `for (store.index = 0; store.index != 10; store.index += 2) {` | no diagnostic | a member counter is not an identifier, out of this shape |
| negative, file line 29 | `while (index != total) {` | no diagnostic | a `while` loop has no `for` header |
| negative, file line 37 | `for (let index = 0; index != counter.limit; index = next(index)) {` | no diagnostic | an update that is neither `++`, `--`, `+=` nor `-=` |

`test/fixtures/no-equals-in-for-termination/positive.js` (44 lines, diagnostics on lines 4, 13, 22, 31, 40):

```js
// Case 1: a two-step counter over an odd bound never equals the bound.
export function collectEven(limit) {
  const seen = [];
  for (let index = 0; index != limit; index += 2) {
    seen.push(index);
  }
  return seen;
}

// Case 2: a three-step countdown from a non-multiple start skips zero.
export function countdown(start) {
  const steps = [];
  for (let cursor = start; cursor !== 0; cursor -= 3) {
    steps.push(cursor);
  }
  return steps;
}

// Case 3: an equality termination is false at entry, so the body never runs.
export function neverRuns() {
  const out = [];
  for (let slot = 0; slot == 10; slot++) {
    out.push(slot);
  }
  return out;
}

// Case 4: a strict equality termination with a decrementing counter.
export function strictCountdown(from, target) {
  const seen = [];
  for (let value = from; value === target; value -= 2) {
    seen.push(value);
  }
  return seen;
}

// Case 5: the same shape inside a method body.
export class Queue {
  drain() {
    for (let index = 0; index != this.size; index += 2) {
      this.pop();
    }
  }
}
```

`test/fixtures/no-equals-in-for-termination/negative.js` (41 lines, zero diagnostics):

```js
// A relational termination is the safe form.
export function bounded(limit) {
  const seen = [];
  for (let index = 0; index < limit; index += 2) {
    seen.push(index);
  }
  return seen;
}

// A unit step between visible integers is the classic form and is exempt.
export function unitStep(total) {
  const seen = [];
  for (let index = 0; index != total; index++) {
    seen.push(index);
  }
  return seen;
}

// A member counter is not an identifier and is outside this rule's shape.
export function memberCounter(store) {
  for (store.index = 0; store.index != 10; store.index += 2) {
    store.tick();
  }
}

// A while loop has no for header and is outside this rule's shape.
export function drain(total) {
  let index = 0;
  while (index != total) {
    index += 2;
  }
  return index;
}

// An update that is neither an increment nor a decrement is not this shape.
export function stepped(counter) {
  for (let index = 0; index != counter.limit; index = next(index)) {
    counter.hit(index);
  }
  return counter;
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/no-equals-in-for-termination\t' plan/parity-table.tsv`:

```text
sonarjs/no-equals-in-for-termination	Equality operators should not be used in "for" loop termination conditions	gap	none		suggestion
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id was found for this concept and no
migration row contradicts that.

Re-check during implementation, to catch a renamed Biome rule that a name search would miss: run
`npx biome lint --profile-rules test/fixtures/no-equals-in-for-termination/positive.js` with the fixture-local
`biome.json` (plugin entry plus `linter.rules.preset: "none"`) and confirm that the only rule executing on those five
lines is the plugin rule. The exact output goes to `evidence/no-equals-in-for-termination/probe.md`.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED. Unit 1 carries the harness and CI (S8: CI is
introduced in the first work unit, never scheduled after it) and is the only unit whose risk line names a high-risk
item, so it ships alone. The branch head is green; the RED commit is expected to fail CI inside the pull request, and
that failure output is the RED evidence.

1. `ci: scaffold package, tests and fixture gate`. Files: `package.json` (name `biome-quality`, MIT, no build step,
   `"exports": {"biome": "./biome-manifest.json"}`, devDependencies pinned `@biomejs/biome` 2.6.10 and `ajv`, the
   scripts `test` and `lint:fixture`), `biome.json` for the package's own source, `biome-manifest.json` with the first
   entry `{"noEqualsInForTermination": "./rules/no-equals-in-for-termination.grit"}`, `LICENSE`, `.gitignore`,
   `.githooks/pre-commit` (`npm test` only, with `core.hooksPath` documented in the README),
   `.github/workflows/ci.yml` (Node 22: `npm ci`, `npm test`, `npm run lint:fixture`), `docs/adr/0001-distribution.md`,
   `test/manifest.test.js` (2 tests), `test/helpers/lint.mjs`, `test/fixture-gate.mjs`,
   `test/fixtures/no-equals-in-for-termination/biome.json` (the fixture-local config that enables only this plugin
   key), `test/rules/no-equals-in-for-termination.test.js` (4 tests), and both fixtures above. RED:
   `node --test test/rules/no-equals-in-for-termination.test.js` exits 1 with 0 passing, because
   `rules/no-equals-in-for-termination.grit` does not exist yet and the positive fixture yields 0 diagnostics where 5
   are expected. Risk line, high: first CI run on a public repository, the distribution decision in the ADR, and the
   ajv draft pinned against the schema file. Ships alone.
2. `feat: add first rule and package harness`. `rules/no-equals-in-for-termination.grit`: `language js;` head, one
   braced-block `for` pattern per equality operator family, the counter bound by repeated metavariable so the init, the
   condition and the update name the same binding, and `register_diagnostic(span = $condition, message = ...,
   severity = "warn")`. GREEN: the focused file 4 of 4 passing, `npm run lint:fixture` exiting 0, and the exit-code
   pair from the acceptance list.
3. `docs: document noEqualsInForTermination`. README row, `docs/rules/no-equals-in-for-termination.md`, and
   `evidence/no-equals-in-for-termination/probe.md` with the probe transcript.
4. `test: record the false-positive budget for noEqualsInForTermination`. `evidence/corpus.md` and
   `evidence/no-equals-in-for-termination/fp-corpus.md`, plus the recorded severity decision. If the budget is exceeded
   the shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on this issue, never
   as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 6` with `# fail 0` (2 manifest tests plus 4 rule tests; no subtests, so the
  pass count is exactly the `test()` block count).
- `node --test test/rules/no-equals-in-for-termination.test.js` exits 0 with `# pass 4`. The four tests are: the
  positive fixture reports exactly 5 diagnostics; those 5 land on lines 4, 13, 22, 31 and 40; the negative fixture
  reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/positive.js` exits 1 and reports
  exactly 5 diagnostics, on lines 4, 13, 22, 31 and 40. `warn` is the only shipped severity that fails this flag, so
  this exit code is the dev/prod cut rather than a default failure.
- `npx biome lint test/fixtures/no-equals-in-for-termination/positive.js` exits 0 and reports the same 5 diagnostics,
  which is the measured `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`; both tests load
  `node_modules/@biomejs/biome/manifest_schema.json` and validate `biome-manifest.json` with `ajv`, the first asserting
  schema validity and the second asserting that every manifest entry names an existing `rules/<slug>.grit` file and an
  existing `docs/rules/<slug>.md`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code. The gate
  iterates every directory under `test/fixtures/`, writes a severity-promoted copy of that rule file into a system
  temp directory so a later `info` rule can be gated without changing what ships, lints the positive fixture expecting
  exit 1 and the negative fixture expecting exit 0, and removes the temp directory when it ends.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 1 and contains the line
  `noEqualsInForTermination (listed directly)`, the output shape recorded in the probe of `plan/00-discovery.md`.
- The GitHub Actions run on the pull request head is green and runs `npm ci`, `npm test` and `npm run lint:fixture` on
  Node 22. The workflow file is part of work unit 1.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs, so the numbers are attributable to a fixed commit set: a TypeScript
ESM library, a Node CLI, a browser utility, a test-heavy project and a CommonJS-era project. Plus this package's own
source once work unit 3 has landed.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one
line of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded, the shipped severity drops to `info` (S7) and the
decision, with the measured numbers, is posted as a comment on this issue and mirrored in
`evidence/no-equals-in-for-termination/fp-corpus.md`.

Expected classification classes for this rule: a non-multiple step over a dynamic bound (true positive), an equality
test that is false at entry (true positive), and a step that divides its bound by construction
(`index != 12; index += 3`, debatable, correct today and fragile after an edit).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noEqualsInForTermination"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them;
a consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-equals-in-for-termination/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/noEqualsInForTermination` and nothing else.
- `test/rules/no-equals-in-for-termination.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-equals-in-for-termination/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins`
  output; positive and negative `biome lint` output with spans; exit codes for `biome lint`,
  `biome lint --error-on-warnings` and the negative fixture; `biome lint --profile-rules` output proving no built-in
  rule reports line 4; the exact config and manifest entries used.
- `evidence/corpus.md`: the five corpus repositories with pinned commit sha, kind and measured line counts.
- `evidence/no-equals-in-for-termination/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits
  with `path:line`, and the final severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

Work unit 1 creates the README rule table with this header, and every later rule issue appends one row:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noEqualsInForTermination` | `sonarjs/no-equals-in-for-termination` | `warn` | Equality in a `for` termination condition whose step can skip the bound, or which is false on entry. |

`docs/rules/no-equals-in-for-termination.md`, sections in this order: what it reports; why it matters (skipped bound,
entry-false test); examples (the positive and negative fixture shapes); severity `warn` and the exit-code matrix that
the dev/prod cut relies on; known false negatives and bypasses (the `Out of scope` list below); how to enable it;
evidence links; related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem
documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- An assignment in the termination condition, `for (; index = 5; )` or `for (; index += 1; )`. That is a different
  defect: a comparison written as an assignment, covered by the ESLint core concept `no-cond-assign`. This rule matches
  equality operators only.
- A unit step whose direction does not match the bound, `for (let index = 0; index != -10; index++)`. The loop runs
  forever and is not reported, because comparing the step direction with the bound values needs value analysis the
  pattern does not do.
- A counter reassigned inside the loop body, which can leave the termination value unreachable.
- Member-expression counters (`store.index`) and computed counters.
- `for` statements with no init or no update, sequence-expression updates (`index++, other--`), `for..in`, `for..of`,
  `while` and `do..while`.
- Non-integer bounds and fractional steps, where equality is unlikely at any step.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-equals-in-for-termination"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file
is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-equals-in-for-termination`, and the pull request body carries `Closes #<n>` with the default branch as
base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
