---
key: no-non-existent-operator
title: [UPDATE] Add noNonExistentOperator rule (parity: sonarjs/non-existent-operator)
labels: rule, parity
milestone: v1.1.0
---

# noNonExistentOperator

## Context

`=+`, `=-` and `=!` are not operators. A parser reads them as an assignment followed by a unary operator, so
`total =+ 1` is `total = +1` and sets `total` to `1` instead of adding one: the accumulated value is discarded and the
next reader sees a total that resets on every pass. The same holds for `count =- y` against `count -= y` and for
`ready =! flag` against the comparison the author meant. Nothing throws, no type checker objects, and the value is
simply wrong. Biome 2.6.10 reports nothing on the form.

## Scope

Detects an assignment expression whose right side is a unary expression, so the reported forms are `=+`, `=-` and `=!`
written as one token run by their author:

- `total =+ 1`, an assignment of `+1` where an increment or a compound addition was meant;
- `count =- y`, an assignment of the negation where a subtraction was meant;
- `ready =! flag`, an assignment of the negation where a comparison was meant.

The target may be an identifier or a member expression (`this.size =+ 2`), and the unary operand may be a literal, an
identifier or a member expression (`offset =+ row.index`). The diagnostic span is the assignment expression, so the
reported line is the line the assignment starts on.

Because a syntax tree does not record whitespace, `total =+ 1` and `total = +1` are the same node, and the pattern
reports both. That is the declared false positive of this rule and it is the reason the false-positive budget below can
demote the severity. `total = +value` written on purpose is reported.

Not detected, by construction: compound assignments (`+=`, `-=`), increments and decrements (`++`, `--`), a plain
assignment of a binary or literal expression, and a unary operator that sits below the top of the right-hand side
(`acc = +value * 2`, where the top node is a multiplication).

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head, and the
grammar that accepts `x =+ 1` as valid syntax. The fixtures parse: `node --check` accepts each file when copied to
`.mjs` in a system temp directory, which is the evidence that the case file is not a syntax error.

Severity `warn`, with the correctness argument: the statement is a plain assignment of a unary expression, so the value
the author expected to accumulate is replaced. Under the measured matrix in `plan/00-discovery.md`, `info` exits 0 with
and without `--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, and `error` exits 1 alone. `warn`
therefore fails only a project that opted into `--error-on-warnings` in its own CI, which is the dev/prod cut S3
describes. The rule reports only; it carries no fixer.

## Cases

Fixture files live at `test/fixtures/no-non-existent-operator/positive.js` and
`test/fixtures/no-non-existent-operator/negative.js`, with the exact contents below. Every line number in this table was
read back from the written fixture with `nl -ba`, not counted by hand.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `total =+ 1;` | reports line 3 of the fixture | parses as `total = +1`, so the value is replaced |
| positive, file line 9 | `count =- y;` | reports file line 9 | parses as `count = -y`, not a subtraction |
| positive, file line 15 | `ready =! flag;` | reports file line 15 | parses as `ready = !flag`, not a comparison |
| positive, file line 22 | `this.size =+ 2;` | reports file line 22 | the target may be a member expression |
| positive, file line 29 | `offset =+ row.index;` | reports file line 29 | the unary operand may be a member expression |
| negative, file line 3 | `total += step;` | no diagnostic | a compound assignment is a different node |
| negative, file line 9 | `total = total + step;` | no diagnostic | a binary right-hand side is not a unary operand |
| negative, file line 15 | `total++;` | no diagnostic | an increment statement carries no assignment |
| negative, file line 21 | `const total = 0;` | no diagnostic | a declaration initialiser is not an assignment expression |
| negative, file line 27 | `total = 0;` | no diagnostic | a plain literal assignment has no unary operator |

`test/fixtures/no-non-existent-operator/positive.js` (31 lines, diagnostics on lines 3, 9, 15, 22, 29):

```js
// Case 1: a unit step written as a plain assignment of a unary plus.
export function bump(total) {
  total =+ 1;
  return total;
}

// Case 2: a decrement written as a plain assignment of a unary minus.
export function step(count, y) {
  count =- y;
  return count;
}

