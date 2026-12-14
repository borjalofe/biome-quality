---
key: epic-v1-1-0
title: [EPIC] v1.1.0 second wave: fifteen literal-shape defects
labels: epic, parity
milestone: v1.1.0
---

# v1.1.0 second wave

## Context

The 293 measured gaps split by the upstream rule type: 78 are `problem` rules (a defect) and 215 are `suggestion`
(taste). Filtering the 78 by two conditions leaves fifteen whose detected form is a literal shape with no plausible
legitimate use, which is the same admission argument that carried v1.0.0. They need no corpus measurement before an
issue exists: the issue carries the false-positive budget as a work unit, and a rule that exceeds it is excluded or
held at `info`.

## Admission argument, stated exactly

Each rule below matches a fixed syntactic form where the author's intent cannot survive detection: a typo operator,
a dead branch, a literal in call position, a shared mutable default, an assertion against itself. The argument is
limited to those forms; anything needing member-name knowledge, call arity semantics or judgment stayed out.

## Severity

Eleven ship at `warn` with a correctness argument: the detected code changes behavior or silently does nothing.
Four stay at `info`: `preferThenCatch`, `noUrlInSearchParams`, `validParams`, `requireChildProcessTimeout`.

## Children

- [ ] T13 `noDuplicateLogicalOperands` (unicorn/no-duplicate-logical-operands) - warn
- [ ] T14 `noImpossibleLengthComparison` (unicorn/no-impossible-length-comparison) - warn
- [ ] T15 `noObjectAsDefaultParameter` (unicorn/no-object-as-default-parameter) - warn
- [ ] T16 `preferThenCatch` (unicorn/prefer-then-catch) - info
- [ ] T17 `noArrayFillWithReferenceType` (unicorn/no-array-fill-with-reference-type) - warn
- [ ] T18 `noUrlInSearchParams` (unicorn/no-url-in-search-params) - info
- [ ] T19 `noNonExistentOperator` (sonarjs/non-existent-operator) - warn
- [ ] T20 `noUselessIncrement` (sonarjs/no-useless-increment) - not shipped, see the correction below
- [ ] T21 `noLiteralCall` (sonarjs/no-literal-call) - warn
- [ ] T22 `noSameArgumentAssert` (sonarjs/no-same-argument-assert) - warn
- [ ] T23 `noCommaOrLogicalOrCase` (sonarjs/comma-or-logical-or-case) - not shipped, see the second correction below
- [ ] T24 `noNewStatics` (promise/no-new-statics) - info (declared `warn`, dropped by the corpus)
- [ ] T25 `validParams` (promise/valid-params) - info
- [ ] T26 `noNonNullAssertedNullishCoalescing` (@typescript-eslint/no-non-null-asserted-nullish-coalescing) - warn
- [ ] T27 `requireChildProcessTimeout` (n/require-child-process-timeout) - info

## Correction, issue #22

T20 `noUselessIncrement` ships no rule. The detection needs the assigned target and the postfix operand to be the same
text, and Biome 2.6.10's GritQL has no primitive for that (no backreferences, no capturing groups, assignment and
postfix snippets match nothing). The body keeps the original specification; the issue carries the probe and the
closing measurement, and the concept is `not-expressible` in `plan/parity-table.tsv` under ADR 0003.

## Correction, issue #25

T23 `noCommaOrLogicalOrCase` ships no rule. The label of a `case` clause is decidable from the file, but the dialect
cannot name that position: a switch pattern matches only when every clause and every consequent is spelled out, `$$$`
has no meaning in a clause list or a case body, and `switch_case()`, `case_clause()` and `js_case_clause()` fail the
plugin load (ADR 0004). The body keeps the original specification; the concept is `not-expressible` in
`plan/parity-table.tsv`.

T24 `noNewStatics` ships at `info`. The form is expressible and the rule works, but the corpus reports 71 of its 78 hits
on a receiver bound to another promise library, tripping both declared limits, so the severity dropped from the declared
`warn` by the S7 path of the issue. The wave ships thirteen rules: eight `warn` and five `info`.

## Candidates refused from this wave

`unicorn/no-incorrect-template-string-interpolation` and `unicorn/consistent-assert` were considered and dropped:
the first needs to model how an escaping mistake renders, the second needs a configurable convention, so neither is a
literal shape.

## Done when

Every child is merged with its test, its `docs/rules/<slug>.md` and its README row, `npm test` is green, and v1.1.0 is
published with provenance. This epic carries no pull request.
