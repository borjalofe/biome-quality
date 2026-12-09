# noArraySplice (unicorn/no-array-splice)

## Pattern

```grit
language js;

`$target.splice($args)` as $call where {
  register_diagnostic(
    span = $call,
    message = "Prefer `toSpliced()` over `splice()`: `splice()` mutates the receiver in place.",
    severity = "info"
  )
}
```

Upstream reports `Array#splice()` and suggests `toSpliced()` (`rules/no-array-splice.js`). The pattern is the
same call shape without the receiver type check.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/no-array-splice/positive.js` | 3 | 2, 3, 4 |
| `fixtures/no-array-splice/negative.js` | 0 | - |

```js
// positive.js
const values = [1, 2, 3];
values.splice(0);
values.splice(1, 2);
values.splice(2, 1, 99);
```

```js
// negative.js
const values = [1, 2, 3];
const copy = values.toSpliced(0, 1);
const method = values.splice;
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/no-array-splice/biome.json --reporter=json fixtures/no-array-splice/positive.js
./node_modules/.bin/biome lint --config-path=runs/no-array-splice/biome.json --reporter=json fixtures/no-array-splice/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

Zero is a measured zero, not a silent pattern failure: the pattern reports 3 diagnostics on its positive
fixture, and no linted file in the four repositories contains a `.splice(` call.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits, because no linted file in the corpus calls `splice()`. Zero hits is not evidence of
false positives, so the corpus neither admits nor excludes this candidate. A larger corpus is the only way to
decide it; the pattern and its fixture proof stand.

## Known pattern limits

- A metavariable in the argument list matches any arity, so `splice()` with no arguments is reported as well.
- A user-defined `splice()` method on a non-array is reported (false-positive class).
- Optional calls and `Array.prototype.splice.call(x, ...)` are not matched (false negatives).
