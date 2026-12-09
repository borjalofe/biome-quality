---
key: no-comma-or-logical-or-case
title: [UPDATE] Add noCommaOrLogicalOrCase rule (parity: sonarjs/comma-or-logical-or-case)
labels: rule, parity
milestone: v1.1.0
---

# noCommaOrLogicalOrCase

## Context

A `switch` compares its subject with each `case` label using strict equality. `case alpha, beta:` evaluates the comma
operator, whose value is its last operand, so the clause matches `beta` and the author's intent that it match `alpha`
as well silently disappears. `case first || second:` behaves the same way for a different reason: the logical or yields
the first truthy operand, so the clause matches that operand's value and never the other one. In both forms the switch
still runs, the case still returns something plausible, and no test fails unless it happens to cover the operand that
was dropped. The read of the code and the behavior of the code differ by exactly one value, which is the kind of
defect that survives review and reaches production.

## Scope

Detects a `case` clause whose label expression is, as the whole expression:

- a comma expression, `case alpha, beta:`, including call and literal operands, `case normalize("a"), normalize("b"):`
  and `case "red", "blue":`;
- a logical or expression, `case first || second:`.

The diagnostic span is the label expression, so the reported line is the line that carries the `case` keyword and its
label.

Not detected, by construction: two separate clauses in fallthrough order, `case alpha:` followed by `case beta:`, which
is the correct form for matching either value; a `default` clause; a call with several arguments in a label,
`case pick(source, alpha):`, where the comma belongs to the argument list and the label is one value; a logical or
inside a larger label expression, `case (left || right) === kind:`, where the label is a comparison of one value; and
the comma operator or the logical or anywhere outside a `case` label.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `warn`, with the correctness argument: the intended match does not happen for every operand but the last, so
the branch that was written to run is the branch that does not run. Under `plan/00-discovery.md` the severity matrix is
`info` exits 0 with and without `--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, `error` exits 1 alone.
`warn` therefore fails only a project that opted into `--error-on-warnings` in its own CI, which is the dev/prod cut S3
describes.

## Cases

Fixture files live at `test/fixtures/no-comma-or-logical-or-case/positive.js` and
`test/fixtures/no-comma-or-logical-or-case/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 4 | `case alpha, beta:` | reports line 4 | the comma operator yields `beta`, so `alpha` never matches |
| positive, file line 14 | `case first || second:` | reports line 14 | the logical or yields the first truthy operand, so the other never matches |
| positive, file line 24 | `case normalize("a"), normalize("b"):` | reports line 24 | a comma between two call results drops the first call |
| positive, file line 34 | `case "red", "blue":` | reports line 34 | literal operands behave the same way |
| positive, file line 45 | `case group || single:` | reports line 45 | the shape is not limited to a top-level switch |
| negative, file line 4 | `case alpha:` followed by `case beta:` | no diagnostic | two clauses are the correct form for matching either value |
| negative, file line 15 | `case pick(source, alpha):` | no diagnostic | the comma belongs to the argument list, the label is one value |
| negative, file line 25 | `case (left || right) === kind:` | no diagnostic | the logical or is nested, so the label is a single comparison |
| negative, file line 34 | `const chosen = first || second;` | no diagnostic | a logical or outside a `case` label |
| negative, file line 40 | `const value = (mutate(first), second);` | no diagnostic | a comma operator outside a `case` label |

`test/fixtures/no-comma-or-logical-or-case/positive.js` (51 lines, diagnostics on lines 4, 14, 24, 34, 45):

```js
// Case 1: a comma in a case label.
export function pair(value) {
  switch (value) {
    case alpha, beta:
      return "either";
    default:
      return "none";
  }
}

// Case 2: a logical or in a case label.
export function either(value) {
  switch (value) {
    case first || second:
      return "either";
    default:
      return "none";
  }
}

// Case 3: two call results separated by a comma.
export function normalized(value) {
  switch (value) {
    case normalize("a"), normalize("b"):
      return "either";
    default:
      return "none";
  }
}

// Case 4: two string literals separated by a comma.
export function colour(value) {
  switch (value) {
    case "red", "blue":
      return "either";
    default:
      return "none";
  }
}

// Case 5: the same shape inside a method.
export class Router {
  route(kind) {
    switch (kind) {
      case group || single:
        return "either";
      default:
        return "none";
    }
  }
}
```

