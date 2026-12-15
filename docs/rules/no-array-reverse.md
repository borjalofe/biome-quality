# noArrayReverse

Reports a zero-argument `reverse()` call, which reorders the receiver and returns it instead of building a reversed
copy.

Parity: `unicorn/no-array-reverse`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule for the form.

## What it reports

A zero-argument call to a member named `reverse`, in statement or expression position:

- `queue.reverse();`
- `const descending = scores.reverse();`
- `return rows.reverse().slice(1);`
- `this.items.reverse()[0]`

The zero-argument arity is exact in this dialect, so `store.reverse(true)` is not matched. The pattern is one
member-call snippet with a metavariable receiver, so a standalone `reverse(rows)` and the prototype path
`Array.prototype.reverse.call(rows)` are not matched either. The span is the call expression, so the reported line is
the line the call starts on, including a call chained into a larger expression or a call inside a method body.

## Why `reverse()` aliases the caller's array and where the corruption surfaces

`reverse()` reorders the receiver in place and returns that same array. `const descending = scores.reverse();` reads
like a conversion and is not one: `descending` and `scores` are one object with two names, the caller's order is gone,
and every later write through either name is visible through the other. That is how a sorted list passed into a
formatter comes back reversed in the screen that renders it.

The statement form is worse to review, because `queue.reverse();` sits among lines that only read and looks like one of
them. A reversed copy has an unambiguous spelling, `toReversed()`, and a receiver that is knowingly private can say so
by copying first. The mutation reaches a value the caller still holds, so the defect corrupts data somewhere other
than the line that causes it and throws nowhere.

## Examples

```js
// Reported: the statement form reverses the caller's array in place.
queue.reverse();

// Reported: the call is written as though it returned a copy.
const descending = scores.reverse();

// Reported: the caller's array is returned reordered.
return entries.reverse();

// Reported: the call is chained, so the alias hides inside one expression.
return rows.reverse().slice(1);

// Reported: the same shape inside a method body.
return this.items.reverse()[0];

// Not reported: the non-mutating form this rule asks for.
return rows.toReversed();

// Not reported: a different mutating method is a different concept.
return [...rows].sort();

// Not reported: a call with an argument is outside the zero-argument shape.
return store.reverse(true);

// Not reported: the method reached through the prototype is not a member call on a value.
return Array.prototype.reverse.call(rows);

// Not reported: a standalone helper named reverse is not the method.
return reverse(rows);
```

The fixtures pin these shapes: `test/fixtures/no-array-reverse/positive.js` (five cases, 28 lines, diagnostics on lines
3, 9, 15, 20 and 26) and `test/fixtures/no-array-reverse/negative.js` (five cases, 24 lines, zero diagnostics).

## Severity and exit codes

Severity is `warn`. The mutation reaches a value the caller still holds, so the defect corrupts data somewhere other
than the line that causes it and throws nowhere, which justifies more than `info`; and a project that has not opted
into strict warnings is not broken by an existing call site, which is why it is not `error`.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 1 |
| `biome lint --error-on-warnings <file-with-no-hit>` | 0 |

That is the dev/prod cut described in `plan/00-discovery.md`: `warn` fails only a project that opted into
`--error-on-warnings` in its own CI.

## Forms it cannot resolve

- An optional call, `rows?.reverse()`. The pattern matches a plain member call and misses this form; it is a declared
  false negative, not a supported shape.
- A member reached through the prototype or applied indirectly: `Array.prototype.reverse.call(rows)`,
  `Reflect.apply(Array.prototype.reverse, rows, [])`, `const { reverse } = Array.prototype`.
- A receiver it cannot type. No type checker is available to the pattern, so a member named `reverse` on a receiver
  that is not an array is reported whether or not the receiver is one.
- Whether the receiver is a private copy. `[...rows].reverse()` is structurally the same call as `rows.reverse()`.

## Known false positives

Two classes are known and named concretely.

The first is a member named `reverse` on a receiver that is not an array: a user-defined method that returns a new
value, or an object whose `reverse` does the right thing on its own storage. `store.reverse()` in a class with its own
`reverse` is reported and is not an array call. The measured corpus of four pinned repositories contains no hit of this
class.

The second is softer: `[...rows].reverse()`, where the receiver is a private copy and the in-place mutation is
harmless. The hit is real for the pattern and debatable for the code.

The corpus measurement is 2 hits over 69 files and 7,864 lines, both in one file, 0.0290 per file and 0.2543 per 1,000
lines, 2 of 2 classified hits real; every hit is classified in `evidence/no-array-reverse/fp-corpus.md`. Because the
corpus supplies 2 hits, short of the 10 classifications the budget asks for, the rate is measured over every hit that
exists rather than over a hand-picked sample.

## What it does not catch

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- The sibling mutating methods: `sort()`, `splice()`, `fill()`, `copyWithin()`. They carry the same class of defect
  through separate patterns and, where they were measured, their own evidence and issues.
- A receiver that is known to be a fresh array at the call site, such as one built by `split()` or a spread. The
  pattern has no type or origin information, so the call is reported anyway and the hit is the debatable class above.
- An optional call, `rows?.reverse()`.
- The method reached indirectly: `Array.prototype.reverse.call(rows)`,
  `Reflect.apply(Array.prototype.reverse, rows, [])`, and a destructured `const { reverse } = Array.prototype`.
- A standalone function or an imported helper named `reverse`, and a member of an object whose own `reverse` is
  unrelated to arrays.
- Typed arrays and other array-like receivers, whose `reverse` also mutates in place. The rule reports the syntactic
  call, so a hit on a typed array is real by shape but the suggested `toReversed()` does not exist there.
- Whether in-place reversal was intended. That is a question about the receiver's ownership, which a syntax pattern
  cannot answer.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## How to enable it

```json
{
  "plugins": ["biome-quality/noArrayReverse"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it. Install with `npm i -D biome-quality` next to `@biomejs/biome`
2.6.10, the pinned version in `devDependencies`; other 2.x versions are untested in this release. Because the severity
is `warn`, a project that runs `biome lint --error-on-warnings` in its own CI will fail on a hit.

## Evidence

- `evidence/no-array-reverse-probe.txt`: the RED run of work unit 1, the `biome inspect plugins` inventory, and the
  positive and negative lint output with spans and exit codes.
- `evidence/no-array-reverse-builtin.txt`: `biome lint` on both case files with the plugin disabled, and
  `biome lint --profile-rules` over the positive fixture.
- `evidence/no-array-reverse/fp-corpus.md`: hits per file, hits per 1,000 lines, every classified hit with `path:line`,
  the real share against the 2-of-2 baseline, and the severity decision.

## Related Biome rules

None. The parity row records `gap`: no Biome 2.6.10 lint rule and no assist action carries the concept. The evidence
column of that row names a built-in rule id as the nearest match, whose own concept is a min/max search over array
methods, not a mutating call; `biome lint` on both case files with the plugin disabled reports nothing, and
`biome lint --profile-rules` over the positive fixture executes no rule that reports one of the five lines.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
