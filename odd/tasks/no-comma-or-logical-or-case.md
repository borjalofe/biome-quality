# noCommaOrLogicalOrCase (issue #25, epic v1.1.0 T23)

Concept: a `case` label that is a comma expression or a logical OR expression, so only one of the values can match.
Verdict: `not-expressible` in Biome 2.6.10's GritQL; no rule, fixture, test, manifest entry, docs page or README row
ships. Boundary recorded in `docs/adr/0004-a-rule-that-must-anchor-on-a-case-label-does-not-ship.md`, measurement in
`evidence/no-comma-or-logical-or-case/probe.md`.

## Specs

- S1. The rule reports a `case` label that is, as the whole expression, a comma expression: `case alpha, beta:`.
- S2. The rule reports the same shape when the operands are calls or literals: `case normalize("a"), normalize("b"):`
  and `case "red", "blue":`.
- S3. The rule reports a `case` label that is, as the whole expression, a logical OR: `case first || second:`.
- S4. The diagnostic span is the label expression, reported on the line that carries `case`.
- S5. Separate clauses that fall through are not reported: `case alpha:` followed by `case beta:` is legal style.
- S6. A multi-argument call in a label is not reported: `case pick(source, alpha):` is one value.
- S7. An OR nested in a larger label expression is not reported: `case (left || right) === kind:` compares one value.
- S8. A comma operator or a logical OR outside a switch label is out of scope for this rule.
- S9. Severity is `warn`: `warn` exits 0 alone and exits 1 under `--error-on-warnings`.
- S10. Consumer usage is `"plugins": ["biome-quality/noCommaOrLogicalOrCase"]` in `biome.json`.

## Tasks

- T1. Probe the GritQL shape against the pinned dialect before writing fixtures. Route: parent inline.
- T2. Fixtures and a failing rule test, positive file 51 lines, negative file 42 lines. Not reached.
- T3. Rule file plus manifest entry and docs page. Not reached.
- T4. False-positive corpus measurement and severity decision. Not reached.

## Log

- L1 (user, verbatim): "mergeada, continúa". Read as authorization to open the next tracked task of epic v1.1.0, which is
  T23 / issue #25.
- L2. Issue body read from `gh issue view 25 --json title,body`. Requirements as S1-S10: shape, span, four negative
  classes, JavaScript target, `warn`.
- L3. Config `root: true`, `plugins: ["./x.grit"]`, `linter.rules.preset: none`, schema from the installed package.
  Fixtures extracted from the issue body into `/tmp/b25/probe/p.js` (51 lines) and `/tmp/b25/probe/n.js` (42 lines).
- L4. Probe A, the natural shape, matches nothing: `` `case $label:` `` with `$label <: or { `$left, $right`,
  `$left || $right` }` produces no diagnostic. A `case` snippet outside a switch does not parse, so it loads as an
  inert pattern instead of failing the load.
- L5. The comma half has no pattern at all: `` `$a, $b` `` matches nothing anywhere, not even the comma expression in
  the negative fixture. `` `($a, $b)` `` matches, but it also matches argument lists, including `pick(source, alpha)`.
- L6. The OR half matches but cannot be anchored: `` `$a || $b` `` reports the two out-of-scope lines as well, because
  `case (left || right) === kind:` and `const chosen = first || second` contain the same subexpression.
- L7. A case label is reachable only through a switch pattern that enumerates its clauses: `` `switch ($s) { case $l:
  break; }` `` binds `$l`, while `$$$`, `$$$body`, `$body` and `$_` in the case body, and `$$$` or `$one` in the clause
  list, all match nothing. `` `switch ($s) { $$$cases }` `` matches no switch at all, and a switch pattern that spells
  out one clause fails on a source switch that also has a `default`.
- L8. Node kind predicates are closed: `switch_case()`, `case_clause()` and `js_case_clause()` each fail the plugin
  load with `Error(s) during loading of plugins`.
- L9. Decision: `not-expressible`. The concept is decidable from the file, the dialect cannot state "this expression is
  the label of a case clause". ADR 0004 records the boundary; the parity table moves the row, the gap inventory drops
  the entry, and the issue closes without a rule (same path as issue #22 under ADR 0003).
- L10. No fixture, test, rule file, manifest entry, docs page or README rule row is created, so the suite, the fixture
  gate and the rule count do not change. Verification is the probe record plus the plan reconciliation.
