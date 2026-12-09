# preferArrayFlat (unicorn/prefer-array-flat)

## Pattern

```grit
language js;

or {
  `$target.flatMap($item => $item)` as $node,
  `$target.reduce(($acc, $item) => $acc.concat($item), [])` as $node,
  `[].concat(...$target)` as $node,
  `[].concat.apply([], $target)` as $node,
  `Array.prototype.concat.apply([], $target)` as $node
} where {
  register_diagnostic(
    span = $node,
    message = "Prefer `Array#flat()` over this flattening expression.",
    severity = "info"
  )
}
```

Upstream reports five flattening shapes: `flatMap(x => x)`, `reduce((a, b) => a.concat(b), [])`,
`[].concat(...x)`, and the `apply` forms of `Array.prototype.concat` (`rules/prefer-array-flat.js`). Four of
the five are in the pattern; the `call` form (`[].concat.call([], ...x)`) is declared out rather than measured.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/prefer-array-flat/positive.js` | 4 | 2, 3, 4, 5 |
| `fixtures/prefer-array-flat/negative.js` | 0 | - |

```js
// positive.js
const rows = [[1], [2]];
const one = rows.flatMap(row => row);
const two = [].concat(...rows);
const three = rows.reduce((a, b) => a.concat(b), []);
const four = [].concat.apply([], rows);
```

```js
// negative.js
const rows = [[1], [2]];
const mapped = rows.flatMap(row => row.slice());
const concatenated = [first()].concat(...rows);
const reduceOther = rows.reduce((a, b) => a.push(b), []);
const sliced = [].concat(rows);
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/prefer-array-flat/biome.json --reporter=json fixtures/prefer-array-flat/positive.js
./node_modules/.bin/biome lint --config-path=runs/prefer-array-flat/biome.json --reporter=json fixtures/prefer-array-flat/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

A measured zero, confirmed independently: grepping the 69 linted files for `.flatMap(`, `[].concat(...`,
`Array.prototype.concat.apply` and `.reduce(` returns no line in any of the four repositories. The pattern
reported 4 diagnostics on its positive fixture in the same session.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits, because no linted file in the corpus flattens an array in one of the five shapes. Zero
hits is not evidence of false positives, so the corpus neither admits nor excludes this candidate. A larger
corpus is the only way to decide it; the pattern and its fixture proof stand.

## Known pattern limits

- Only the arrow-function bodies upstream accepts are matched; an equivalent `function (x) { return x; }` is a
  false negative.
- The `Array.prototype.concat.call` form is absent from the pattern, so it is a false negative.