`test/fixtures/no-comma-or-logical-or-case/negative.js` (42 lines, zero diagnostics):

```js
// Two separate clauses are the correct fallthrough form.
export function fallthrough(kind) {
  switch (kind) {
    case alpha:
    case beta:
      return "either";
    default:
      return "none";
  }
}

// A call in a case label passes several arguments and matches one value.
export function picked(kind, source) {
  switch (kind) {
    case pick(source, alpha):
      return "picked";
    default:
      return "none";
  }
}

// A logical or inside a larger label expression is a single value.
export function compared(kind, left, right) {
  switch (kind) {
    case (left || right) === kind:
      return "matched";
    default:
      return "none";
  }
}

// A logical or outside a switch is an ordinary default value.
export function fallback(first, second) {
  const chosen = first || second;
  return chosen;
}

// A comma outside a switch is the comma operator in an expression.
export function sequence(first, second) {
  const value = (mutate(first), second);
  return value;
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/comma-or-logical-or-case\t' plan/parity-table.tsv`:

```text
sonarjs/comma-or-logical-or-case	Comma and logical OR operators should not be used in switch cases	gap	none (closest: noCommaOperator)		problem
```

Verdict column: `gap`. Evidence column: `none`, with a parenthetical naming the closest existing Biome rule,
`noCommaOperator`. That rule reports a comma operator expression wherever it appears and knows nothing about a `case`
label. It is not this concept: it fires on `(mutate(first), second)` in an expression statement, which the negative
fixture deliberately keeps clean, and it does not fire on `case first || second:` at all. Quoting the row verbatim keeps
the body auditable against the record; naming the close rule is not a coverage claim, and the verdict stays `gap`.
Per `plan/parity-summary.md`, `gap` means no Biome
2.6.10 lint rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict
comes from matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus
13 assist actions) and its own `biome migrate eslint` mapping.

