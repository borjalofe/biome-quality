# noEqualsInForTermination

Plugin rule key: `biome-quality/noEqualsInForTermination`. Source: `rules/no-equals-in-for-termination.grit`.
Parity: `sonarjs/no-equals-in-for-termination`. Shipped severity: `warn`.

## What it reports

A `for` statement whose termination condition compares an identifier counter for equality, when the update
expression changes that same counter. Two families:

- `!=` or `!==` with a step that is not a unit increment or decrement (`index += 2`, `cursor -= 3`);
- `==` or `===` with any increment or decrement update (`slot++`, `value -= 2`).

The counter must be a plain identifier and the update must mention that same counter, so
`for (let index = 0; index != limit; index++)` is exempt and `for (let index = 0; index != limit; other++)`
is not reported.

The diagnostic spans the termination condition, so the reported line is the `for` header line. Relational
terminations (`<`, `<=`, `>`, `>=`) are never reported.

## Why it matters

An equality termination is unsafe in two ways, and neither one raises an error at the failure point:

- a step that does not divide the bound skips it. `for (let index = 0; index != limit; index += 2)` never
  equals an odd `limit`, so the loop does not end: the process hangs, or the collected result grows until
  the heap dies.
- an equality termination that is false at entry makes the body never run. `for (let slot = 0; slot == 10;
  slot++)` returns an empty result instead of raising, and the caller cannot tell it apart from a legitimately
  empty one.

Both are invisible in review because the header reads as a normal loop.

## Examples

Reported, all five shapes of `test/fixtures/no-equals-in-for-termination/positive.js`:

```js
for (let index = 0; index != limit; index += 2) {} // line 4, odd limit is skipped
for (let cursor = start; cursor !== 0; cursor -= 3) {} // line 13, start not a multiple of 3 steps over 0
for (let slot = 0; slot == 10; slot++) {} // line 22, false at entry, the body never runs
for (let value = from; value === target; value -= 2) {} // line 31, same dead loop through strict equality
for (let index = 0; index != this.size; index += 2) {} // line 40, the same shape inside a method body
```

Not reported, the five shapes of `test/fixtures/no-equals-in-for-termination/negative.js`:

```js
for (let index = 0; index < limit; index += 2) {} // line 4, relational, the safe form
for (let index = 0; index != total; index++) {} // line 13, unit step between visible integers
for (store.index = 0; store.index != 10; store.index += 2) {} // line 21, member counter
while (index != total) {} // line 29, not a for header
for (let index = 0; index != counter.limit; index = next(index)) {} // line 37, no step to compare
```

`language js;` is set, so the rule applies to JavaScript sources. The fixtures hold what the rule does and
does not report; `npm run lint:fixture` fails if any of those five-to-five verdicts changes.

## Severity and exit codes

Shipped severity is `warn`. Both defects are silent at the failure point, and a `warn` keeps the rule out of
the way of a build that has not opted in. A project that runs `--error-on-warnings` in its own CI is the one
that fails, which is the dev/prod cut this rule serves.

| Command                          | `positive.js`                    | `negative.js` |
| -------------------------------- | -------------------------------- | ------------- |
| `biome lint`                     | exit 0, 5 warnings on lines 4, 13, 22, 31, 40 | exit 0, 0 diagnostics |
| `biome lint --error-on-warnings` | exit 1, the same 5 warnings       | exit 0        |

`npm run lint:fixture` asserts this matrix with the pinned Biome binary: the positive fixture must exit 1
under `--error-on-warnings`, the negative fixture must exit 0.

## Known false negatives and bypasses

Named, deliberate limits. Each one is a defect this rule does not catch, not an oversight:

- An assignment in the termination condition, `for (; index = 5; )` or `for (; index += 1; )`. That is a
  comparison written as an assignment, a different defect (`no-cond-assign` in the ESLint core concept). This
  rule matches equality operators only.
- A unit step whose direction does not match the bound, `for (let index = 0; index != -10; index++)`. The loop
  runs forever and is not reported, because comparing step direction with bound values needs value analysis the
  pattern does not do.
- A counter reassigned inside the loop body, which can leave the termination value unreachable.
- Member-expression counters (`store.index`) and computed counters.
- `for` statements with no init or no update, sequence-expression updates (`index++, other--`), `for..in`,
  `for..of`, `while` and `do..while`.
- Non-integer bounds and fractional steps, where equality is unlikely at any step.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

Two pattern-level limits, recorded because they change what a hit means:

- `==` and `!=` in a GritQL pattern do not match `===` and `!==`, so the two operator families are separate
  arms rather than one comparison.
- An update written as an assignment, `index = index + 1` or `index = next(index)`, matches neither family,
  because the update is matched by shape (`++`, `--`, `+= step`, `-= step`) and never evaluated. Under `!=`
  that is the safe unit form and costs nothing; under `==` it is a false negative.

## How to enable it

```json
{
  "plugins": ["biome-quality/noEqualsInForTermination"]
}
```

The entry is the manifest key after the package name. Install with `npm i -D biome-quality` next to
`@biomejs/biome` 2.6.10, the version the package is tested against. `npx biome inspect plugins` prints the
resolved rule before a lint run, which separates "the rule found nothing" from "the rule did not load".

The repository's own `biome.json` and the fixture config use exactly that form. On its own the rule is
unconfigured: there are no options, and the severity is fixed at `warn` in the plugin source.

## Evidence

- `test/rules/no-equals-in-for-termination.test.js`: 5 diagnostics on lines 4, 13, 22, 31 and 40 with exit 0
  under plain `biome lint`, 0 diagnostics on the negative fixture, and every diagnostic at severity `warn`.
- `test/fixtures/no-equals-in-for-termination/`: `positive.js`, `negative.js` and the fixture-local
  `biome.json` that enables `biome-quality/noEqualsInForTermination` and nothing else.
- `evidence/no-equals-in-for-termination/probe.md`: the RED run of work unit 1, the GREEN suite, the
  `npx biome inspect plugins` output, the positive and negative `biome lint` transcripts with exit codes, and
  `biome lint --profile-rules` showing that no built-in Biome rule reports line 4.
- `evidence/corpus.md` and `evidence/no-equals-in-for-termination/fp-corpus.md`: the false-positive budget, the
  pinned five-repository corpus and the measured 0 hits over 126 files and 29,067 lines, with the classified hits
  and the retained `warn` severity. `evidence/corpus-lines.py` reproduces the line counts.
- `npm test` and `npm run lint:fixture`, also run by CI on Node 22 (`.github/workflows/ci.yml`).

## Related Biome rules

None. The parity table row for this concept is `sonarjs/no-equals-in-for-termination` with verdict `gap`, and
Biome 2.6.10 links no rule id for it, so there is no built-in rule to defer to or to mirror. This is an
independent GritQL implementation of the concept.

## Licensing

The concept comes from the ESLint ecosystem rule `sonarjs/no-equals-in-for-termination`. No rule text, message
string or implementation was copied; the pattern is written against Biome's own GritQL dialect and the
diagnostic message is this repository's wording.
