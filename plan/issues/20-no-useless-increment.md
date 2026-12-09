---
key: no-useless-increment
title: [UPDATE] Add noUselessIncrement rule (parity: sonarjs/no-useless-increment)
labels: rule, parity
milestone: v1.1.0
---

# noUselessIncrement

## Context

`index = index++` increments `index` and then stores the value the postfix expression returned, which is the value
before the increment. The assignment therefore restores the old value and the statement leaves `index` exactly where it
was. The same holds for `cursor = cursor--`. In a `for` update clause the loop makes no progress and runs until
something else breaks; in a plain statement the author's intent is invisible and a later editor assumes the counter
moves. Nothing throws and no test fails on the line itself. Biome 2.6.10 reports nothing on the form.

## Scope

Detects an assignment expression whose right side is a postfix update expression (`++` or `--`) on the same target as
the left side. The target may be an identifier or a member expression, so the covered forms are `index = index++`,
`cursor = cursor--` and `this.total = this.total++`.

The diagnostic span is the assignment expression, so the reported line is the line the assignment starts on; inside a
`for` header that is the header line.

Not detected, by construction: an increment with no assignment (`index++;`), an assignment whose two sides name
different targets (`index = other++;`), a compound assignment (`index += 1`), a plain sum (`index = index + 1`), and a
prefix update (`count = ++count`, listed under `Out of scope` with its reason).

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `warn`, with the correctness argument: the statement leaves the value unchanged in effect, so a counter, a
cursor or a loop bound never moves while the code reads as if it does. Under the measured matrix in
`plan/00-discovery.md`, `info` exits 0 with and without `--error-on-warnings`, `warn` exits 0 alone and 1 with the flag,
and `error` exits 1 alone. `warn` therefore fails only a project that opted into `--error-on-warnings` in its own CI,
which is the dev/prod cut S3 describes. The rule reports only: no fixer is in scope, because the repair depends on what
the author meant (drop the assignment, keep the update, or write the compound form) and a rewrite would guess.

## Cases

Fixture files live at `test/fixtures/no-useless-increment/positive.js` and
`test/fixtures/no-useless-increment/negative.js`, with the exact contents below. Every line number in this table was read
back from the written fixture with `nl -ba`, not counted by hand.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `index = index++;` | reports line 3 of the fixture | the assignment stores the pre-increment value, so `index` never moves |
| positive, file line 9 | `cursor = cursor--;` | reports file line 9 | the same dead store with a decrement |
| positive, file line 16 | `this.total = this.total++;` | reports file line 16 | the target may be a member expression |
| positive, file line 24 | `for (let index = 0; index < limit; index = index++) {` | reports file line 24, the `for` header | the loop can never make progress |
| positive, file line 32 | `count = count++;` | reports file line 32 | an arrow body is the same shape |
| negative, file line 3 | `index++;` | no diagnostic | an increment statement carries no assignment |
| negative, file line 9 | `index = other++;` | no diagnostic | the updated binding and the assigned one differ |
| negative, file line 15 | `index = index + 1;` | no diagnostic | this is the form the author meant |
| negative, file line 21 | `index += 1;` | no diagnostic | a compound assignment keeps the increment |
| negative, file line 27 | `target.size = source.size++;` | no diagnostic | the member targets differ |

`test/fixtures/no-useless-increment/positive.js` (34 lines, diagnostics on lines 3, 9, 16, 24, 32):

```js
// Case 1: the postfix increment is discarded, so index never moves.
export function advance(index) {
  index = index++;
  return index;
}

// Case 2: the same dead store with a decrement.
export function retreat(cursor) {
  cursor = cursor--;
  return cursor;
}

// Case 3: the target is a member of this, not a plain identifier.
export class Tally {
  bump() {
    this.total = this.total++;
    return this.total;
  }
}

// Case 4: in a for update the loop can never make progress.
export function walk(limit) {
  const seen = [];
  for (let index = 0; index < limit; index = index++) {
    seen.push(index);
  }
  return seen;
}

// Case 5: an arrow body, so the shape is not limited to declarations.
export const tick = (count) => {
  count = count++;
  return count;
};
```