// Case 3: a negated flag written as a plain assignment of a unary bang.
export function toggle(ready, flag) {
  ready =! flag;
  return ready;
}

// Case 4: the same form against a member target.
export class Counter {
  add() {
    this.size =+ 2;
    return this.size;
  }
}

// Case 5: the unary operand is a member expression.
export function shift(offset, row) {
  offset =+ row.index;
  return offset;
}
```

`test/fixtures/no-non-existent-operator/negative.js` (29 lines, zero diagnostics):

```js
// A compound assignment is a different node from a plain assignment.
export function add(total, step) {
  total += step;
  return total;
}

// A binary expression on the right is not a unary operand.
export function next(total, step) {
  total = total + step;
  return total;
}

// An increment statement carries no assignment.
export function bump(total) {
  total++;
  return total;
}

// A declaration initialiser is not an assignment expression.
export function zero() {
  const total = 0;
  return total;
}

// A plain literal assignment has no unary operator.
export function reset(total) {
  total = 0;
  return total;
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/non-existent-operator\t' plan/parity-table.tsv`. Verdict column: `gap`. Evidence
column: `none` (empty). The row's other columns are not reproduced here.

Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The verdict comes from matching 1,231 ESLint rules by concept against the
2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist actions) and its own `biome migrate eslint`
mapping; `none` means no id in the 882-id Biome 2.6.10 schema covers this form and no migration row contradicts that.
The 13 assist actions listed in `plan/00-discovery.md` contain no rewrite of an assignment operator.

Re-check during implementation, to catch a renamed rule that a name search would miss: remove the plugin entry from the
fixture-local `biome.json`, keep `linter.rules.preset: "none"`, and run `npx biome lint` over both fixtures; the
expected result is exit 0 with 0 diagnostics on all 60 lines, which is the measurement that nothing built in covers the
form. Then restore the entry and run `npx biome lint --profile-rules` over
`test/fixtures/no-non-existent-operator/positive.js` and confirm the plugin rule is the only rule executing on lines 3,
9, 15, 22 and 29. The exact output of both runs goes to `evidence/no-non-existent-operator/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED. The harness, the CI workflow and the fixture gate exist
from `noEqualsInForTermination`; this issue adds one rule, its tests, its docs and its budget.

1. `test(rules): expect noNonExistentOperator diagnostics`. Files: both fixtures above, the fixture-local
   `test/fixtures/no-non-existent-operator/biome.json` (`plugins` with `biome-quality/noNonExistentOperator` plus
   `linter.rules.preset: "none"`), `test/rules/no-non-existent-operator.test.js` with the 4 assertions listed under
   Acceptance, and the manifest entry `{"noNonExistentOperator": "./rules/no-non-existent-operator.grit"}`. RED:
   `node --test test/rules/no-non-existent-operator.test.js` exits 1 with 0 passing, because the rule file does not
   exist, and `node --test test/manifest.test.js` fails on the manifest entry that names a missing file. Risk line,
   medium: the manifest entry lands before its rule file, so the intermediate commits inside the pull request are red by
   design.
2. `feat(rules): noNonExistentOperator`. `rules/no-non-existent-operator.grit`: a `language js;` head, one alternation
   per unary operator (`+`, `-`, `!`) over an assignment whose target and operand are metavariables, and
   `register_diagnostic(span = $assignment, message = ..., severity = "warn")`. The probe records the parsed shape of
   `total =+ 1`: if the parser folds the unary into the numeric literal, the rule adds a second alternative for that
   shape, and the reported line stays 3. GREEN: the focused file 4 of 4 passing, `npm run lint:fixture` exiting 0, and
   the exit-code pair from the acceptance list.
3. `docs: document noNonExistentOperator`. README row, `docs/rules/no-non-existent-operator.md`, and
   `evidence/no-non-existent-operator/probe.md` with both probe transcripts.
4. `test: record the false-positive budget for noNonExistentOperator`. `evidence/corpus.md` and
   `evidence/no-non-existent-operator/fp-corpus.md`, plus the recorded severity decision. If the budget is exceeded the
   shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on this issue, never as a
   rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 82` with `# fail 0`. The count is the 54-test base of a closed v1.0.0, plus 4
  tests for each of the seven v1.1.0 rules up to and including this one, which is 54 + 28. No subtests, so the pass
  count is exactly the `test()` block count.
