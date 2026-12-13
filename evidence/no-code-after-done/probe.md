# noCodeAfterDone: the dialect probe

Issue #12 asks its first work unit to measure two forms separately before any rule file exists, because the Cases table
is only worth what the dialect can express: the adjacency form, which matches a statement that immediately follows the
`done()` call, and the sequence form, which would bind the statements before and after the call. This document holds the
matrix. Measurement done with Biome `2.6.10` on Node `v22.23.2`, scratch directory `/tmp/b12/probe`, outside the
repository.

The configuration in force for every run, at `/tmp/b12/probe/biome.json`, with the probe rule rewritten between runs at
`/tmp/b12/probe/probe.grit`:

```json
{
  "root": true,
  "plugins": ["./probe.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

The invocation, run from `/tmp/b12/probe`:

```console
$ node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint \
    --reporter=json p1.js p2.js p3.js p4.js
```

Counts below are `category: "plugin"` diagnostics only; every probe file was free of other diagnostics, so no result is
a parse error in disguise.

## The four probe files

`p1.js` is the issue's positive fixture, verbatim: the arrow callback with the assertion after `done();`, and the
function-expression callback whose nested loader callback calls `done()` and then asserts. `p2.js` isolates arity:
`done();`, `done(undefined);` and `done(null, "extra");`, each followed by a named statement. `p3.js` isolates the
callback form: an arrow with parentheses, a bare-parameter arrow, a function expression, a function declaration, a
method shorthand and an `async` arrow, each calling `done()` and then a named statement. `p4.js` isolates the five
negative rows of the issue's table: `done();` as the last statement of a callback, `if (!ready) { done(); }` followed by
`finish();`, a locally declared `const done = makeDone()` in a callback that takes no `done`, `subscribe(done);` as a
value reference, and the same local binding inside a plain function.

## Adjacency form

| Probe rule | Target | Result |
| --- | --- | --- |
| `` `$after` as $s where { $s <: after (`done();`), register_diagnostic(span = $s, ...) } `` | `p1.js` | 10 diagnostics: five on line 5 (columns 3-28, 3-21, 3-27, 3-9, 3-16) and five on line 12 (5-33, 5-34, 5-11, 5-17, 5-30) |
| the same with `` `done($arg);` `` as the anchor | `p1.js`, `p2.js` | 19: the same ten on `p1.js`, plus lines 4, 6 and 8 of `p2.js` with three each |
| the `done($arg);` anchor plus `$s <: r"[\s\S]*;\s*$"` | `p1.js`, `p2.js` | 5: `p1.js` 5 (columns 3-28) and 12 (5-34), `p2.js` 4, 6 and 8, one per statement |
| the same plus `not $s <: contains $call` | the same | 5, unchanged |

Three facts come out of the first two rows. A bare metavariable in argument position is a wildcard over the whole
argument list, so `` `done($arg);` `` matches `done()`, `done(undefined)` and `done(null, "extra")` alike, and a separate
`` `done();` `` branch would be dead weight. `after` matches every node that begins right after the anchor ends, not only
the statement, which is why the untailored rule reports five diagnostics on one line. A tail-semicolon regex collapses
those five to the statement and loses nothing the rule wants, and the `not contains $call` guard adds nothing on these
files, so the shipped rule does not carry it.

## Sequence form

| Probe rule | Target | Result |
| --- | --- | --- |
| `` `$program` as $p where { $p <: contains `done($arg);` as $call until `$after` as $node, register_diagnostic(span = $node, ...) } `` | `p1.js` | 0 diagnostics; `until` did not even compile into a match |
| `` `done($arg); $after` `` | `p1.js` | 0 diagnostics: a statement sequence written without its braces matches nothing |
| `` `{ done($arg); $after }` `` | `p1.js` | 0 diagnostics: the braces do not rescue the sequence |
| `` `$block` as $b where { $b <: r"^\{[\s\S]*\}$", $b <: contains `done($arg);` as $call, register_diagnostic(span = $b, ...) } `` | `p1.js` | 3 diagnostics, and all three span a whole body: 2-6 (column 34 to 2), 8-15 (44 to 2) and 9-14 (25 to 4) |

The sequence form does not exist in this dialect. What does match is the enclosing block, whose span is the callback
body, not the statement after the call: three reports where the issue wants two, and none of them actionable.

## Parameter binding

Each row is the adjacency rule above plus one `within` clause, over `p1.js`, `p3.js` and `p4.js`.

| `within` clause | Function forms matched | Result |
| --- | --- | --- |
| `` `function $name($params) { $body }` where { $params <: contains `done` } `` | declaration and expression | 3: `p1.js:12`, `p3.js:11` (function expression), `p3.js:15` (declaration) |
| `` `($params) => { $body }` where { $params <: contains `done` } `` | arrow with parentheses, `async` arrow | 3: `p1.js:5`, `p3.js:3`, `p3.js:25` |
| `` `$p => { $body }` where { $p <: contains `done` } `` | arrow with parentheses, bare-parameter arrow, `async` arrow | 4: `p1.js:5`, `p3.js:3`, `p3.js:7`, `p3.js:25` |
| `` `$name($params) { $body }` where { $params <: contains `done` } `` | none | 0 on `p3.js`; the same for the clause without `where`, and for `$m(...)` and `$params { ... }` spellings |

The third row subsumes the second, so two clauses cover the whole callback family and no branch is duplicated. The
method shorthand is the one form the dialect does not reach: `method(done) { done(); a5(); }` reports nothing under any
of the three method spellings tried.

## The combined rule

The two `within` clauses as separate `or` branches, over all four probe files: 10 diagnostics, one per following
statement, at `p1.js:5`, `p1.js:12`, `p2.js:4`, `p2.js:6`, `p2.js:8`, `p3.js:3`, `p3.js:7`, `p3.js:11`, `p3.js:15` and
`p3.js:25`. `p4.js` reports 0. Severity in that run was `warn`, and the JSON reporter printed `warning` for each.

## Rules derived

1. The anchor is `` `done($arg);` ``, one branch for every arity; a second `` `done();` `` branch would double-report.
2. The reported node needs the tail-semicolon regex, or one statement yields five diagnostics.
3. The callback boundary is two `within` clauses: a `function` form and an arrow form spelled with a bare-parameter
   metavariable, which also covers the parenthesised and `async` arrows.
4. The method shorthand is out of reach and is a documented false negative.
5. A following statement that does not end in a semicolon (an `if`, a loop, a block) is out of reach, because the
   semicolon is what separates the statement from its own sub-expressions.
6. The sequence form is neither expressible nor needed: every row of the issue's Cases table is satisfied by the
   adjacency form, which is what the next section checks row by row.

## The Cases table under the adjacency form

| Issue row | Measured |
| --- | --- |
| `done();` then the assertion, line 5 | reported at line 5, span 3-28 covering `expect(saved).toBe(true);` |
| `done();` inside the nested loader callback, then the assertion | reported at line 12, span 5-34, following the closure rather than the outer header |
| the call followed by two statements | one report, at the first of the two: `p1.js` lines 12 and 13 hold the assertion and `cleanup();`, and only line 12 is reported |
| `done();` as the last statement of the callback | no report: nothing follows, and `p4.js` line 18 confirms it |
| `if (!ready) { done(); }` then `finish();` | no report: `finish();` follows the `if` statement, not the call, so `p4.js` line 14 stays silent |
| `const done = makeDone(); done(); cleanup();` with no `done` parameter | no report: `p4.js` lines 1-5 |
| `subscribe(done);` | no report: not a call statement, `p4.js` lines 6-9 |

The issue expected the sequence form to be what makes the table valid, and the table is what makes it unnecessary: no
row asks for a statement that is not adjacent to the call, and the two rows that look non-adjacent (the guard and the
double tail) are exactly the cases where adjacency is the correct answer.
