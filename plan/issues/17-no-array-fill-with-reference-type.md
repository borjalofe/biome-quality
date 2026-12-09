---
key: no-array-fill-with-reference-type
title: [UPDATE] Add noArrayFillWithReferenceType rule (parity: unicorn/no-array-fill-with-reference-type)
labels: rule, parity
milestone: v1.1.0
---

# noArrayFillWithReferenceType

## Context

`Array.prototype.fill` evaluates its argument once and writes that single value into every requested slot. With a
reference value the array therefore holds one object repeated: `new Array(3).fill([])` produces three slots that are the
same array, so `grid[0].push(1)` is visible as `grid[1][0]`, and a per-slot reset clears all three at once. The code
reads as "one fresh value per slot", which is why the aliasing survives review: the intended per-slot independence is
never stated and never checked. A consumer that reads each slot, mutates it and stores the result back gets the last
mutation in every slot. Biome 2.6.10 reports nothing on the form.

## Scope

Detects a call to `.fill(...)` whose first argument is a reference value written literally in the call:

- an array literal, `new Array(count).fill([])` or `row.fill([0, 0])`;
- an object literal, `cells.fill({})` or `buckets.fill({ size, hits: 0 })`;
- a `new` expression, `slots.fill(new Map())`.

The optional `start` and `end` arguments do not change the aliasing, so a call that passes them is detected on the same
shape. The diagnostic span is the `fill(...)` call expression, so the reported line is the line where the call starts.

Not detected, by construction: primitive arguments (`fill(0)`, `fill("pending")`), a bare `fill()` with no argument, a
call result (`fill(factory())`), and any value read from a parameter or a binding, because a syntax pattern cannot know
whether that value is fresh.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `warn`, with the correctness argument: every slot aliases one object, so a mutation through one slot changes
all of them and the array silently loses per-slot independence. Under the measured matrix in `plan/00-discovery.md`,
`info` exits 0 with and without `--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, and `error` exits 1
alone. `warn` therefore fails only a project that opted into `--error-on-warnings` in its own CI, which is the dev/prod
cut S3 describes. The rule reports only; it carries no fixer.

## Cases

Fixture files live at `test/fixtures/no-array-fill-with-reference-type/positive.js` and
`test/fixtures/no-array-fill-with-reference-type/negative.js`, with the exact contents below. Every line number in this
table was read back from the written fixture with `nl -ba`, not counted by hand.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `const rows = new Array(count).fill([]);` | reports line 3 of the fixture | one array instance is written into every slot |
| positive, file line 10 | `cells.fill({});` | reports file line 10 | one object literal, so a key set in one slot appears in all |
| positive, file line 16 | `slots.fill(new Map());` | reports file line 16 | the constructed instance is shared by every slot |
| positive, file line 23 | `row.fill([0, 0]);` | reports file line 23 | the shape is not limited to top-level functions |
| positive, file line 30 | `return buckets.fill({ size, hits: 0 }).slice(0, size);` | reports file line 30 | the call is reported where it starts, also in a chain |
| negative, file line 3 | `return new Array(size).fill(0);` | no diagnostic | a number is copied into every slot |
| negative, file line 8 | `return new Array(size).fill("pending");` | no diagnostic | a string is a primitive as well |
| negative, file line 13 | `return new Array(size).fill(factory());` | no diagnostic | a call result is not a reference literal this rule matches |
| negative, file line 18 | `values.fill();` | no diagnostic | a bare `fill` has no argument to alias |
| negative, file line 24 | `return new Array(size).fill(template);` | no diagnostic | a parameter is not a literal, so its freshness is unknown |

`test/fixtures/no-array-fill-with-reference-type/positive.js` (31 lines, diagnostics on lines 3, 10, 16, 23, 30):

```js
// Case 1: an array literal as a fill value leaves one array behind every slot.
export function emptyRows(count) {
  const rows = new Array(count).fill([]);
  rows[0].push("first");
  return rows;
}

// Case 2: an object literal is one object, so every slot sees the same keys.
export function resetCells(cells) {
  cells.fill({});
  return cells;
}

// Case 3: a constructed instance is shared by every slot.
export function blankIndex(slots) {
  slots.fill(new Map());
  return slots;
}

// Case 4: an array literal fill value inside a method body.
export class Grid {
  clear(row) {
    row.fill([0, 0]);
    return row;
  }
}