`test/fixtures/no-useless-increment/negative.js` (29 lines, zero diagnostics):

```js
// An increment statement on its own is not an assignment.
export function advance(index) {
  index++;
  return index;
}

// The updated binding is not the assigned one, so the increment is kept.
export function copy(index, other) {
  index = other++;
  return index;
}

// This is the form the author meant.
export function step(index) {
  index = index + 1;
  return index;
}

// A compound assignment keeps the increment.
export function bump(index) {
  index += 1;
  return index;
}

// The member targets differ, so the assignment is meaningful.
export function transfer(target, source) {
  target.size = source.size++;
  return target;
}
```

Both fixtures parse: `node --check` accepts each file when copied to `.mjs` in a system temp directory.

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/no-useless-increment\t' plan/parity-table.tsv`. Verdict column: `gap`. Evidence
column: `none`, with the parenthetical nearest-neighbour note `closest: noMisrefactoredShorthandAssign`. That rule covers
a compound shorthand assignment whose two operands are the same expression (`total += total - step`), which is a
different node from a plain assignment whose right side is a postfix update on the same target. Naming it is not a
coverage claim: it does not cover the form in this issue, and the verdict stays `gap`.

Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The verdict comes from matching 1,231 ESLint rules by concept against the
2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist actions) and its own `biome migrate eslint`
mapping; `none` means no id in the 882-id Biome 2.6.10 schema covers this form and no migration row contradicts that.
The 13 assist actions listed in `plan/00-discovery.md` contain no rewrite of an assignment into an update.

Re-check during implementation, to catch a renamed rule that a name search would miss: remove the plugin entry from the
fixture-local `biome.json`, keep `linter.rules.preset: "none"`, and run `npx biome lint` over both fixtures; the
expected result is exit 0 with 0 diagnostics on all 63 lines, which is the measurement that nothing built in covers the
form. Then restore the entry and run `npx biome lint --profile-rules` over
`test/fixtures/no-useless-increment/positive.js` and confirm the plugin rule is the only rule executing on lines 3, 9,
16, 24 and 32. The exact output of both runs goes to `evidence/no-useless-increment/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED. The harness, the CI workflow and the fixture gate exist
from `noEqualsInForTermination`; this issue adds one rule, its tests, its docs and its budget.

1. `test(rules): expect noUselessIncrement diagnostics`. Files: both fixtures above, the fixture-local
   `test/fixtures/no-useless-increment/biome.json` (`plugins` with `biome-quality/noUselessIncrement` plus
   `linter.rules.preset: "none"`), `test/rules/no-useless-increment.test.js` with the 4 assertions listed under
   Acceptance, and the manifest entry `{"noUselessIncrement": "./rules/no-useless-increment.grit"}`. RED:
   `node --test test/rules/no-useless-increment.test.js` exits 1 with 0 passing, because the rule file does not exist,
   and `node --test test/manifest.test.js` fails on the manifest entry that names a missing file. Risk line, medium:
   the manifest entry lands before its rule file, so the intermediate commits inside the pull request are red by
   design.
2. `feat(rules): noUselessIncrement`. `rules/no-useless-increment.grit`: a `language js;` head, one alternation per
   update operator, the two sides bound to the same metavariable so `index = other++` cannot match, and
   `register_diagnostic(span = $assignment, message = ..., severity = "warn")`. The probe records that the repeated
   metavariable compares the member expression `this.total` by value, so case 3 reports line 16. GREEN: the focused
   file 4 of 4 passing, `npm run lint:fixture` exiting 0, and the exit-code pair from the acceptance list.
3. `docs: document noUselessIncrement`. README row, `docs/rules/no-useless-increment.md`, and
   `evidence/no-useless-increment/probe.md` with both probe transcripts.
4. `test: record the false-positive budget for noUselessIncrement`. `evidence/corpus.md` and
   `evidence/no-useless-increment/fp-corpus.md`, plus the recorded severity decision. If the budget is exceeded the
   shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on this issue, never as a
   rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 86` with `# fail 0`. The count is the 54-test base of a closed v1.0.0, plus 4
  tests for each of the eight v1.1.0 rules up to and including this one, which is 54 + 32. No subtests, so the pass
  count is exactly the `test()` block count.
