# Probe: built-in coverage for impossible length comparisons (issue #16)

Recorded before `rules/no-impossible-length-comparison.grit` existed, per S5 of the issue. Every command below ran
against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`. The built-in side used a scratch directory
outside this repository with its own `biome.json`; the fixture side used this package.

## Parity row

`plan/parity-table.tsv` line 928, columns quoted as recorded:

```
unicorn/no-impossible-length-comparison	Disallow impossible comparisons against `.length` or `.size`.	gap	none (closest: noConstantComparisons)		problem
```

Verdict `gap`, with `noConstantComparisons` as the closest candidate. The three runs below are the check the issue asks
for: if that candidate reported one of the five spans, the span would move to `## Out of scope`.

## 1. Recommended preset over both fixtures

Config in the scratch directory, no plugin:

```json
{
  "root": true,
  "linter": { "rules": { "preset": "recommended" } }
}
```

```
$ biome lint positive.js
Checked 1 file in 4ms. No fixes applied.
exit 0

$ biome lint negative.js
Checked 1 file in 3ms. No fixes applied.
exit 0
```

Both files are the byte-exact fixtures of this rule. The positive fixture carries the five comparisons the rule targets
(`items.length < 0`, `rows.length >= 0`, `seen.size === -1`, `name.length <= -1`, `map.size > -1`) and the recommended
preset reports none of them: 0 diagnostics, exit 0, no `--error-on-warnings` distinction.

## 2. The closest candidate forced to `error`

`noConstantComparisons` is a `nursery` rule in 2.6.10, not `suspicious`; the configuration schema places it at
`$defs/Nursery/properties/noConstantComparisons` and `biome explain noConstantComparisons` prints "No fix available.
Default severity: error". Setting it under `suspicious` is refused with "Found an unknown key".

```json
{
  "root": true,
  "linter": { "rules": { "preset": "none", "nursery": { "noConstantComparisons": "error" } } }
}
```

```
$ biome lint positive.js
Checked 1 file in 3ms. No fixes applied.
exit 0
```

0 diagnostics at `error`. The candidate compares two literals; it does not inspect a member named `length` or `size`, so
the five spans stay in scope.

## 3. `--profile-rules` over the positive fixture

```
$ biome lint --profile-rules positive.js
Checked 1 file in 4ms. No fixes applied.
exit 0
```

70 timed rule rows in the profile. Filtering them for `comparison` or `length` returns nothing: no invoked rule id in the
recommended preset mentions either word, and `noConstantComparisons` is not enabled by the preset. Recorded per S5.

## 4. RED, with the plugin key declared but not exported

Fixtures, the fixture-local `biome.json` and the failing test were written first (work unit 1). The fixture config names
the rule by manifest key, which the manifest does not carry yet:

```json
{
  "$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
  "root": false,
  "plugins": ["biome-quality/noImpossibleLengthComparison"],
  "linter": { "rules": { "preset": "none" } }
}
```

```
$ node --test test/rules/no-impossible-length-comparison.test.js
1..4
# tests 4
# pass 0
# fail 4
```

The fourth subtest failed with `the positive fixture must report diagnostics to assert on`; the first three failed on
0 diagnostics where 5 were expected. The fixture lint names the missing export:

```
$ npx biome lint test/fixtures/no-impossible-length-comparison/positive.js
plugin

  x Error(s) during loading of plugins:
    Biome manifest does not export rule noImpossibleLengthComparison.

exit 1
```

## 5. Shape probe for the rule (dialect findings that decided the branch layout)

Run in a scratch rule directory with `probe.grit`, `preset: "none"` and `--reporter=json`, on a 34-line shape file.

- A regex constraint on a snippet metavariable is full-match. `r"\.(?:length|size)$"` reports 0 diagnostics and looks
  like a broken plugin; `r"^.*\.(?:length|size)$"` reports. The left member test is therefore the anchored form, on a
  node whose source text ends in `.length` or `.size`.
- The five operators parse as ordinary snippets in `language js`, `<` included, and two constraints in one `where` block
  (`$left` and `$right` of the same comparison) work.
- Ten branches are needed, and the side of the literal is not interchangeable: `M < 0` and `-1 < M` are both constant,
  while `0 < M` and `M > 0` are not. A single `>` branch constrained to `-1` on the left silently misses
  `0 > items.length`; the shape probe caught it on line 6 of the 34-line file, before the fixture existed.
- Verified reporting on the shape file: `M < 0`, `M >= 0`, `M === -1`, `M <= -1`, `M > -1`, `0 > M`, `-1 === M`,
  `0 <= M`, `-1 < M`, `-1 >= M`, the chain `a.b.c.length < 0`, `this.list.length < 0`, an optional member
  (`items?.length < 0`), an unspaced comparison and a string receiver (`"x".length < 0`).
- Verified silent on the shape file: `M > 0`, `M === 0`, `M <= 1`, `M < limit`, `M - 1 === 0`, `loaded < limit`,
  `index >= 0`, `0 < M`, `0 >= M`, `-1 > M`, `1 === M`, `M == -1`, `M < 0n` and the parenthesised operand
  `(items.length) < 0`.
- The span is the comparison expression: `items.length < 0` underlines 16 columns starting at the member, and the
  reported line is where the comparison starts.

## Entries used by the rule

Manifest (work unit 2):

```json
{ "noImpossibleLengthComparison": "./rules/no-impossible-length-comparison.grit" }
```

Consumer form, the one the fixtures use:

```json
{ "plugins": ["biome-quality/noImpossibleLengthComparison"] }
```
