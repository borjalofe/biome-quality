# preferNumberCoercion

Reports a base-10 `parseInt` call or a `parseFloat` call, where `Number()` states the whole-value conversion the code
needs.

Parity: `unicorn/prefer-number-coercion`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule for the
form.

## What it reports

A call to one of four callee spellings, each a separate branch of the pattern:

- `parseInt(value, 10)`
- `Number.parseInt(value, 10)`
- `parseFloat(value)`
- `Number.parseFloat(value)`

The radix of the two integer forms is pinned to the literal `10`, and the decimal forms match the one-argument call.
The span is the call expression, so the reported line is the line the call starts on, including calls nested inside a
larger expression or a method body.

The pattern matches the four names as written. It does no binding resolution: a destructured import, an alias and a
shadowing local function named `parseInt` all look the same to it.

## Why the prefix parse and the whole-value conversion differ on real input

`parseInt(value, 10)` and `parseFloat(value)` do not convert the whole string. They read the longest numeric prefix and
return it. `Number(value)` has one rule: the whole string must be numeric or the result is `NaN`, which the caller can
test.

| Input | `parseFloat` / `parseInt(x, 10)` | `Number(x)` |
| --- | --- | --- |
| `"1.5px"` | `1.5`, the unit is dropped | `NaN`, the caller tests it |
| `"4:3"` | `4`, the rest of the token is dropped | `NaN` |
| `1e21` | `parseInt(1e21, 10)` reads `"1e+21"` and returns `1` | `1e21` |

None of these throw. A truncated price, port or id travels on as a plausible value, and the reader of the call site
cannot tell whether the prefix behavior was intended. The truncation is silent and produces a value that looks right,
so it reaches stored data instead of failing at the boundary.

## Examples

```js
// Reported: a decimal radix written out, and the parse still stops early.
const quantity = parseInt(field.value, 10);

// Reported: the same call reached through the Number namespace.
return Number.parseInt(settings.port, 10);

// Reported: the decimal parse keeps whatever followed the number.
const price = parseFloat(raw);

// Reported: the namespace form of the decimal parse.
return Number.parseFloat(entry.ratio);

// Reported: the same shape inside a method body.
const unit = Number.parseInt(line.units, 10);

// Not reported: the whole-value conversion this rule asks for.
return Number(field.value);

// Not reported: a hexadecimal radix is a different conversion.
return parseInt(raw, 16);

// Not reported: no radix argument, outside this shape.
return parseInt(raw);

// Not reported: the function used as a value, without a call.
export const parseDecimal = parseFloat;

// Not reported: a radix held in a constant, which the pattern cannot resolve.
const DECIMAL = 10;
return parseInt(raw, DECIMAL);
```

The fixtures pin these shapes: `test/fixtures/prefer-number-coercion/positive.js` (five cases, 29 lines, diagnostics on
lines 3, 9, 14, 20 and 26) and `test/fixtures/prefer-number-coercion/negative.js` (five cases, 23 lines, zero
diagnostics).

## Severity and exit codes

Severity is `warn`. The truncation is silent and produces a value that looks right, so it reaches stored data instead
of failing at the boundary, which justifies more than `info`; and a project that has not opted into strict warnings is
not broken by an existing call site, which is why it is not `error`.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 1 |
| `biome lint --error-on-warnings <file-with-no-hit>` | 0 |

That is the dev/prod cut described in `plan/00-discovery.md`: `warn` fails only a project that opted into
`--error-on-warnings` in its own CI.

## Forms it cannot resolve

- A radix held in a constant or read from a variable: `parseInt(raw, DECIMAL)`, `parseInt(raw, config.radix)`. The
  engine cannot resolve the value, so the call is not matched at all rather than matched on the wrong assumption.
- `parseInt(raw)` with no radix argument. That is the legacy form with its own hazard, a decimal-looking token that a
  future engine or a different runtime may read differently, and it is a separate concept.
- `new Number(raw)`. The wrapper object is always truthy, which is a different defect and belongs with the wrapper
  concept, not with a parse call.

## Known false positives

One class is known and measured. A receiver whose numeric value is only the prefix of a larger token, such as a
composite SGR parameter: in `chalk/source/vendor/ansi-styles/index.js:119`, `Number.parseInt(style[0], 10)` reads
`"4:3"` and `"58;5;1"`. Only the leading component identifies the style, so `4` is the answer the code needs and
`Number("4:3")` is `NaN`. The line's own comment says so. A purely syntactic pattern cannot decide whether the numeric
value of a receiver is only the prefix of a larger token, so this class stays reported.

The same shape covers dates and versions where only the prefix matters. The corpus measurement is 8 hits over 69 files
and 7,864 lines, 7 of the 8 classified hits real (87.5 percent), 0.1159 hits per file and 1.0173 per 1,000 lines;
every hit is classified in `evidence/prefer-number-coercion/fp-corpus.md`.

## What it does not catch

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A radix held in a constant or read from a variable: `parseInt(raw, DECIMAL)`, `parseInt(raw, config.radix)`.
- A radix that is not `10`: `parseInt(raw, 16)`, `parseInt(raw, 2)`, `parseInt(raw, 8)`. Those convert a binary, octal
  or hexadecimal token, where the whole-value rule does not hold.
- `parseInt(raw)` with no radix argument.
- `new Number(raw)`, `new String(raw)` and `new Boolean(raw)`.
- A function reference rather than a call: `const parse = parseFloat`, `items.map(parseFloat)`, `parseFloat.call(raw)`.
- A callee reached through a destructured import, an alias, or a shadowing local function named `parseInt`.
- Whether the prefix behavior is what the code wants. That is the false-positive class above, and it is a question
  about the receiver, which is not decidable from the call.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## How to enable it

```json
{
  "plugins": ["biome-quality/preferNumberCoercion"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it. Because the severity is `warn`, a project that runs
`biome lint --error-on-warnings` in its own CI will fail on a hit.

## Evidence

- `evidence/prefer-number-coercion-probe.txt`: the RED run of work unit 1, the `biome inspect plugins` inventory, the
  positive and negative lint output with spans and exit codes.
- `evidence/prefer-number-coercion-builtin.txt`: `biome lint` on both case files with the plugin disabled, and
  `biome lint --profile-rules` over the positive fixture.
- `evidence/prefer-number-coercion/fp-corpus.md`: hits per file, hits per 1,000 lines, every classified hit with
  `path:line`, the real share against the 7-of-8 baseline, and the severity decision.

## Related Biome rules

None. The parity row records `gap`: no Biome 2.6.10 lint rule and no assist action carries the concept. The evidence
column of that row names `useNumericLiterals` as the nearest match, whose own concept is a numeric literal shape and
which inspects no call; `biome lint` on both case files with the plugin disabled reports nothing, and
`biome lint --profile-rules` over the positive fixture executes no rule that reports one of the five lines.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