- `node --test test/rules/no-useless-increment.test.js` exits 0 with `# pass 4`. The four tests are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 3, 9, 16, 24 and 32; the negative fixture reports 0;
  every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-useless-increment/positive.js` exits 1 and reports exactly 5
  diagnostics, on lines 3, 9, 16, 24 and 32.
- `npx biome lint test/fixtures/no-useless-increment/positive.js` exits 0 and reports the same 5 diagnostics, which is
  the measured `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/no-useless-increment/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. The gate lints a severity-promoted copy of the rule file from a system temp directory, so the
  shipped file keeps `warn` and the gate still proves the pair.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 20 (12 from v1.0.0 plus the eight v1.1.0 rules up
  to and including this one) and contains the line `noUselessIncrement (listed directly)`.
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
`evidence/no-useless-increment/fp-corpus.md`.

Known false positives for this rule, named concretely: a member target whose property is an accessor pair, where the
read in `obj.count = obj.count++` goes through a getter and the write through a setter, so the net effect is not a
no-op; and a member target on a `Proxy` or an instrumented object, whose read and write are observable separately. Both
are hits on the pattern and neither is the defect, so both count against the budget.

Expected classification classes: a counter or cursor that never moves because of the assignment (true positive), the
same shape in a `for` update clause (true positive, the loop defect), and a leftover `assignment = assignment++` on an
accessor-backed property (false positive).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noUselessIncrement"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-useless-increment/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that enables
  `biome-quality/noUselessIncrement` and nothing else.
- `test/rules/no-useless-increment.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-useless-increment/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output;
  positive and negative `biome lint` output with spans, including the `for` header span on line 24; exit codes with and
  without `--error-on-warnings`; the plug-in-removed run that reports 0 diagnostics; `biome lint --profile-rules`
  output; the exact config and manifest entries used.
- `evidence/corpus.md`: the five corpus repositories with pinned commit sha, kind and measured line counts.
- `evidence/no-useless-increment/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the final severity decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table `noEqualsInForTermination` creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noUselessIncrement` | `sonarjs/no-useless-increment` | `warn` | An assignment whose right side is a postfix update on the same target, so the update is discarded. |

`docs/rules/no-useless-increment.md`, sections in this order: what it reports; why it matters (the counter never moves
while the code reads as if it does); examples (the positive and negative fixture shapes, plus the `index++` and
`index += 1` rewrites, with a note that no fixer ships); severity `warn` and the exit-code matrix the dev/prod cut
relies on; known false negatives and bypasses (the `Out of scope` list below); how to enable it; evidence links;
related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem documentation,
no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A prefix update discarded by an assignment, `count = ++count`. The value does change there, because a prefix update
  returns the new value, so the statement is redundant rather than lossy and it is a different argument in the commit
  message to the author. This rule covers the postfix shapes only.
- An update discarded through a temporary, `const next = index++; index = next;`, which needs dataflow across two
  statements.
- A target whose two sides are written differently but denote the same property, `this.total = Tally.total++`, because
  the pattern compares the written form.
- A postfix update inside a larger expression, `index = index++ + 1` or `return index++`, where the top node of the
  right side is not the update.
- An increment inside a loop body that a later statement overwrites, and any other dead store that is not an
  assignment of an update to the same target.
- Type-aware questions of any kind: a GritQL plugin receives no type checker, so an accessor-backed property is
  indistinguishable from a plain one.
- Rewrites and autofixes: this release ships diagnostics only, and the repair is ambiguous (drop the assignment, keep
  the update, or write the compound form), so no fixer is in scope.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-useless-increment"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-useless-increment`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
