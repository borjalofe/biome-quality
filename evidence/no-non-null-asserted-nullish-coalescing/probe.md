# noNonNullAssertedNullishCoalescing: probe

Issue #28, epic v1.1.0 T26. Every command ran with the pinned Biome 2.6.10 binary at
`node_modules/@biomejs/biome/bin/biome`, in a scratch directory whose `c.json` holds `"root": true`,
`"linter": {"rules": {"preset": "none"}}` and a single `plugins` entry.

## RED

```text
node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js   exit 1   # tests 4  # pass 0  # fail 4
node --test test/manifest.test.js                                       exit 1   # tests 2  # pass 1  # fail 1
  error: 'noNonNullAssertedNullishCoalescing: missing rule file ./rules/no-non-null-asserted-nullish-coalescing.grit'
```

The rule file does not exist yet, so the positive fixture reports 0 diagnostics where 5 are expected, and the manifest
test refuses the entry. The fixtures, the fixture-local `biome.json` and the four assertions are already in place.

## Probe matrix

Three candidate shapes, each run over the two fixtures plus a seven-function shape file that adds the four forms the
issue says must not match.

| Candidate | Pattern | Positive fixture | Negative fixture | Shape file | Span |
| --- | --- | --- | --- | --- | --- |
| V1 | `` `$x! ?? $y` as $whole `` | 5, lines 3, 7, 11, 15, 22 | 0 | 1, line 2 | the whole `??` expression |
| V3 | `` `$asserted ?? $right` as $whole where { $asserted <: `$inner!` } `` | 5, the same lines | 0 | 1, line 2 | the whole `??` expression |
| V2, shipped | `` `$asserted ?? $right` where { $asserted <: `$inner!` } ``, span `$asserted` | 5, the same lines | 0 | 1, line 2 | the assertion alone |

V1 and V3 match the same nodes, so the nested constraint in V3 does not narrow what the outer pattern accepts; what it
buys is the `$asserted` binding. V1 and V3 both report the whole coalescing expression, which is not the span S2 asks
for: `input! ?? "untitled"` instead of `input!`. V2 reports the assertion.

The shape file holds, beside the reported `input! ?? "x"`:

- `input ?? "x"` (no assertion): silent;
- `input?.trim() ?? "x"` (optional chain): silent;
- `input!.trim()` (assertion with no coalescing): silent;
- `(input ?? "x")!.toUpperCase()` (assertion on the coalesced result): silent;
- `input!.label ?? "x"` (assertion inside the left operand) — silent.

The last one is the interesting negative: the outer pattern is `$asserted ?? $right` and the left operand there is the
member read `input!.label`, whose node is a member expression and not an assertion, so the nested constraint fails. The
fourth is silent for the same reason in reverse: the assertion wraps the parenthesised coalescing, so the assertion is
not the left operand of anything.

## Measured spans

Columns are 1-based and the end column is exclusive, so slicing the fixture line reproduces the underlined text.

| Line | Start | End | Sliced text |
| --- | --- | --- | --- |
| 3 | 10 | 16 | `input!` |
| 7 | 10 | 16 | `value!` |
| 11 | 10 | 17 | `config!` |
| 15 | 10 | 44 | `items.find((item) => item !== "")!` |
| 22 | 12 | 23 | `this.label!` |

All five cover the assertion including its `!` and nothing else, which is S2 without a deviation.

## Language

`language js` parses `positive.ts`, so the TypeScript grammar is available to a plugin that declares the JavaScript
language, and the assertion node is reachable from a snippet. The rule file declares `language js` per work unit 2 and
the fixtures carry the `.ts` extension per S4.

## Severity spelled by the reporter

The JSON reporter prints its severity enum: a plugin `warn` arrives as `"severity": "warning"`, and a plugin `info` as
`"severity": "info"`. While the rule was at `warn` the fourth assertion expected `warning`; after the severity move it
expects `info`, which is the same spelling as the shipped severity. The fixture gate promotes the staged copy to `warn`
and that staged run reports `"warning"` over the same five lines.

## GREEN

```text
node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js   exit 0   # tests 4  # pass 4  # fail 0
node --test test/manifest.test.js                                       exit 1   # tests 2  # pass 1  # fail 1
  error: 'noNonNullAssertedNullishCoalescing: missing documentation page docs/rules/no-non-null-asserted-nullish-coalescing.md'
```

The page ships in the same commit as the rule, per the manifest test. After it:

```text
node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js   exit 0   # pass 4
node --test test/manifest.test.js                                       exit 0   # pass 2
```

## Exit codes

Both modes, with the fixture-local config that enables only this plugin key.

| Command | Exit code | Diagnostics |
| --- | --- | --- |
| `biome lint --reporter=json positive.ts` | 0 | 5, on lines 3, 7, 11, 15 and 22 |
| `biome lint --error-on-warnings positive.ts` | 0 | the same 5, severity `info` |
| `biome lint --error-on-warnings negative.ts` | 0 | 0 |
| `biome lint .` from the package root | 0 | none |

The rule was written at `warn`, where the positive fixture exits 1 under `--error-on-warnings`. After the corpus
measurement in `fp-corpus.md` put 4 hits in one file, the severity moved to `info` per the budget in
`plan/02-scope.md`, and the flag now exits 0 too. The fixture gate is unaffected: it stages each rule with
`severity = "info"` promoted to `warn`, so the positive fixture is still checked for exit 1 there.

## Plugin inventory

```text
biome inspect plugins
  i The configuration enables 22 plugin rules.
  - noNonNullAssertedNullishCoalescing (listed directly)
```

## Fixture gate

The gate hardcoded `positive.js` and `negative.js`, so a rule whose fixtures must be `.ts` could not be gated. It now
reads the pair's extension from the directory, preferring `.js` when a directory carries both, and the change is its own
commit. Differential check against the previous gate: the 42 existing lines are identical and the only additions are the
two TypeScript fixtures.

```text
no-non-null-asserted-nullish-coalescing/positive.ts: expected exit 1, observed exit 1 (5 diagnostics): ok
no-non-null-asserted-nullish-coalescing/negative.ts: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 44 files checked, 0 failures
```
