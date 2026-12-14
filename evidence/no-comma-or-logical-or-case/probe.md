# Probe: can GritQL report a comma or logical OR inside a case label?

Issue #25 asks for `noCommaOrLogicalOrCase`. The rule needs one specific syntactic position: the test expression of a
`case` clause, and only when that expression is itself a comma expression or a logical OR. This record measures whether
Biome 2.6.10's GritQL can name that position. It cannot, and the verdict is `not-expressible` (ADR 0004).

## Setup

- Biome `2.6.10`, binary `node_modules/@biomejs/biome/bin/biome`, run as
  `node node_modules/@biomejs/biome/bin/biome lint --config-path=c.json --reporter=json <files>`.
- Probe config: `root: true`, `plugins: ["./x.grit"]`, `linter.rules.preset: "none"`, `$schema` pointing at the
  installed `configuration_schema.json`.
- Input files, extracted verbatim from the issue body:
  - `p.js`, the 51-line positive fixture: `case alpha, beta:`, `case normalize("a"), normalize("b"):`,
    `case "red", "blue":`, `case first || second:`, and `case group || single:` inside a class method.
  - `n.js`, the 42-line negative fixture: fallthrough clauses, `case pick(source, alpha):`,
    `case (left || right) === kind:`, `first || second` outside a switch, `(mutate(first), second)` outside a switch.
  - `ex.js`, a scratch file with an `if` block and a single-clause `switch (x) { case 1: break; }`.
  - `sw.js`, a scratch file with `switch (x) { case 1: break; default: break; }`.
- Each probe is one plugin file with one top-level pattern. Two top-level patterns in one file fail the load, so the
  revision counter is one pattern per run.

## Revisions

| Rev | Pattern (abridged) | Files | Diagnostics |
| --- | --- | --- | --- |
| A | `` `case $label:` `` where `$label <: or { `$left, $right`, `$left \|\| $right` }` | p, n | 0 |
| B | `` `switch ($subject) { $$$cases }` `` | p, n | 0 |
| C | `` `$a, $b` `` | p, n | 0 |
| D | `` `$a \|\| $b` `` | p, n | 4: p:14, n:25, n:34, p:45 |
| E | `` `case $label: $body` `` | p, n | 0 |
| F | `` `switch ($subject) { $one }` `` | p, n | 0 |
| G | `` `switch ($subject) { $$$body }` `` | p, n | 0 |
| H | `` `switch ($subject) { default: $$$ }` `` | p, n | 0 |
| K | `` `if ($cond) { $$$ }` `` | p, n | 0 |
| M | `` `switch ($subject) { case $label: $$$ }` `` | p, n | 0 |
| N | `` `switch ($s) {}` `` | p, n | 0 |
| P | `` `default:` `` | p, n | 0 |
| Q | `switch_case()` | p, n | load error, exit 1 |
| R | `case_clause()` | p, n | load error, exit 1 |
| S | `js_case_clause()` | p, n | load error, exit 1 |
| T1 | `` `($a, $b)` `` | p, n | 5, including `pick(source, alpha)` at n:15 |
| T2 | `` `const $n = ($a, $b);` `` | p, n | 1: n:40 |
| T3 | `` `const $n = $e;` `` where `$e <: `$a \|\| $b`` | p, n | 1: n:34 |
| T4 | `` `case $label: $body` `` reporting `$label` | p, n | 0 |
| sw1 | `` `switch ($s) { $$$ }` `` | sw | 0 |
| sw2 | `` `case 1:` `` | sw | 0 |
| sw3 | `` `case $l: break;` `` | sw | 0 |
| sw4 | `` `break;` `` | sw | 0 |
| e1 | whole function, spelled out | ex | 1: ex:1 |
| e2 | `` `switch ($s) { case 1: break; }` `` | ex | 1: ex:5 |
| e3 | `` `if ($c) { return 1; }` `` | ex | 1: ex:2 |
| e4 | `` `switch ($s) { case $l: $body }` `` | ex | 0 |
| w1 | `` `switch ($s) { case 1: $$$ }` `` | ex | 0 |
| w2 | `` `switch ($s) { case $l: break; }` `` | ex | 1: ex:5 |
| w3 | `w2` reporting `$l` | ex | 1: ex:6, columns 10-11, the label `1` |
| z1 | `` `switch ($s) { case $l: $_ }` `` | ex, p, n | 0 |
| z2 | `` `switch ($s) { case $l: $_; }` `` | ex, p, n | 0 |
| z3 | `` `switch ($s) { case $l: $_; $_; }` `` | ex, p, n | 0 |
| z4 | `` `switch ($s) { case $l: return $r; }` `` | ex, p, n | 0 |
| y1 | `` `switch ($s) { case $l: $$$body }` `` | p | 0 |
| y2 | `` `switch ($s) { case $l: $$$; }` `` | p | 0 |
| y4 | `` `switch ($s) { case alpha, beta: return "either"; }` `` | p | 0 |
| y5 | `` `switch ($s) { case alpha, beta: $$$ }` `` | p | 0 |

## What the revisions establish

1. **A case snippet does not parse on its own.** Revisions A, E, P, T4 and sw2 spell `case`, `default` or a whole clause
   outside a switch. All load without error and match nothing. A pattern that cannot be parsed into a real node is
   carried as an inert pattern, so the load result says nothing about the concept.
2. **A switch is matchable only when every clause is spelled out, and every consequent is spelled out too.** e2, w2 and
   w3 match `switch (x) { case 1: break; }` exactly and bind the label; y4 is the same text against a source switch that
   also carries a `default` clause and matches nothing. The clause list has no wildcard: B, F, G, H, M, sw1 and
   y5 all match zero switches.
3. **The case body has no wildcard either.** w1 (`$$$`), z1 (`$_`), z2, z3, z4, y1 (`$$$body`), y2 and e4 (`$body`)
   all match nothing, so even a fully spelled-out subject and label cannot carry an arbitrary body.
4. **The comma half has no usable pattern at all.** C shows that `` `$a, $b` `` matches no comma expression in either
   fixture, and T1 shows that adding parentheses makes the pattern match argument lists: `pick(source, alpha)` is
   reported, which S6 forbids. T2 fixes the container as `const $n = (...)`, which is useless for a label.
5. **The OR half matches but cannot be restricted to a label.** D reports the two in-scope labels and the two
   out-of-scope lines, because `case (left || right) === kind:` and `const chosen = first || second` contain the same
   subexpression. T3 shows `where` narrowing on a bound expression works, but only once the container is already fixed,
   which is the same dead end as T2.
6. **The node kinds are closed.** Q, R and S each abort the load with `Error(s) during loading of plugins`. The
   unprefixed kinds match nothing, which is the dialect behavior already recorded for the assignment and postfix nodes in
   ADR 0003.
7. **Statement snippets are not uniformly usable.** sw4 shows `` `break;` `` alone matching nothing while e3 shows an
   `if` snippet with a literal block matching, so the dialect's coverage is per node kind rather than uniform, and no
   combination of the working shapes names a case label.

## Verdict

The concept is decidable from the file: the label expression is visible, and its shape is a comma expression or a
logical OR. What the dialect cannot do is state the position, "this expression is the test of a case clause", without
enumerating the whole switch and every consequent. That is a limit of the language, not of the rule's definition, so the
row moves from `gap` to `not-expressible` and the issue closes without a rule, the same path issue #22 took under
ADR 0003.

Consequences for the wave: v1.1.0 ships thirteen rules. Nothing in this probe depends on the chosen severity, so no
false-positive corpus is measured.
