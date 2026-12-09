---
key: no-undefined-assignment
title: [UPDATE] Add noUndefinedAssignment rule (parity: sonarjs/no-undefined-assignment)
labels: rule, parity
milestone: v1.0.0
---

# noUndefinedAssignment

## Context

`let cache = undefined;` and `cache = undefined;` state the value a missing initializer already produces, so the code
carries a second, weaker way to say "empty" next to `null`, an absent property and a missing initializer. The cost is
paid twice: readers have to decide which emptiness convention a given variable follows, and the assignment hides the
fact that the variable was never given a value. In the common case the assignment is noise; in the uncommon case it
overwrites a value with an absence that no later branch distinguishes from "never set". Biome 2.6.10 reports nothing
at the assignment site.

## Scope

Detects a statement that assigns the identifier `undefined` to a binding:

- variable declarators with an `undefined` initializer: `let x = undefined;`, `var x = undefined;`,
  `const x = undefined;` and the second and later declarators of one statement, `const a = 1, b = undefined;`
- plain assignments to an existing binding: `x = undefined;`
- assignment operators with an operand sequence that reaches `undefined` through the logical forms
  (`x ||= undefined;`, `x &&= undefined;`, `x ??= undefined;`)

Not detected: a declarator with no initializer (`let x;`), `null`, `void 0`, comparison against `undefined`, `return
undefined`, an arrow body returning `undefined`, and a default parameter or destructuring default, all of which are
listed under `## Out of scope`.

Target languages: JavaScript and TypeScript.

Severity `info`. This is a consistency and readability defect, not a wrong value: the program behaves as the author
intended, and a project may deliberately reset a variable to `undefined` before a guard. There is no correctness
argument that survives review, so the rule cannot ship at `warn` (S3).

## Cases

The positive fixture is `test/fixtures/no-undefined-assignment/positive.js`:

```js
1  // test/fixtures/no-undefined-assignment/positive.js
2  let cache = undefined;
3  var timer = undefined;
4
5  function reset() {
6    cache = undefined;
7  }
8
9  const a = 1, b = undefined;
```

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `let cache = undefined;` | reports line 2, span covers the declarator | the initializer writes what `let cache;` already means |
| `var timer = undefined;` | reports line 3, span covers the declarator | same for `var`, and the redundant initializer suggests a reset that never happens |
| `cache = undefined;` inside `reset` | reports line 6, span covers the assignment | an explicit reset to the same absence the reader cannot distinguish from "never assigned" |
| `const a = 1, b = undefined;` | reports line 9, span covers the `b` declarator only | the second declarator is its own assignment and must be named on its own line |
| `let empty;` | no report | no initializer, nothing is assigned |
| `let value = null;` | no report | `null` is a stated value, a different convention |
| `let empty = void 0;` | no report | the `void 0` form is a deliberate idiom, declared out of scope |
| `if (cache === undefined) {}` | no report | a comparison, not an assignment |
| `function optional() { return undefined; }` | no report | a return, not an assignment |
| `function greet(name = undefined) {}` | no report | a default parameter, declared out of scope |

The negative fixture is `test/fixtures/no-undefined-assignment/negative.js` and holds the last six rows.

## Why Biome 2.6.10 does not cover it

`plan/parity-table.tsv` row `sonarjs/no-undefined-assignment` reads verdict `gap` and evidence
`none (closest: noUselessUndefinedInitialization)`. The measurement behind the row is the 2.6.10 inventory in
`plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the
docs, 13 assist `source` actions, and 228 recommended rules.

The evidence column names one closer rule, and the overlap has to be settled by measurement rather than by memory:
the first work unit runs `biome lint --profile-rules` over the positive fixture with the package `biome.json` reduced
to the library defaults, and records the executed rule ids plus every diagnostic line in
`evidence/no-undefined-assignment-profile.txt`. Any span the built-in preset already reports moves to
`## Out of scope` together with that output, and the move is posted as a comment on this issue; the spans the
measurement leaves uncovered stay in the fixture, so the rule never duplicates a built-in finding.

## Commit plan

1. `test(no-undefined-assignment): fixtures and failing rule test`. Adds `positive.js`, `negative.js`,
   `test/rules/no-undefined-assignment.test.js`, the probe pattern, and the profile measurement from the section
   above. Observed RED: the test asserts four diagnostics and the engine reports zero, because the rule file does not
   exist. The probe matrix, including the unbraced and single-declarator variants required by S4, is recorded in
   `evidence/no-undefined-assignment-probe.txt`.
2. `feat(rules): noUndefinedAssignment`. Adds `rules/no-undefined-assignment.grit` with
   `register_diagnostic(span = $assign, message = "...", severity = "info")` and the manifest entry
   `{"noUndefinedAssignment": "./rules/no-undefined-assignment.grit"}`. The test turns GREEN.
