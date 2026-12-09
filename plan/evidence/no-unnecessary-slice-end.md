# noUnnecessarySliceEnd (unicorn/no-unnecessary-slice-end)

## Pattern

```grit
language js;

or {
  `$target.slice($start, $target.length)` as $call,
  `$target.slice($start, Infinity)` as $call
} where {
  register_diagnostic(
    span = $call,
    message = "Passing the receiver's `length` or `Infinity` as the `end` argument of `slice()` is unnecessary.",
    severity = "info"
  )
}
```

Upstream reports `x.slice(start, x.length)` and `x.slice(start, Infinity)` because omitting the second argument
means the same thing (`rules/no-unnecessary-slice-end.js`). The receiver has to appear twice in the same shape,
so the two occurrences are the same metavariable: a different object that also has a `length` is not matched,
which the negative fixture pins.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/no-unnecessary-slice-end/positive.js` | 3 | 2, 3, 4 |
| `fixtures/no-unnecessary-slice-end/negative.js` | 0 | - |

```js
// positive.js
const items = [1, 2, 3];
const all = items.slice(0, items.length);
const tail = items.slice(1, items.length);
const rest = items.slice(2, Infinity);
```

```js
// negative.js
const items = [1, 2, 3];
const two = items.slice(0, 2);
const other = items.slice(0, other.length);
const toEnd = items.slice(1);
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/no-unnecessary-slice-end/biome.json --reporter=json fixtures/no-unnecessary-slice-end/positive.js
./node_modules/.bin/biome lint --config-path=runs/no-unnecessary-slice-end/biome.json --reporter=json fixtures/no-unnecessary-slice-end/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

A measured zero from a pattern that reported 3 diagnostics on its positive fixture in the same session.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits, because no linted file passes the receiver's own length to `slice()`. Zero hits is not
evidence of false positives, so the corpus neither admits nor excludes this candidate. A larger corpus is the
only way to decide it; the pattern and its fixture proof stand.

## Known pattern limits

- Only the exact `$target.length` and the literal `Infinity` are matched; `slice(0, items?.length)` and
  `slice(0, items.length + 0)` are false negatives.
- A receiver expression with a side effect on each mention, such as `get().slice(0, get().length)`, is reported
  although the repetition is not necessarily removable. No such call exists in the corpus.
