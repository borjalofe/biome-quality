# preferArraySlice (unicorn/prefer-array-slice)

## Pattern

```grit
language js;

or {
  `$target.splice($start)[$index]` as $read,
  `$target.splice($start).at($index)` as $read
} where {
  $start <: r"^[^,]+$",
  register_diagnostic(
    span = $read,
    message = "Prefer `slice()` over `splice()` when reading from the returned array.",
    severity = "info"
  )
}
```

Upstream reports a `splice()` call with exactly one argument whose return value is read, through an index or
`.at()` (`rules/prefer-array-slice.js`). The engine matches a metavariable in an argument list against any
arity, so the one-argument requirement had to be pinned with a text predicate: the argument must contain no
comma. Without that predicate `splice(0, 1)[0]` is reported, which is measured below.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/prefer-array-slice/positive.js` | 2 | 2, 3 |
| `fixtures/prefer-array-slice/negative.js` | 0 | - |

```js
// positive.js
const values = [1, 2, 3];
const first = values.splice(0)[0];
const last = values.splice(1).at(-1);
```

```js
// negative.js
const values = [1, 2, 3];
const removed = values.splice(0, 1)[0];
const kept = values.slice(0)[0];
values.splice(0);
```

Line 2 of the negative fixture is the pin for the arity predicate: with the predicate removed from the
pattern the same file reports 1 diagnostic at line 2, which is the false positive the predicate prevents.

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/prefer-array-slice/biome.json --reporter=json fixtures/prefer-array-slice/positive.js
./node_modules/.bin/biome lint --config-path=runs/prefer-array-slice/biome.json --reporter=json fixtures/prefer-array-slice/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

A measured zero: the running pattern reported 2 diagnostics on its positive fixture at the time of the
corpus run, and no linted file in the corpus contains a `.splice(` call at all.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits, because no linted file in the corpus reads the result of a `splice()` call. Zero hits is
not evidence of false positives, so the corpus neither admits nor excludes this candidate. A larger corpus is
the only way to decide it; the pattern and its fixture proof stand.

## Known pattern limits

- The arity predicate is text based: a single argument that itself contains a comma, such as
  `splice(f(a, b))[0]`, is a false negative.
- Reading the result through a variable (`const removed = x.splice(1); removed[0]`) is not matched.
- A user-defined `splice()` method is reported (false-positive class).
