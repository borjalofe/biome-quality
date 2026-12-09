# noArrayReverse (unicorn/no-array-reverse)

## Pattern

```grit
language js;

`$target.reverse()` as $call where {
  register_diagnostic(
    span = $call,
    message = "Prefer `toReversed()` over `reverse()`: `reverse()` mutates the receiver in place.",
    severity = "info"
  )
}
```

Upstream reports a zero-argument `reverse()` call whose receiver is not known to be a non-array
(`rules/shared/no-array-mutate-rule.js`, `eslint-plugin-unicorn` 80.0.0). A GritQL plugin receives no type
information, so the pattern is the syntactic half: a call to a member named `reverse` with no arguments.

## Proof of firing

Toolchain `Version: 2.6.10`, manifest plugin form, one key enabled, `linter.rules.preset: "none"`.

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/no-array-reverse/positive.js` | 2 | 2, 4 |
| `fixtures/no-array-reverse/negative.js` | 0 | - |

```js
// positive.js
const a = [1, 2, 3];
a.reverse();
const b = [3, 2, 1];
const c = b.reverse();
```

```js
// negative.js
const a = [1, 2, 3];
const b = a.toReversed();
const s = "abc".split("");
s.sort();
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/no-array-reverse/biome.json --reporter=json fixtures/no-array-reverse/positive.js
./node_modules/.bin/biome lint --config-path=runs/no-array-reverse/biome.json --reporter=json fixtures/no-array-reverse/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 2 |
| Files with hits | 1 |
| Files linted | 69 |
| Lines linted | 7,864 |

Per file: `express/lib/request.js` 2. Every other linted file, in all four repositories: 0.

## Rates

- Hits per file on average: 2 / 69 = **0.0290**, threshold 3, pass.
- Hits per 1,000 lines: 2 / 7,864 x 1,000 = **0.2543**, threshold 5, pass.

## Classified hits

Two hits exist, fewer than ten, so every hit is classified and both are listed.

| # | Hit | Snippet | Class | Reason |
| --- | --- | --- | --- | --- |
| 1 | `express/lib/request.js:363` | `addrs.reverse().pop()` | real | `addrs` comes from `proxyaddr.all()` and is an array; the in-place reverse is exactly what `toReversed()` replaces. |
| 2 | `express/lib/request.js:390` | `? hostname.split('.').reverse()` | real | `split()` returns a fresh array and `reverse()` still mutates it instead of returning a reversed copy. |

## Verdict

`admit` - every threshold of the decision rule in `corpus.md` is met on the measured counts. Density is 2 / 69 =
**0.0290** per file (threshold 3) and 2 / 7,864 x 1,000 = **0.2543** per 1,000 lines (threshold 5), and because
the corpus produced fewer than ten hits every hit was classified, giving **2/2** real, 100 percent, against the
70 percent required. No false positive was observed. The sample is two hits, which is small: a larger corpus
could still produce a false positive and overturn this verdict. Nothing here is rounded in favour of admission;
the verdict rests on the two hits that exist, not on an imagined sample of ten.

## Known pattern limits

- No type information: a call to a user-defined `reverse()` method is reported (false-positive class).
- Optional calls (`target?.reverse()`) are not matched, a false negative against upstream.
- `Array.prototype.reverse.call(x)` and `reverse` used as a value are not matched, which is intended.