- `node --test test/rules/no-non-existent-operator.test.js` exits 0 with `# pass 4`. The four tests are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 3, 9, 15, 22 and 29; the negative fixture reports 0;
  every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-non-existent-operator/positive.js` exits 1 and reports exactly 5
  diagnostics, on lines 3, 9, 15, 22 and 29.
- `npx biome lint test/fixtures/no-non-existent-operator/positive.js` exits 0 and reports the same 5 diagnostics, which
  is the measured `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/no-non-existent-operator/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. The gate lints a severity-promoted copy of the rule file from a system temp directory, so the
  shipped file keeps `warn` and the gate still proves the pair.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 19 (12 from v1.0.0 plus the seven v1.1.0 rules up
  to and including this one) and contains the line `noNonExistentOperator (listed directly)`.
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
`evidence/no-non-existent-operator/fp-corpus.md`.

Known false positives for this rule, named concretely: a deliberate assignment of a unary expression written with a
space, such as `sign = -value;`, `delta = -scale;`, `enabled = !flag;` or `total = +age;`. A syntax tree records no
whitespace, so the pattern cannot tell `=+` from `= +`, and every such line in the corpus is a hit. That single class is
the expected dominant hit and the reason the budget, not the author's intent, decides whether the rule keeps `warn`.

Expected classification classes: `=+`/`=-` where a compound assignment was meant (true positive), a deliberate
`binding = -value;` reading a parameter or member (false positive), and a deliberate `binding = +value;` coercion in
code that parses a numeric string (debatable, correct today and confusing to read).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noNonExistentOperator"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-non-existent-operator/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/noNonExistentOperator` and nothing else.
- `test/rules/no-non-existent-operator.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-non-existent-operator/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output;
  positive and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  plug-in-removed run that reports 0 diagnostics; the parsed shape of `total =+ 1` as the parser sees it;
  `biome lint --profile-rules` output; the exact config and manifest entries used.
- `evidence/corpus.md`: the five corpus repositories with pinned commit sha, kind and measured line counts.
- `evidence/no-non-existent-operator/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the final severity decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table `noEqualsInForTermination` creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noNonExistentOperator` | `sonarjs/non-existent-operator` | `warn` | An assignment whose right side is a unary expression, the shape a mistyped `=+`, `=-` or `=!` produces. |

`docs/rules/no-non-existent-operator.md`, sections in this order: what it reports; why it matters (the value the author
meant to accumulate is replaced, with no error and no type error); examples (the positive and negative fixture shapes,
plus the `+=`, `-=` and `!=` rewrites); severity `warn` and the exit-code matrix the dev/prod cut relies on; the
whitespace limitation stated plainly, with the budget consequence; known false negatives and bypasses (the `Out of
scope` list below); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note
(concept reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- The whitespace distinction. `total =+ 1` and `total = +1` are the same syntax tree, so the rule reports both and
  cannot be narrowed without reading raw source text, which a syntax pattern does not do.
- A unary operator below the top of the right-hand side, `acc = +value * 2` or `acc = value + -step`. The top node there
  is a multiplication or an addition, so nothing is reported, and that is a named false negative of the rule.
- Operators that do not exist in any form, such as `=*` or `=/`, which are syntax errors and therefore never reach a
  parser successfully.
- A comparison written as an assignment in other shapes, `if (ready = flag)`, which is the `no-cond-assign` concept and
  a different defect.
- Unary operators in their legal positions, `return -total;`, `!flag`, `+age`, and in `typeof`, `void` and `delete`.
- Type-aware questions of any kind: a GritQL plugin receives no type checker, so a conversion that the author intended
  at a typed boundary is reported like any other assignment of a unary expression.
- Rewrites and autofixes: this release ships diagnostics only, and a fixer would have to guess between `+= 1`, `++` and
  `= 1`, so a consumer applies the change by hand.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-non-existent-operator"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-non-existent-operator`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
