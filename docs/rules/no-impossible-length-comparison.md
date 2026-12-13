# noImpossibleLengthComparison

A comparison against `.length` or `.size` that can never go the other way, because neither is ever negative.

## What it reports

The rule reports a binary comparison whose member operand ends in `.length` or `.size` and whose numeric literal makes
the result constant:

| Comparison | Result | Why |
| --- | --- | --- |
| `length < 0` | always false | no length is below zero |
| `length <= -1` | always false | no length is at most -1 |
| `length === -1` | always false | no length is -1 |
| `length >= 0` | always true | every length is at least zero |
| `length > -1` | always true | every length is greater than -1 |

The same five pairs apply to `.size`. Both directions are covered, so `0 > items.length`, `-1 === queue.size`,
`0 <= items.length`, `-1 >= rows.length` and `-1 < map.size` report as well: the rule reads the operator from the side
the literal sits on.

The diagnostic span is the comparison expression, and the reported line is the line where it starts.

Not reported: a comparison whose literal is reachable (`items.length > 0`, `items.length === 0`,
`rows.length <= 1`), a comparison against a variable or an expression (`items.length < limit`,
`items.length - 1 === 0`), and every operand that does not end in `.length` or `.size` (`index >= 0`).

## Why the branch is dead or always taken

A dead comparison reads like a boundary check. `if (items.length < 0) throw new Error(...)` looks like input
validation, so a reviewer approves it and no test can reach the throw. On the other side, `if (rows.length >= 0)` looks
conditional while the `else` below it can never run: the copy the author guarded against a hypothetical empty state is
the only path.

Both shapes are the same defect seen from two sides: the condition carries no information beyond the value it was
supposed to test, and the code does not do what its shape claims. The consequence is not a wrong result today, it is a
branch nobody maintains and a test nobody can write.

## Examples

```js
// Reported: a length is never negative, so the throw is unreachable.
if (items.length < 0) {
  throw new Error("unreachable");
}

// Reported: every length is at least zero, so the copy always runs.
if (rows.length >= 0) {
  return rows.slice();
}

// Reported: a size is never -1, so the loop body never runs.
while (seen.size === -1) {
  seen.delete(seen.values().next().value);
}

// Reported, with the literal on the left.
if (0 > items.length) {
  return [];
}
```

```js
// Not reported: the boundary is reachable.
if (items.length > 0) {
  return items[0];
}

// Not reported: the empty check is exact.
if (items.length === 0) {
  return null;
}

// Not reported: one element or none is a real boundary.
if (rows.length <= 1) {
  return rows;
}

// Not reported: a variable bound, not a literal.
if (items.length < limit) {
  return items;
}

// Not reported: not a length or a size.
if (index >= 0) {
  return index;
}
```

## Why it is `warn`

The comparison is constant, so the branch around it is either dead or always taken. That is a correctness statement
about the code's shape, not a style preference, and it needs no type information to verify.

Severity `warn` follows the dev/prod cut of this package: the finding is real but not a runtime failure, so a project
that has not opted in keeps the diagnostic visible without a red build.

| Command | Exit |
| --- | --- |
| `biome lint` | 0 |
| `biome lint --error-on-warnings` | 1 |
| `biome check --write` | 0, and no fix is applied: the rule reports, it does not rewrite |

`--error-on-warnings` is the gate the package's own fixture harness uses, which is how the exit codes above are checked
on every run.

## Known false positives

The rule compares a member name, not a built-in, and it receives no type checker. Three shapes are known:

- A class with its own `get length()` that can return a negative number, or a `get size()` that returns a sentinel such
  as `-1`. `if (buffer.length < 0)` inside a wrapper that uses `-1` as an error code is correct for its own type and is
  reported anyway. Not fixable here: telling that getter apart from a built-in needs types.
- A proxy that forwards `length` to a value the rule cannot see, with the same consequence.
- A defensive check kept on purpose for a JavaScript caller of a TypeScript API. The impossible branch is documentation
  for a runtime the types do not describe. This one is debatable rather than wrong, and the diagnostic is worth reading
  before silencing it.

A string receiver is not a false positive: `.length` on a string is treated like any other receiver, and the comparison
is just as constant.

A negated or wrapped comparison (`!(items.length < 0)`, `Boolean(rows.length >= 0)`,
`(items.length < 0) === false`) is reported at the inner comparison. The issue filed this under "not detected"; the
shipped rule reports it, because the inner comparison is the same constant test and suppressing it would need one guard
per wrapper shape. Recorded as a deviation on the issue.

## Configuration

Install the package next to Biome:

```sh
npm i -D biome-quality @biomejs/biome
```

Enable the rule by manifest key in `biome.json`:

```json
{
  "plugins": ["biome-quality/noImpossibleLengthComparison"]
}
```

The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`. Other 2.x versions are
untested in this release. To see only the plugin's diagnostics on a file, add `"linter": {"rules": {"preset": "none"}}`
next to the plugin list.

## Evidence

- `evidence/no-impossible-length-comparison/probe.md`: the built-in check (recommended preset and the closest candidate
  `noConstantComparisons` forced to `error` both report 0 diagnostics), the `--profile-rules` run, the RED transcript and
  the dialect probe that decided the branch layout.
- `evidence/no-impossible-length-comparison/fp-corpus.md`: hits per file, hits per 1,000 lines and the hand-classified
  hits, measured on five pinned repositories plus this package.
- `test/fixtures/no-impossible-length-comparison/`: the positive and negative fixtures, with a fixture-local
  `biome.json`.
- `test/rules/no-impossible-length-comparison.test.js`: four assertions over that pair.

## Related Biome rules

None. The parity row `unicorn/no-impossible-length-comparison` records the verdict `gap`, with `noConstantComparisons`
as the closest candidate: that nursery rule compares two literals and never inspects a member named `length` or `size`.
The measurement is in the probe file, including the run with the candidate forced to `error`.

## Licensing

The concept comes from the ESLint ecosystem documentation for `unicorn/no-impossible-length-comparison`. No upstream
rule text, message string or implementation was copied; the pattern, the message and the fixtures are this package's
own.