// Case 5: an object literal whose value comes from a parameter.
export function seeds(buckets, size) {
  return buckets.fill({ size, hits: 0 }).slice(0, size);
}
```

`test/fixtures/no-array-fill-with-reference-type/negative.js` (25 lines, zero diagnostics):

```js
// A primitive fill value is copied into every slot.
export function zeros(size) {
  return new Array(size).fill(0);
}

// A string is a primitive as well, so no slot shares state.
export function labels(size) {
  return new Array(size).fill("pending");
}

// A call result is evaluated once but is not a reference literal.
export function fromFactory(size, factory) {
  return new Array(size).fill(factory());
}

// A bare fill with no argument is a different shape.
export function clear(values) {
  values.fill();
  return values;
}

// A parameter is not a literal, so its freshness is unknown to a pattern.
export function shared(size, template) {
  return new Array(size).fill(template);
}
```

Both fixtures parse: `node --check` accepts each file when copied to `.mjs` in a system temp directory.

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^unicorn/no-array-fill-with-reference-type\t' plan/parity-table.tsv`. Verdict column: `gap`.
Evidence column: `none` (empty). The row's other columns are not reproduced here.

Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The verdict comes from matching 1,231 ESLint rules by concept against the
2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist actions) and its own `biome migrate eslint`
mapping; `none` means no id in the 882-id Biome 2.6.10 schema covers this form and no migration row contradicts that.
The 13 assist actions listed in `plan/00-discovery.md` contain no rewrite of a `fill` argument.

Re-check during implementation, to catch a renamed rule that a name search would miss: remove the plugin entry from the
fixture-local `biome.json`, keep `linter.rules.preset: "none"`, and run `npx biome lint` over both fixtures; the
expected result is exit 0 with 0 diagnostics on all 56 lines, which is the measurement that nothing built in covers the
form. Then restore the entry and run `npx biome lint --profile-rules` over
`test/fixtures/no-array-fill-with-reference-type/positive.js` and confirm the plugin rule is the only rule executing on
lines 3, 10, 16, 23 and 30. The exact output of both runs goes to `evidence/no-array-fill-with-reference-type/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED. The harness, the CI workflow and the fixture gate exist
from `noEqualsInForTermination`; this issue adds one rule, its tests, its docs and its budget.

1. `test(rules): expect noArrayFillWithReferenceType diagnostics`. Files: both fixtures above, the fixture-local
   `test/fixtures/no-array-fill-with-reference-type/biome.json` (`plugins` with `biome-quality/noArrayFillWithReferenceType`
   plus `linter.rules.preset: "none"`), `test/rules/no-array-fill-with-reference-type.test.js` with the 4 assertions
   listed under Acceptance, and the manifest entry `{"noArrayFillWithReferenceType":
   "./rules/no-array-fill-with-reference-type.grit"}`. RED: `node --test test/rules/no-array-fill-with-reference-type.test.js`
   exits 1 with 0 passing, because the rule file does not exist, and `node --test test/manifest.test.js` fails on the
   manifest entry that names a missing file. Risk line, medium: the manifest entry lands before its rule file, so the
   intermediate commits inside the pull request are red by design.
2. `feat(rules): noArrayFillWithReferenceType`. `rules/no-array-fill-with-reference-type.grit`: a `language js;` head,
   one alternation per reference value form (array literal, object literal, `new` expression), the receiver left free so
   a chained call and a member receiver both match, and `register_diagnostic(span = $call, message = ...,
   severity = "warn")` on the call expression. GREEN: the focused file 4 of 4 passing, `npm run lint:fixture` exiting 0,
   and the exit-code pair from the acceptance list.
3. `docs: document noArrayFillWithReferenceType`. README row, `docs/rules/no-array-fill-with-reference-type.md`, and
   `evidence/no-array-fill-with-reference-type/probe.md` with both probe transcripts.
4. `test: record the false-positive budget for noArrayFillWithReferenceType`. `evidence/corpus.md` and
   `evidence/no-array-fill-with-reference-type/fp-corpus.md`, plus the recorded severity decision. If the budget is
   exceeded the shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on this issue,
   never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 74` with `# fail 0`. The count is the 54-test base of a closed v1.0.0, plus 4
  tests for each of the four v1.1.0 rules ahead of this one in the milestone, plus this rule's 4. No subtests, so the
  pass count is exactly the `test()` block count.
