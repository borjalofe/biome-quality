# noUselessIncrement: no rule ships, the dialect cannot compare two subtrees

Issue [#22](https://github.com/borjalofe/biome-quality/issues/22) planned the rule `noUselessIncrement` (parity
`sonarjs/no-useless-increment`) to report `index = index++` and `cursor = cursor--`: the assignment stores the value
the postfix expression returned, which is the value before the update, so the target never moves.

Three work units were run before the rule file was written. The first two (fixtures, RED test) were completed and then
reverted, because the third one, the shape probe, showed the rule cannot be expressed at all: the pattern needs the two
sides to be the same text, and Biome 2.6.10's GritQL has no primitive for that. The corpus census that follows shows
the shape has zero real occurrences either, so nothing is lost by not shipping it.

## RED, observed and reverted

`test/fixtures/no-useless-increment/{positive.js,negative.js}` were written byte-exact from the issue (34 and 29 lines,
hits on lines 3, 9, 16, 24, 32) and `test/rules/no-useless-increment.test.js` carried the four assertions the issue
specifies. Observed before any rule existed:

```
$ node --test test/rules/no-useless-increment.test.js
# tests 4
# pass 0
# fail 4
$ echo $?
1
```

Both files were removed with the rule decision; the suite baseline is unchanged at 90 tests.

## The dialect sweep

Each row is a complete one-line rule, run on a 10-statement probe file with a config that loads the plugin and sets
`preset: none`. "Compile error" is `Failed to compile the Grit plugin`; "0 matches" is a rule that loads and reports
nothing; a row that reports is named as such.

| Pattern | Outcome |
| --- | --- |
| `` `$t = $t++` `` | compile error |
| `` `$t = $u++` `` | compile error |
| `` `$t = $t--` `` | compile error |
| `` `$t = $t ++` `` (space before the operator) | compile error |
| `` `$t = 1;` `` (assignment statement with a metavariable target) | compile error |
| `` `$t = $u` `` | 0 matches |
| `` `$t = $t` `` | 0 matches |
| `` `let $t = 0` `` | 0 matches |
| `` `($t = $t++)` `` | 0 matches |
| `` `{ $t = $t++; }` `` | 0 matches |
| `` `function $n($p) { $t = $t++; }` `` | 0 matches |
| `` `for ($a; $b; $t = $t++) { $body }` `` | 0 matches |
| `` `$t++` `` | 0 matches |
| `` `$t--` `` | 0 matches |
| `` `index = index++` `` (target spelled out) | matches the assigned node |

Two conclusions follow. First, an assignment snippet is inert in this dialect unless every position is spelled out:
the whole-rule form that carries the target as a metavariable matches nothing, whatever container it is placed in.
Second, the postfix update expression is not matchable by a snippet at all: `` `$t++` `` loads and reports nothing.

Node patterns are not an alternative either. Every `js_`-prefixed name tried (`js_assignment_expression`,
`js_postfix_expression`, `js_update_expression`, `js_binary_expression`) fails the plugin load; the unprefixed
spellings (`assignment_expression()`, `expression_statement()`, `update_expression()` is a compile error as well)
either fail or load as an opaque pattern that matches nothing. So a rule cannot reach the assignment node, its target
field or the update node's operand.

That leaves a full-match regex over the statement's own text, which is the shape `noUndefinedAssignment` and
`noNonExistentOperator` already use. A regex can describe `target = target++` only if it can repeat the first capture,
and it cannot:

| Constraint | Outcome |
| --- | --- |
| `r"^(x)\1$"` | plugin error: `regex parse error ... error: backreferences are not supported` |
| any capturing group in a constraint | plugin error: `regex pattern matched 1 variables, but expected 0` |
| `r"^[ \t]*[A-Za-z_$][A-Za-z0-9_$]*[ \t]*=[ \t]*[A-Za-z_$][A-Za-z0-9_$]*[ \t]*\+\+[ \t]*;[ \t]*$"` | reports `index = index++;` and `index = other++;` alike |

The regex engine is the Rust `regex` crate, which refuses backreferences by design, and a capturing group is itself a
plugin error in this port. The last row is the honest floor: a text regex can require "an identifier on both sides"
but not "the same identifier on both sides", so it also reports the deliberate `index = other++`, which the issue puts
out of scope and which real code uses (see the census below).