No rule among the 882 rule ids in the Biome 2.6.10 configuration schema covers this form: the inventory is counted in
`plan/00-discovery.md` and the row above is the concept match against it. The measurement the implementation records in
`evidence/no-comma-or-logical-or-case/probe.md`: `npx biome lint
test/fixtures/no-comma-or-logical-or-case/positive.js` with a fixture-local `biome.json` that has
`linter.rules.preset: "none"` and no plugin entry reports nothing on the case files, and the same command after adding
the plugin entry reports exactly the five diagnostics on lines 4, 14, 24, 34 and 45. `biome lint --profile-rules` over
the same file confirms the plugin rule is the only rule executing there.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect noCommaOrLogicalOrCase diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/no-comma-or-logical-or-case/biome.json`, `test/rules/no-comma-or-logical-or-case.test.js` with 4
   assertions (diagnostic count on the positive fixture, exact reported lines 4, 14, 24, 34 and 45, zero diagnostics on
   the negative fixture, `severity` `warn` on every diagnostic), and the manifest entry
   `{"noCommaOrLogicalOrCase": "./rules/no-comma-or-logical-or-case.grit"}`. RED:
   `node --test test/rules/no-comma-or-logical-or-case.test.js` exits 1 with 0 passing, and `node --test
   test/manifest.test.js` fails on the missing rule file. Risk line, medium: the manifest entry lands before its file,
   so intermediate commits inside the pull request are red by design.
2. `feat(rules): noCommaOrLogicalOrCase`. `rules/no-comma-or-logical-or-case.grit`: two alternatives, one per label
   operator, each anchored on the whole label expression of a `case` clause and each with
   `register_diagnostic(span = $label, message = ..., severity = "warn")`. The anchoring is the work: a looser pattern
   reports the comma in an argument list and the logical or in a nested comparison, which the negative fixture forbids.
   GREEN: the focused file 4 of 4 passing, the full suite green, and the exit-code pair from the acceptance list.
3. `docs: document noCommaOrLogicalOrCase`. README row, `docs/rules/no-comma-or-logical-or-case.md`, and
   `evidence/no-comma-or-logical-or-case/probe.md`.
4. `test: record the false-positive budget for noCommaOrLogicalOrCase`.
   `evidence/no-comma-or-logical-or-case/fp-corpus.md` with the corpus numbers and the ten classified hits. If the
   budget is exceeded the shipped severity becomes `info` (S7), which is a requirement change and goes as a comment on
   this issue, never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 98` with `# fail 0` (6 manifest tests plus 4 tests for each of the 23 rules that
  exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/no-comma-or-logical-or-case.test.js` exits 0 with `# pass 4`. The four tests are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 4, 14, 24, 34 and 45; the negative fixture reports 0;
  every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-comma-or-logical-or-case/positive.js` exits 1 and reports exactly
  5 diagnostics, on lines 4, 14, 24, 34 and 45.
- `npx biome lint test/fixtures/no-comma-or-logical-or-case/positive.js` exits 0 and reports the same 5 diagnostics,
  the measured `warn` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-comma-or-logical-or-case/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 6`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 23 and contains the line
  `noCommaOrLogicalOrCase (listed directly)`.
- The GitHub Actions run on the pull request head is green on Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded the shipped severity drops to `info` (S7), or the
rule is excluded, and the decision with the measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-comma-or-logical-or-case/fp-corpus.md`.

Known false positives, named concretely, because the anchoring is the fragile part of the pattern:

- A call with several arguments in a label, `case pick(source, alpha):`. A pattern that matches any comma inside the
  label reports this, and the clause is correct as written. The second negative case pins it.
- A logical or nested in a larger label expression, `case (left || right) === kind:`. The label is a comparison of one
  boolean, and reporting the nested operand would be wrong. The third negative case pins it.
- A generated state machine with `case a, b:` written as a compact label by a code generator, where the generator
  relies on the last-operand semantics on purpose. Debatable, and the evidence file records the generator path if the
  corpus contains one.

Expected classification classes: a hand-written label meant to match either value (true positive), a nested logical or
in a comparison (false positive, guarded by the fixture), and a label kept for readability in a generated switch
(debatable).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noCommaOrLogicalOrCase"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

- `test/fixtures/no-comma-or-logical-or-case/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/noCommaOrLogicalOrCase` and nothing else.
- `test/rules/no-comma-or-logical-or-case.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-comma-or-logical-or-case/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins`
  output; positive and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  `biome lint --profile-rules` output, including the closest existing rule listed as not executing on the case lines;
  the exact config and manifest entries used.
- `evidence/no-comma-or-logical-or-case/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits
  with `path:line`, and the keep, drop-to-`info` or exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noCommaOrLogicalOrCase` | `sonarjs/comma-or-logical-or-case` | `warn` | A `case` label that is a comma or logical or expression, where only the last operand is matched. |

`docs/rules/no-comma-or-logical-or-case.md`, sections in this order: what it reports; why it matters (the intended
match silently does not happen); examples (the positive and negative fixture shapes); severity `warn` and the exit-code
matrix that the dev/prod cut relies on; known false negatives and bypasses (the `Out of scope` list below); how to
enable it; evidence links; related Biome rules (none covering a `case` label, parity row `gap`); licensing note (concept
reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A logical and in a label, `case flag && value:`, and a nullish or, `case a ?? b:`. They share the shape but not the
  operator, and each needs its own message to be understandable.
- A conditional in a label, `case (test ? a : b):`, which matches exactly one value by design.
- A label expression built through a helper that returns a comma or logical expression, since the label is then a call.
- `if` chains and `switch` subjects written as a comma or logical or expression, `switch (a, b)`. The rule is scoped to
  the label position.
- TypeScript `as` expressions and non-null assertions around a label operator, since the fixture set is JavaScript and
  the parser offers no such nodes.
- Binding and constant analysis: the pattern cannot report two clauses that already covered the same values, and it
  cannot tell a deliberate last-operand label from an accidental one.
- Autofixes: this release ships diagnostics only, so a consumer splits the clause by hand.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-comma-or-logical-or-case"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-comma-or-logical-or-case`, and the pull request body carries `Closes #<n>` with the default branch as
base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
