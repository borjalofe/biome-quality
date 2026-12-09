# preferNumberCoercion (unicorn/prefer-number-coercion)

## Pattern

```grit
language js;

or {
  `parseInt($value, 10)` as $call,
  `Number.parseInt($value, 10)` as $call,
  `parseFloat($value)` as $call,
  `Number.parseFloat($value)` as $call
} where {
  register_diagnostic(
    span = $call,
    message = "Prefer `Number()` over `parseInt()` with radix 10 or `parseFloat()`.",
    severity = "info"
  )
}
```

Upstream reports `parseInt(..., 10)` with a statically known decimal radix, and `parseFloat(...)` with at least
one argument (`rules/prefer-number-coercion.js`). A radix that is not the literal `10` is out of scope there and
here: `parseInt(input, 16)` and `parseInt(input)` report nothing on the fixtures. The engine cannot resolve a
constant radix, so `parseInt(x, RADIX)` is a false negative here.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/prefer-number-coercion/positive.js` | 4 | 1, 2, 3, 4 |
| `fixtures/prefer-number-coercion/negative.js` | 0 | - |

```js
// positive.js
const a = parseInt(input, 10);
const b = Number.parseInt(input, 10);
const c = parseFloat(input);
const d = Number.parseFloat(input);
```

```js
// negative.js
const a = parseInt(input, 16);
const b = parseInt(input);
const c = Number(input);
const d = parseFloat;
```

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/prefer-number-coercion/biome.json --reporter=json fixtures/prefer-number-coercion/positive.js
./node_modules/.bin/biome lint --config-path=runs/prefer-number-coercion/biome.json --reporter=json fixtures/prefer-number-coercion/negative.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 8 |
| Files with hits | 5 |
| Files linted | 69 |
| Lines linted | 7,864 |

| File | Hits |
| --- | --- |
| `express/examples/resource/index.js` | 3 |
| `chalk/source/vendor/supports-color/index.js` | 2 |
| `express/examples/params/index.js` | 1 |
| `express/lib/utils.js` | 1 |
| `chalk/source/vendor/ansi-styles/index.js` | 1 |

## Rates

- Hits per file on average: 8 / 69 = **0.1159**, threshold 3, pass.
- Hits per 1,000 lines: 8 / 7,864 x 1,000 = **1.0173**, threshold 5, pass.

## Classified hits

Eight hits exist, fewer than ten, so every hit is classified.

One rule was applied throughout: **real** when the receiver's numeric value is the whole value the code means,
so the replacement preserves behaviour; **false positive** when replacing the call changes behaviour the code
relies on; **debatable** when the two differ only on malformed input and neither is clearly better.

| # | Hit | Snippet | Class | Reason |
| --- | --- | --- | --- | --- |
| 1 | `express/examples/params/index.js:24` | `req.params[name] = parseInt(num, 10);` | real | `num` is a route parameter constrained by `:to..:from` to at least one character, so `Number(num)` is identical and the `isNaN` guard on the next line still works. |
| 2 | `express/examples/resource/index.js:16` | `var a = parseInt(req.params.a, 10);` | real | Plain whole-value conversion of a route segment. |
| 3 | `express/examples/resource/index.js:17` | `var b = parseInt(req.params.b, 10);` | real | Same shape, same reason. |
| 4 | `express/examples/resource/index.js:23` | `var id = parseInt(req.params.id, 10);` | real | Same shape, same reason. |
| 5 | `express/lib/utils.js:111` | `ret.quality = parseFloat(value);` | real | `value` is the text between `=` and `;` in a media-type parameter, and a q-value is a whole decimal, so `Number()` is equivalent on well-formed input and stricter on malformed input, which is what a q-value parser wants. |
| 6 | `chalk/source/vendor/ansi-styles/index.js:119` | `codes.set(Number.parseInt(style[0], 10), style[1]);` | false positive | The line's own comment says only the leading SGR parameter identifies a style, so `"4:3"` and `"58;5;1"` must key as `4` and `58`. `Number("4:3")` is `NaN`; prefix parsing is the required behaviour. |
| 7 | `chalk/source/vendor/supports-color/index.js:55` | `return Math.min(Number.parseInt(env.FORCE_COLOR, 10), 3);` | real | The call is guarded by `hasNumericForceColor()`, `/^\d+$/.test(env.FORCE_COLOR)`, so the value is a whole number and `Number()` is identical. |
| 8 | `chalk/source/vendor/supports-color/index.js:163` | `const version = Number.parseInt((env.TERM_PROGRAM_VERSION \|\| '').split('.', 1)[0], 10);` | real | The receiver is already reduced to the leading component of a version string; prefix parsing adds nothing. |

Result: 7 real, 1 false positive, 0 debatable.

## Verdict

`admit` - every threshold of the decision rule in `corpus.md` is met on the measured counts. Density is
8 / 69 = **0.1159** per file (threshold 3) and 8 / 7,864 x 1,000 = **1.0173** per 1,000 lines (threshold 5), and
because the corpus produced fewer than ten hits all eight were classified, giving **7/8** real, 87.5 percent,
against the 70 percent required. The one false positive, `ansi-styles/index.js:119`, is inside that tolerance
rather than hidden by it: it is listed above with its reason, its fix would turn `4` into `NaN`, and any future
version of the rule has to answer it. No rounding was needed in either direction.

## Known pattern limits

- A radix held in a constant (`parseInt(x, RADIX)`) is not resolved and is a false negative.
- The false-positive class is real and was observed in the corpus: composite codes such as `"4:3"`, and dates
  or versions where only the prefix matters, must keep `parseInt`. Any future version of this rule needs an
  exception for receivers whose numeric value is only the prefix of a larger token, which a purely syntactic
  pattern cannot decide.
