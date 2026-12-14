# noArrayFillWithReferenceType

A `fill` call whose argument is a reference literal, so every slot of the array holds the same object.

## What it reports

The rule reports a call to a member named `fill` whose first argument is a reference value written literally in the
call:

| Shape | Example |
| --- | --- |
| an array literal | `new Array(count).fill([])` or `row.fill([0, 0])` |
| an object literal | `cells.fill({})` or `buckets.fill({ size, hits: 0 })` |
| a `new` expression | `slots.fill(new Map())` |

The optional `start` and `end` arguments change how many slots are written and nothing else, so
`new Array(10).fill({}, 2, 8)` is reported on the same shape as `new Array(10).fill({})`.

The diagnostic span is the call expression, from its receiver to the closing parenthesis, and the reported line is the
line where the call starts. A call inside a longer chain is reported where it starts: in
`buckets.fill({ size, hits: 0 }).slice(0, size)` the same line holds the `slice` call as well.

Not reported: a primitive argument, `fill(0)` or `fill("pending")`; a bare `fill()` with no argument; a call result,
`fill(factory())`, which may return a fresh value just as easily as a shared one; and any value read from a parameter or
a binding, `fill(template)` or `fill(blank)`.

## Why it matters

`fill` evaluates its argument once and writes that single value into every requested slot. With a reference value the
array therefore holds one object repeated:

```js
const rows = new Array(3).fill([]);
rows[0].push("first");
rows[1].length; // 1: the same array
```

`grid[0].push(1)` is visible as `grid[1][0]`, and a per-slot reset clears every slot at once. The code reads as "one
fresh value per slot", which is why the aliasing survives review: the intended per-slot independence is never stated and
never checked. A consumer that reads each slot, mutates it and stores the result back gets the last mutation in every
slot.

## Examples

Reported, from `test/fixtures/no-array-fill-with-reference-type/positive.js`:

```js
const rows = new Array(count).fill([]);
cells.fill({});
slots.fill(new Map());
row.fill([0, 0]);
return buckets.fill({ size, hits: 0 }).slice(0, size);
```

Silent, from `test/fixtures/no-array-fill-with-reference-type/negative.js`:

```js
return new Array(size).fill(0);
return new Array(size).fill("pending");
return new Array(size).fill(factory());
values.fill();
return new Array(size).fill(template);
```

## Severity and the exit-code matrix

Severity is `warn`, because every slot aliases one object: a mutation through one slot changes all of them and the
array silently loses per-slot independence. The measured matrix:

| Severity | Plain `biome lint` | `--error-on-warnings` |
| --- | --- | --- |
| `info` | exit 0 | exit 0 |
| `warn` | exit 0 | exit 1 |
| `error` | exit 1 | exit 1 |

`warn` therefore fails only a project that opted into `--error-on-warnings` in its own CI, which keeps the diagnostic
out of a developer's local loop while still gating the branch. The rule reports only; it carries no fixer.

## Known false negatives and bypasses

- A reference value held in a binding or a parameter, `const blank = {}; arr.fill(blank);` or `fill(template)`. A syntax
  pattern does not know whether the value is fresh.
- A call result, `fill(make())`. The pattern matches the literal shape only, and a call can return a primitive just as
  easily as a fresh object.
- The correct alternative, `Array.from({ length: size }, () => [])`, is not reported, and neither is any other per-slot
  factory form.
- Aliasing through another call: `arr.fill(someArray.slice())` copies once and is safe, `arr.fill(someArray)` reads a
  binding and is not matched.
- A frozen sentinel, `Object.freeze({})`: the rule has no type checker, so it is reported like any other object literal.
- A `fill` detached into a variable, `const setAll = values.fill; setAll([])`, and a computed member,
  `values["fill"]([])`, are not matched.

## How to enable it

```json
{
  "plugins": ["biome-quality/noArrayFillWithReferenceType"]
}
```

Install with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10,
the version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

- `evidence/no-array-fill-with-reference-type/probe.md`: the RED run, the built-in coverage probe, the GREEN spans and
  the exit-code pair.
- `evidence/no-array-fill-with-reference-type/fp-corpus.md`: the false-positive budget, with the ten classified hits.

## Related Biome rules

None. The parity row `unicorn/no-array-fill-with-reference-type` is a `gap` with no built-in rule or assist action
covering the form, and the re-check during implementation confirms it: with the plugin removed, Biome reports nothing on
either fixture.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied.