- `node --test test/rules/no-array-fill-with-reference-type.test.js` exits 0 with `# pass 4`. The four tests are: the
  positive fixture reports exactly 5 diagnostics; those 5 land on lines 3, 10, 16, 23 and 30; the negative fixture
  reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-array-fill-with-reference-type/positive.js` exits 1 and reports
  exactly 5 diagnostics, on lines 3, 10, 16, 23 and 30.
- `npx biome lint test/fixtures/no-array-fill-with-reference-type/positive.js` exits 0 and reports the same 5
  diagnostics, which is the measured `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/no-array-fill-with-reference-type/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. The gate lints a severity-promoted copy of the rule file from a system temp directory, so the
  shipped file keeps `warn` and the gate still proves the pair.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 17 (12 from v1.0.0 plus the four v1.1.0 rules
  ahead of this one plus this rule) and contains the line `noArrayFillWithReferenceType (listed directly)`.
- The GitHub Actions run on the pull request head is green and runs `npm ci`, `npm test` and `npm run lint:fixture` on
  Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: the five small OSS repositories recorded with repository, commit sha and kind in `evidence/corpus.md` (a
TypeScript ESM library, a Node CLI, a browser utility, a test-heavy project and a CommonJS-era project), plus this
package's own source once work unit 3 has landed.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded, the shipped severity drops to `info` (S7) and the
decision, with the measured numbers, is posted as a comment on this issue and mirrored in
`evidence/no-array-fill-with-reference-type/fp-corpus.md`.

Known false positives for this rule, named concretely: a single-element array that is filled with a literal where no
aliasing is possible, a reference literal used on purpose as one shared immutable sentinel that the code never mutates,
and a fill whose slots are all overwritten before the array is read. Each is a true hit on the pattern and a harmless
program, so each counts against the budget.

Expected classification classes: a matrix or grid of mutable slots created through a reference literal (true positive,
the defect this rule exists for), a shared frozen config object as sentinel (debatable, the sharing looks deliberate),
and a fill whose result is immediately replaced per index (debatable, harmless today and fragile after an edit).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noArrayFillWithReferenceType"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-array-fill-with-reference-type/`: `positive.js`, `negative.js` and the fixture-local `biome.json`
  that enables `biome-quality/noArrayFillWithReferenceType` and nothing else.
- `test/rules/no-array-fill-with-reference-type.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-array-fill-with-reference-type/probe.md`: the RED run output of work unit 1; `npx biome inspect
  plugins` output; positive and negative `biome lint` output with spans; exit codes with and without
  `--error-on-warnings`; the plug-in-removed run that reports 0 diagnostics; `biome lint --profile-rules` output; the
  exact config and manifest entries used.
- `evidence/corpus.md`: the five corpus repositories with pinned commit sha, kind and measured line counts.
- `evidence/no-array-fill-with-reference-type/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified
  hits with `path:line`, and the final severity decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table `noEqualsInForTermination` creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noArrayFillWithReferenceType` | `unicorn/no-array-fill-with-reference-type` | `warn` | A `fill` call whose argument is a literal reference value, so every slot aliases one object. |

`docs/rules/no-array-fill-with-reference-type.md`, sections in this order: what it reports; why it matters (every slot
aliases one object, so a mutation through one slot changes all); examples (the positive and negative fixture shapes);
severity `warn` and the exit-code matrix the dev/prod cut relies on; known false negatives and bypasses (the `Out of
scope` list below); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note
(concept reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A reference value held in a binding or a parameter, `const blank = {}; arr.fill(blank);` or `fill(template)`. A
  syntax pattern does not know whether the value is fresh, so this is the main declared false negative.
- A call result, `fill(make())`. The pattern matches the literal shape only, and a call can return a primitive just as
  easily as a fresh object.
- The correct alternative, `Array.from({ length: size }, () => [])`, is not reported, and neither is any other
  per-slot factory form. A consumer rewriting the call by hand is out of this rule's scope.
- Aliasing through another call: `arr.fill(someArray.slice())` copies once and is safe, `arr.fill(someArray)` reads a
  binding and is not matched.
- Frozen or primitive-like reference values whose mutation throws or is discarded anyway: the rule has no type checker,
  so a `Object.freeze({})` sentinel is reported like any other object literal.
- Rewrites and autofixes: this release ships diagnostics only, so a consumer applies the change by hand.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-array-fill-with-reference-type"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-array-fill-with-reference-type`, and the pull request body carries `Closes #<n>` with the default branch
as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
