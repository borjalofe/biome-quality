# noDuplicateLogicalOperands: probe transcript

Rule under proof: `noDuplicateLogicalOperands`, parity row `unicorn/no-duplicate-logical-operands` in
`plan/parity-table.tsv` (verdict `gap`, closest candidate `useSimplifiedLogicExpression`).

Biome: `2.6.10`, the version pinned in the package `devDependencies`. Plugin: none yet at the time of the first unit,
which is the point of the first section.

## Built-in coverage: no rule reports the five spans

Scratch directory `/tmp/b15/probe`, holding byte-identical copies of the two fixtures and this config:

```json
{
  "root": true,
  "linter": {
    "rules": {
      "preset": "recommended"
    }
  }
}
```

```sh
node <package>/node_modules/@biomejs/biome/bin/biome lint --reporter=json positive.js
node <package>/node_modules/@biomejs/biome/bin/biome lint --reporter=json negative.js
```

| File | Diagnostics from the recommended preset |
| --- | --- |
| `positive.js` | none, exit 0 |
| `negative.js` | 1: line 22, `lint/correctness/noUnusedFunctionParameters`, severity `warning` |

The single built-in diagnostic is `b` unused in `export function label(flag, a, b)`, which is a property of the fixture
and not a report about duplicated operands. No built-in diagnostic lands on lines 3, 8, 16, 21 or 28, the five spans
the rule must report.

## The closest candidate, enabled explicitly

The parity row names `useSimplifiedLogicExpression` as the closest rule, so the probe enables it directly instead of
assuming the preset runs it:

```json
{
  "root": true,
  "linter": {
    "rules": {
      "preset": "recommended",
      "complexity": {
        "useSimplifiedLogicExpression": "error"
      }
    }
  }
}
```

```sh
node <package>/node_modules/@biomejs/biome/bin/biome lint --reporter=json positive.js
```

Result: `[]`, zero diagnostics on all five shapes. The rule simplifies the shape of a boolean expression; it does not
look for a repeated operand, which is exactly what the parity row records as the reason the concept is a gap.

## Rule inventory of the run

`--profile-rules` over the positive fixture lists 61 built-in rules invoked on that file. The two rules in the
`duplicate` family that ran are `suspicious/noDuplicateParameters` and `suspicious/noDuplicateElseIf`, neither of which
looks at logical operands. No rule in the inventory carries the concept.

```sh
node <package>/node_modules/@biomejs/biome/bin/biome lint --profile-rules positive.js
```

## RED: the fixture and its test before the rule exists

The fixture-local config names the plugin key that does not exist yet:

```json
{
  "root": false,
  "plugins": ["biome-quality/noDuplicateLogicalOperands"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

```sh
node --test test/rules/no-duplicate-logical-operands.test.js
node <package>/node_modules/@biomejs/biome/bin/biome lint test/fixtures/no-duplicate-logical-operands/positive.js
```

| Command | Exit | Observed |
| --- | --- | --- |
| `node --test test/rules/no-duplicate-logical-operands.test.js` | 1 | `# tests 4`, `# pass 0`, `# fail 4` |
| `biome lint` over `positive.js` with the fixture config | 1 | `Biome manifest does not export rule noDuplicateLogicalOperands.` |

The four failing assertions are the ones the issue names: 5 diagnostics on the positive fixture, those diagnostics on
lines 3, 8, 16, 21 and 28, 0 on the negative fixture, and `severity` `warn` on every one.

## What this transcript establishes

- The concept is a gap in Biome 2.6.10 under the recommended preset and under its closest candidate rule.
- The five fixtures shapes produce no built-in diagnostic, so a later green run comes from the plugin and nothing else.
- The RED state is the expected one: the fixtures and their test exist and fail because the rule does not exist yet.