The planning assumption behind the issue was that a repeated metavariable unifies the two positions, as
`$operand || $operand` does in `noDuplicateLogicalOperands` (issue #15). That is true for snippets that match node
kinds this dialect exposes (a binary expression); it does not hold for the assignment and postfix forms above, which
are exactly the two this rule needs.

## Built-in coverage, re-checked

The re-check every rule issue runs was performed on copies of the two fixtures in a scratch directory with a
`root: true` config and `preset: none`:

```
$ node node_modules/@biomejs/biome/bin/biome lint --reporter=summary files
Checked 2 files in 9ms. No fixes applied.
$ echo $?
0
```

Biome 2.6.10 reports nothing on either fixture, so the `gap` verdict is right and this is not a case like issue #9,
where a built-in covered the concept. The candidate names the parity table names as neighbours
(`noMisrefactoredShorthandAssign`, `useShorthandAssign`, `noIncrementDecrement`, `noAssignInExpressions`) were run
individually with `--only` and reported nothing on the positive fixture; `suspicious/noSelfAssign` and
`correctness/noUselessAssignment` do not exist in 2.6.10 (`The rule, group or domain doesn't exist`), even though the
packaged `configuration_schema.json` lists a `noSelfAssign` entry.

## Corpus census

The census is a text scan over the same twenty clones used by every budget measurement in this package, all `.js` files
outside `node_modules`: 1,992 files and 419,815 lines. It is a text census, not a plugin run, because the question here
is whether the shape exists, not how a rule behaves on it.

**Same target on both sides: 0 occurrences.**

A Python regex with a backreference sees the shape where the GritQL dialect cannot, and that pass returns three
matches, all of them substrings of a differing-target statement rather than statements of the form:

| File | Line | Text | What the backreference matched |
| --- | --- | --- | --- |
| `cannon.js/libs/scenejs.js` | 7472 | `data._stateId = stateId--;` | `stateId = stateId--` inside the longer target |
| `ractive/src/global/TransitionManager.js` | 20 | `this.id = id++;` | `id = id++` inside `this.id` |
| `taskjs/spec/client/.index.bundle.js` | 14434 | `var $index = index++;` | `$index = index++` inside the longer target |

So the corpus contains no instance of the defect at all, in first-party source or in a vendored bundle.

**Differing target, the shape a text-only rule would also report: 18 occurrences, 0.043 per 1,000 lines, max 6 in one
file (`cannon.js/build/cannon.js`).** All eighteen are deliberate:

| File | Line | Text |
| --- | --- | --- |
| `cannon.js/build/cannon.js` | 2497 | `this.id = Constraint.idCounter++;` |
| `cannon.js/build/cannon.js` | 3148 | `this.id = Equation.id++;` |
| `cannon.js/build/cannon.js` | 3640 | `this.id = ContactMaterial.idCounter++;` |
| `cannon.js/build/cannon.js` | 3721 | `this.id = Material.idCounter++;` |
| `cannon.js/build/cannon.js` | 5211 | `this.id = Body.idCounter++;` |
| `cannon.js/build/cannon.js` | 9444 | `this.id = Shape.idCounter++;` |
| `cannon.js/src/constraints/Constraint.js` | 42 | `this.id = Constraint.idCounter++;` |
| `cannon.js/src/equations/Equation.js` | 17 | `this.id = Equation.id++;` |
| `cannon.js/src/material/ContactMaterial.js` | 33 | `this.id = ContactMaterial.idCounter++;` |
| `cannon.js/src/material/Material.js` | 33 | `this.id = Material.idCounter++;` |
| `cannon.js/src/objects/Body.js` | 49 | `this.id = Body.idCounter++;` |
| `cannon.js/src/shapes/Shape.js` | 26 | `this.id = Shape.idCounter++;` |
| `cannon.js/libs/scenejs.js` | 7472 | `data._stateId = stateId--;` |
| `jail/lib/jquery.js` | 2174 | `doneName = done++;` |
| `jail/lib/jquery.js` | 4936 | `handler.guid = jQuery.guid++;` |
| `ractive/src/global/TransitionManager.js` | 20 | `this.id = id++;` |
| `ractive/tests/browser/use.js` | 75 | `instance.foo = count++;` |
| `transparency/spec/lib/benchmark.js` | 611 | `start = index--;` |

Thirteen are a per-instance id taken from a class counter, two are jQuery's own guid idiom, one is a member that
records a stack position, and the two remaining ones store the previous value of a counter inside a test and a
benchmark. Report those and the rule's entire corpus output is a false positive.

## Decision

The rule does not ship. The shape needs a two-sided text comparison that this dialect cannot express, and the corpus
offers no instance of the shape to justify the widening that a text-only rule would need (18 false positives, 0 true
positives).

- `plan/parity-table.tsv` now carries the verdict `not-expressible` for `sonarjs/no-useless-increment`, with this file
  as its evidence.
- The entry leaves `plan/gap-inventory.md` and `plan/gap-inventory.tsv`.
- [`docs/adr/0003-a-rule-that-compares-two-subtrees-does-not-ship.md`](../../docs/adr/0003-a-rule-that-compares-two-subtrees-does-not-ship.md)
  records the boundary so the next planning pass can screen a candidate before an issue exists.
- No rule file, manifest entry, docs page, README row, fixture or test is added.

## Reproducing

The scratch harness lives outside the repository and is not committed:

- `/tmp/b22/probe/q.js`, the 10-statement probe file: the five fixture shapes plus a differing target, `+=`, a prefix
  update, an `arr[0]` target, a nested postfix and a bare `return index++`.
- `/tmp/b22/probe/c.json`, the probe config: `root: true`, `plugins: [".../q.grit"]`, `preset: none`.
- `/tmp/b22/builtin/biome.json` plus `files/`, the copies used for the built-in coverage check.
- `/tmp/b12/fp/corpus`, the twenty clones, and the two censuses above, both re-runnable from Python without a build.
