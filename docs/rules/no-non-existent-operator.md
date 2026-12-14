# noNonExistentOperator

Parity: `sonarjs/non-existent-operator`. Severity: `info`, demoted by its false-positive budget
(`evidence/no-non-existent-operator/fp-corpus.md`). No fixer.

## What it reports

An assignment whose right-hand side is a unary expression, which is the syntax tree `=+`, `=-` and `=!` produce. None of
those is an operator, so the parser reads an assignment of `+1`, `-y` or `!flag`: the value the author meant to
accumulate is replaced, the line never throws, and the next reader sees a total that resets on every pass.

The reported shapes:

- `total =+ 1`, an assignment of `+1` where an increment or a compound addition was meant.
- `count =- y`, an assignment of the negation where a subtraction was meant.
- `ready =! flag`, an assignment of the negation where a comparison was meant.

The target may be an identifier or a member expression, including `this.size`. The operand may be a number, a string, a
`true`, `false` or `null` keyword, or an identifier and member chain such as `row.index`. The reported span is the whole
statement.

## Why it matters

`total =+ 1` sets `total` to `1`, so an accumulator silently restarts on every pass and the value it held is gone. Nothing
throws, no type checker objects, and the statement looks like an addition at a glance. The same holds for `count =- y`
against `count -= y` and `ready =! flag` against the comparison the author meant. Biome 2.6.10 reports nothing on the
form: the parity row for `sonarjs/non-existent-operator` is `gap` in `plan/parity-table.tsv`, and the built-in probe in
`evidence/no-non-existent-operator/probe.md` confirms it over both fixtures with the preset disabled.

## Examples

Reported:

```js
export function bump(total) {
  total =+ 1;   // `total = +1`
  return total;
}

export function step(count, y) {
  count =- y;   // `count = -y`
  return count;
}

export function toggle(ready, flag) {
  ready =! flag;  // `ready = !flag`
  return ready;
}
```

The rewrites, by hand, because a fixer would have to guess which one was meant and this release ships diagnostics only:

```js
total += 1;      // or total++
count -= y;      // or count--, when the step is the unit
ready = !flag;   // when the assignment was intended
ready !== flag;  // when a comparison was intended
```

Silent, and staying silent:

```js
total += step;            // a compound assignment is a different node
total = total + step;     // a binary right side is not a unary operand
total++;                  // an increment statement carries no assignment
const total = 0;          // a declarator initialiser is not an assignment
total = 0;                // a plain literal assignment has no unary operator
sign = -value;            // deliberate, with a space between `=` and `-`
enabled = !flag;          // deliberate, with a space between `=` and `!`
enabled=!0;               // the minified `true`, left out on purpose
```

## Severity and exit codes

`info`, measured on the positive fixture:

| Invocation | Exit | Diagnostics |
| --- | --- | --- |
| `biome lint` | 0 | 5 infos |
| `biome lint --error-on-warnings` | 0 | the same 5 |

Neither run fails, which is what `info` is for: the report stays visible in the editor and in a lint report, and no
pipeline is broken by it. The fixture gate promotes the rule to `error` in a temporary copy, so the diagnostic is still
proven to be independent of the shipped level.

The severity started at `warn` in the issue and the budget demoted it, which is the requirement change S7 defines. Two
measured classes decided it: 18 hits in one vendored minified bundle (`this.x=-this.x;` repeated through
`libs/Three.js`, a form indistinguishable from the typo), and 5 more in other vendored minified files. The threshold is
above 3 hits per file or above 5 per 1,000 lines, and one file crosses it. The numbers and the classified hits are in
`evidence/no-non-existent-operator/fp-corpus.md`.

## The whitespace limit

A syntax tree records no whitespace, so `total =+ 1` and `total = +1` are the same node and a pattern that matches the
assignment node alone cannot tell them apart. That would make every deliberate `sign = -value;` and `enabled = !flag;`
in a codebase a hit.

This rule reads the statement text instead, the technique `no-undefined-assignment` uses for the shapes a snippet cannot
reach, and requires `=` and the unary operator to be adjacent. `total =+ 1` has no space between them; `sign = -value;`
has one; only the first is reported.

The same reading removes the second dominant class: `!0` is `true` and `!1` is `false` in every minifier's output, so
`enabled=!0` and `this.$=!1` are left out of the `!` alternative. Measured over the corpus, that one change took the
total from 231 hits to 30.

What the text cannot do is tell a hand-written negation from a minified one: `this.x=-this.x;` inside a vendored bundle
and `this.x =-this.x;` inside a typo are the same twelve characters once the space is gone. That residue is what the
budget measured, and why the severity is `info`.

## Known false negatives and bypasses

- An assignment written with a space between `=` and the operator, `total = +1`. Deliberate: a tree does not record the
  whitespace, and the text test cannot report both the typo and the deliberate unary assignment.
- A minified boolean constant, `enabled=!0` and `enabled=!1`, left out on purpose because every minifier writes `true`
  and `false` that way.
- A unary operator below the top of the right-hand side, `acc = +value * 2` or `acc = value + -step`. The top node is a
  multiplication or an addition, and the statement text does not end at the unary.
- An assignment nested in a declarator, a `return` or another expression, `const z = x =- y;`, because the statement text
  starts with a keyword.
- A computed target, `arr[0] =+ 1;`, and a call operand, `x =- foo();`. Neither is in the shapes the rule claims.
- A statement broken across lines, because the pattern stays inside one line.
- Operators that never exist in any form, `=*` and `=/`, which are syntax errors and never reach a parser.
- A comparison written as an assignment, `if (ready = flag)`, which is the `no-cond-assign` concept and a different
  defect.
- Unary operators in their legal positions: `return -total;`, `!flag`, `+age`, and inside `typeof`, `void` and `delete`.
- Type-aware questions of any kind. A GritQL plugin receives no type checker, so a conversion the author intended at a
  typed boundary is reported like any other assignment of a unary expression.

## How to enable it

```json
{
  "plugins": ["biome-quality/noNonExistentOperator"]
}
```

The `plugins` entry is the manifest key after the package name. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

- `evidence/no-non-existent-operator/probe.md`: the RED run, the built-in coverage probe over both fixtures with the
  preset disabled, the parsed shape the whitespace test rests on, the GREEN transcripts, the five spans, the
  `--profile-rules` row and the config and manifest entries.
- `evidence/no-non-existent-operator/fp-corpus.md`: hits per file, hits per 1,000 lines, the classified hits and the
  severity decision.
- `test/fixtures/no-non-existent-operator/`: the five reported shapes and the five silent ones.
- `test/rules/no-non-existent-operator.test.js`: count, lines, negative output and severity.

## Related Biome rules

None. The parity row `sonarjs/non-existent-operator` in `plan/parity-table.tsv` is `gap` with no evidence id, and the
built-in probe measures 0 diagnostics on both fixtures with `linter.rules.preset: "none"`, so no 2.6.10 lint rule and no
assist action carries this concept.

## Licensing

The concept is reused from the ESLint ecosystem documentation, where `sonarjs/non-existent-operator` states the defect.
No rule text, message string or implementation was copied; the pattern, the message and the fixtures are written for this
package.
