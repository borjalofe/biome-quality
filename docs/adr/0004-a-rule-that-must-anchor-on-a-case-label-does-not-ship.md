# ADR 0004: A rule that must anchor on a case label does not ship

Status: accepted
Date: 2026-12-14

## Context

Issue #25 (`noCommaOrLogicalOrCase`, parity `sonarjs/comma-or-logical-or-case`) is decidable from the file. The label of
a `case` clause is visible, and its shape is either a comma expression or a logical OR, so no semantic model and no
cross-file knowledge is needed. The parity table admitted it as `gap` on that basis, and the shape test that ADR 0003
installed was applied again before writing any fixture.

The pattern language cannot name the position. In Biome 2.6.10's GritQL:

- a `case` or `default` snippet that does not sit inside a switch does not parse, and an unparseable snippet is carried
  as an inert pattern instead of failing the load, so the natural pattern `` `case $label:` `` matches nothing and
  reports nothing;
- a switch can be matched only when every clause and every consequent is spelled out: `` `switch ($s) { case $l:
  break; }` `` binds `$l`, while the same pattern against a source switch that also has a `default` clause matches
  nothing;
- the clause list has no wildcard: `$$$`, `$$$cases` and `$one` in the clause position match zero switches;
- the case body has no wildcard either: `$$$`, `$$$body`, `$body` and `$_` in the consequent position match nothing, so
  even a fully spelled-out subject and label cannot carry an arbitrary body;
- the node kinds are closed: `switch_case()`, `case_clause()` and `js_case_clause()` abort the plugin load;
- the operand shape itself is only half available: `` `$a || $b` `` matches anywhere in the file, including inside
  `case (left || right) === kind:` and outside a switch, while `` `$a, $b` `` matches no comma expression at all and
  `` `($a, $b)` `` matches argument lists such as `pick(source, alpha)` as well.

The measurement is in [`evidence/no-comma-or-logical-or-case/probe.md`](../../evidence/no-comma-or-logical-or-case/probe.md),
one row per pattern, run against two fixture files and two scratch files.

## Decision

A concept whose detection requires a position the snippet language cannot name is not admitted, even when the concept
itself is purely syntactic:

- `plan/parity-table.tsv` gains the verdict `not-expressible` for it, with the probe as evidence. It is not
  `out-of-reach` (the plugin receives everything it needs to read the label) and it is not `excluded` (a policy call).
- The entry leaves `plan/gap-inventory.md` and `plan/gap-inventory.tsv` so a later wave cannot pick it up again.
- The issue closes without a rule file, manifest entry, docs page, README row, fixture or test. The issue body keeps the
  original specification; the comment on it carries the probe and the deviation.
- The screening test for the next planning pass gains a second question: not only "can the pattern state the test", but
  "can the pattern name the node the test applies to". `case` labels, and any position that only exists inside a
  construct whose children cannot be enumerated, fail that question.

## Consequences

- v1.1.0 ships thirteen rules instead of fourteen. The remaining children of the wave each start with the same probe
  and close the same way if the shape turns out to be inexpressible.
- The dialect limits now recorded are: no wildcard over a case body, no wildcard over a clause list, no case or switch
  node kind, inert unparseable snippets, and a comma pattern that only survives with parentheses that also swallow
  argument lists. They are cheaper to state once than to rediscover per issue.
- The tempting workaround is a file-text search for `case` followed by a comma, which cannot see the expression
  boundary, cannot exclude `case pick(source, alpha):`, and would report every string or comment containing `case`. It is
  refused on the same grounds as the text approximations in ADR 0003.
- The verdict weakens nothing for the rules that do ship: `noDuplicateLogicalOperands` and `noSameArgumentAssert` both
  anchor on a position the dialect exposes, and their repeated-metavariable unification is unaffected.
