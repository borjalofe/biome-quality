# preferArrayFromAsync (unicorn/prefer-array-from-async)

## Pattern

```grit
language js;

or {
  `for (const $item of $iterable) { $body }` as $loop,
  `for (let $item of $iterable) { $body }` as $loop
} where {
  $body <: contains `$accumulator.push($item)`,
  register_diagnostic(
    span = $loop,
    message = "Prefer `Array.fromAsync()` over array accumulation loops.",
    severity = "info"
  )
}
```

Upstream reports a `for...of` loop whose body only pushes the loop binding, directly or through an `await`, into
an array declared just before the loop (`rules/prefer-array-from-async.js`). Two of its conditions cannot be
expressed here: the accumulator has to be proven empty and loop-local, and the loop body has to consist of a
single push. The pattern keeps the syntactic core, a `for...of` loop containing a push of the binding, and the
negative fixture pins the one it can enforce: `$item` is the binding itself, so `push(normalize(event))` does
not match.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/prefer-array-from-async/positive.js` | 1 | 3 |
| `fixtures/prefer-array-from-async/negative.js` | 0 | - |

```js
// positive.js
async function collect(items) {
  const out = [];
  for (const item of items) {
    out.push(item);
  }
  return out;
}
```

```js
// negative.js
function total(values) {
  let sum = 0;
  for (const value of values) {
    sum += value;
  }
  return sum;
}
const replay = [];
for (const event of events) {
  replay.push(normalize(event));
}
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/prefer-array-from-async/biome.json --reporter=json fixtures/prefer-array-from-async/positive.js
./node_modules/.bin/biome lint --config-path=runs/prefer-array-from-async/biome.json --reporter=json fixtures/prefer-array-from-async/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 1 |
| Files with hits | 1 |
| Files linted | 69 |
| Lines linted | 7,864 |

Per file: `chalk/examples/rainbow.js` 1.

## Rates

- Hits per file on average: 1 / 69 = **0.0145**, threshold 3, pass.
- Hits per 1,000 lines: 1 / 7,864 x 1,000 = **0.1272**, threshold 5, pass.

## Classified hits

One hit exists, fewer than ten, so it is classified.

| # | Hit | Class | Reason |
| --- | --- | --- | --- |
| 1 | `chalk/examples/rainbow.js:17` | false positive | The loop makes two different pushes inside an `if`/`else` and transforms the value in one branch, so the branch structure cannot be expressed as an `Array.fromAsync()` mapper. Upstream requires a single push of the binding and would not report this. |

The offending loop, lines 17 to 24:

```js
	for (const character of string) {
		if (ignoreCharacters.test(character)) {
			characters.push(character);
		} else {
			characters.push(chalk.hex(convertColor.hsl.hex(hue, 100, 50))(character));
			hue = (hue + hueStep) % 360;
		}
	}
```

Result: 0 real, 1 false positive.

## Verdict

`exclude` - both density thresholds pass: 1 / 69 = **0.0145** per file (threshold 3) and
1 / 7,864 x 1,000 = **0.1272** per 1,000 lines (threshold 5). Precision fails on substance rather than on sample
size: the single corpus hit, `chalk/examples/rainbow.js:17`, is a false positive whose suggested rewrite is not
even expressible, so **0/1** classified hits are real against the 70 percent required. Because fewer than ten
hits exist, that one hit is the whole sample, and it is not rounded up: a rare rule can still be a wrong rule.

## Known pattern limits

- No accumulator identity or emptiness check, and no single-push requirement. That produced the observed false
  positive: any `for...of` loop containing a push of the binding matches, including conditional and repeated
  pushes.
- The `await` form upstream accepts, `push(await get(x))`, is a false negative here because the argument is not
  the bare binding.
- A `for await...of` loop is not in the pattern.