3. `docs(no-undefined-assignment): rule page, README row and false-positive budget`. Adds
   `docs/rules/no-undefined-assignment.md`, the README row and `evidence/no-undefined-assignment-fp.md`.

## Acceptance

Run from the package root with the package `biome.json` in effect (`"linter": {"rules": {"preset": "none"}}` plus
this plugin), so only this rule's diagnostics can appear.

- `node --test test/rules/no-undefined-assignment.test.js`: exit 0, prints `# pass 6` and `# fail 0`. The six subtests
  are: `positive.js` reports exactly 4 diagnostics; the four spans start at lines 2, 3, 6 and 9; `negative.js` reports
  0 diagnostics.
- `npx biome lint --reporter=json test/fixtures/no-undefined-assignment/positive.js`: exit 0, exactly 4 diagnostics,
  `location.span` lines 2, 3, 6 and 9, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-undefined-assignment/negative.js`: exit 0, exactly 0 diagnostics.
- `npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both cases. That
  is the measured `info` behaviour in the severity matrix of `plan/00-discovery.md`, not a tolerated gap.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. The gate lints a severity-promoted copy of the rule file built in a system temp
  directory, because the shipped rule registers `info` and `info` exits 0 with that flag; the shipped file keeps
  `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noUndefinedAssignment": "./rules/no-undefined-assignment.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noUndefinedAssignment` as "listed directly".
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 6, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.

## False-positive budget

Declared before implementation, per S7. Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this
package's own source. The Node CLI and the browser utility are the slots where explicit `undefined` initialization is
most likely, and both are mandatory here. Repositories and commit hashes are recorded in
`evidence/no-undefined-assignment-fp.md` at measurement time.

Thresholds: at most 3 hits per file and at most 5 hits per 1,000 lines. The file reports hits per file, hits per 1,000
lines, and ten hand-classified hits with file, line and classification.

Expected false-positive class: a deliberate reset of a variable to `undefined` in a state machine or a cache, where the
author wants the absence to be explicit and later guards to see it. That class is the reason the rule stays at `info`:
it flags a convention, not a fault. If the budget is exceeded the rule is excluded, since `info` is already the floor
and it cannot fall back to a lower severity.

## How to use

```json
{
  "plugins": ["biome-quality/noUndefinedAssignment"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

A project that already enforces an explicit-empty convention can add the entry without touching its severity, because
severity lives in the rule file (S3).

## Evidence

- `evidence/no-undefined-assignment-profile.txt`: the executed rule set and diagnostics over the positive fixture with
  library defaults enabled, which settles the overlap with the built-in rule the parity row names.
- `evidence/no-undefined-assignment-probe.txt`: the GritQL probe matrix per S4, including the multi-declarator form and
  the assignment form measured separately.
- `evidence/no-undefined-assignment-fp.md`: corpus table, thresholds, ten classified hits.
- The pull request body carries `Closes #<n>`, the RED capture, the GREEN capture and the false-positive summary.

## Documentation

README row:
`| noUndefinedAssignment | sonarjs/no-undefined-assignment | info | Assigning undefined states what a missing initializer already means |`.

`docs/rules/no-undefined-assignment.md` outline: what the rule detects; the two emptiness conventions and why mixing
them costs the reader; the four reported shapes; the forms it deliberately leaves alone (`let x;`, `null`, `void 0`,
returns, defaults); why it is `info` and needs no correctness justification; configuration, which is none; known false
positives; out of scope.

## Out of scope

- `let x;`, which assigns nothing.
- `null`, which is a different, stated convention.
- `void 0`, a deliberate legacy idiom whose rewrite is a style decision, not a defect.
- `return undefined;`, an arrow body returning `undefined`, and `yield undefined`.
- Default parameters and destructuring defaults (`function f(a = undefined)`, `const { a = undefined } = obj`).
- Assigning `undefined` to a property or an index (`obj.x = undefined`, `arr[0] = undefined`), a different statement
  family with its own false-positive surface (`delete` versus an explicit absent key).
- Comparisons, `typeof` checks and `in` tests.
- Shadowed meanings: an imported or local binding named `undefined`, which the pattern cannot distinguish from the
  global.

## Trace

Per S10:

```json
{
  "tracker": "issue",
  "issue": "<n>",
  "repository": "borjalofe/biome-quality",
  "branch": "issue/<n>-no-undefined-assignment"
}
```

`<n>` is `TBD at publication`, as is `<sha>` in `~/.gentle-shell/agent/trace/<sha>.json`, where `<sha>` is the head
commit of the branch when the record is written. Branch `issue/<n>-no-undefined-assignment`, pull request body with
`Closes #<n>`. The trace record is written through the publisher script; this document authorizes no tracker write.
