# noArrayConcatInLoop (unicorn/no-array-concat-in-loop)

## Pattern

```grit
language js;

or {
  `for ($init; $test; $update) { $body }` as $loop,
  `for (const $binding of $iterable) { $body }` as $loop,
  `for (let $binding of $iterable) { $body }` as $loop,
  `while ($test) { $body }` as $loop,
  `do { $body } while ($test)` as $loop
} where {
  $body <: contains `$target.concat($args)`,
  register_diagnostic(
    span = $loop,
    message = "Do not use `Array#concat()` to accumulate an array in a loop.",
    severity = "info"
  )
}
```

Upstream reports `x = x.concat(y)` where the assignment target is the same variable as the `concat` receiver
and the statement sits in a loop (`rules/shared/array-concat-in-loop.js`). The accumulator identity is the part
this engine cannot express: a statement snippet whose assignment target is a metavariable fails to compile
(`$a = $b;` produces `Failed to compile the Grit plugin`), and `within` compiles but never matches. The pattern
therefore reports any `concat()` call inside a loop and leaves the identity check to the reader.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/no-array-concat-in-loop/positive.js` | 4 | 2, 5, 8, 12 |
| `fixtures/no-array-concat-in-loop/negative.js` | 0 | - |

```js
// positive.js
let acc = [];
for (const chunk of chunks) {
  acc = acc.concat(chunk);
}
for (let index = 0; index < limit; index++) {
  acc = acc.concat(values[index]);
}
while (offset < limit) {
  acc = acc.concat(values[offset]);
  offset++;
}
do {
  acc = acc.concat(tail);
} while (tail.length > 0);
for (item of live) {
  acc = acc.concat(item);
}
```

The fifth loop is a bare `for (item of live)` and reports nothing. Measured, not assumed:
`for ($binding of $iterable)` and `for (let $binding of ...)` each reported 0 on a fixture where the `const`
form reported 1.

```js
// negative.js
let acc = [];
acc = acc.concat(chunk);
for (const chunk of chunks) {
  acc.push(chunk);
  acc = combine(acc, chunk);
}
const concatAll = (list) => list.join(",");
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/no-array-concat-in-loop/biome.json --reporter=json fixtures/no-array-concat-in-loop/positive.js
./node_modules/.bin/biome lint --config-path=runs/no-array-concat-in-loop/biome.json --reporter=json fixtures/no-array-concat-in-loop/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

A measured zero, consistent with an independent grep: the corpus contains three `concat(` calls in total,
`express/lib/response.js:641`, `express/lib/response.js:642` (the two branches of `res.append`) and
`express/lib/view.js:106` (`var roots = [].concat(this.root)`), and none of them is inside a loop.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits, because none of the corpus's three `concat()` calls sits inside a loop. Zero hits is
not evidence of false positives, so the corpus neither admits nor excludes this candidate. A larger corpus is
the only way to decide it; the pattern and its fixture proof stand. That decision will still have to price the
missing identity check, which creates the false-positive classes listed below.

## Known pattern limits

- No accumulator identity check: `other.concat(x)` inside a loop is reported, and so is a `concat()` call
  inside a function declared inside a loop. Both are false-positive classes created by the engine limit above.
- `for (let $x of $y)`, bare `for ($x of $y)` and destructuring bindings matched nothing and are excluded by
  measurement, not by choice.
- Accumulation forms other than a `concat` call, such as `acc = [...acc, x]`, are not in scope of this pattern.
