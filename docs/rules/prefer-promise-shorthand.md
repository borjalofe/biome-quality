# preferPromiseShorthand

Plugin rule key: `biome-quality/preferPromiseShorthand`. Source: `rules/prefer-promise-shorthand.grit`.
Parity: `sonarjs/prefer-promise-shorthand`. Shipped severity: `info`.

## What it reports

A `new Promise(executor)` whose executor is written inline and does nothing except forward one
value: the body is exactly one statement, and that statement calls one of the executor's own
parameter names with exactly one argument.

```js
new Promise((resolve) => resolve(value));            // reported
new Promise((resolve) => { resolve(value); });        // reported
new Promise((resolve) => { resolve(compute(x)); });   // reported
new Promise((done) => done(value));                   // reported: the name is irrelevant
new Promise((resolve, reject) => { reject(error); }); // reported: second parameter
new Promise(function (resolve) { resolve(42); });     // reported: function expression
```

The parameter name carries no meaning to the rule: `resolve`, `reject`, `done` and `next` all count,
and the forwarded call may name either parameter of a two-parameter executor. The diagnostic spans
the `new Promise` expression, so the reported line is the line that starts it.

Five shapes are not reported, and each one is a case of the executor carrying a decision or of the
call not being a forwarding call:

```js
new Promise((resolve) => resolve());        // no argument to forward
new Promise((resolve) => resolve(1, 2));    // two arguments: not a single value
new Promise((resolve) => finish(value));    // callee is not a parameter of this executor
new Promise((resolve) => {                  // two statements: a setup step and a call
  const value = compute();
  resolve(value);
});
new Promise(executor);                      // the executor is passed in, not written inline
```

## Why it matters

`new Promise((resolve) => resolve(value))` builds an executor that decides nothing: it receives a
value and hands it straight back. `Promise.resolve(value)` says the same thing as one expression,
and `Promise.reject(error)` covers the rejection branch.

The per-site cost is small and it grows with the count. Every forwarding executor is a function
frame a reader has to open to find out that there is no decision inside it, it hides which parameter
carries the outcome, and it makes the trivial case look structurally like the case where the
executor actually does something. Review is where this costs the most: a forwarding executor and a
real one are indistinguishable in a diff hunk until the body is read.

## Examples

Reported, from `test/fixtures/prefer-promise-shorthand/positive.js`:

```js
return new Promise((resolve) => resolve(store.get(key))); // line 3, concise arrow
return new Promise((resolve) => {                        // line 8, block arrow
  resolve(api.profile(id));
});
return new Promise((resolve, reject) => {                // line 15, second parameter
  reject(new Error("invalid document"));
});
return new Promise(function (resolve) {                  // line 22, function expression
  resolve(42);
});
```

Rewritten as the shorthand:

```js
return Promise.resolve(store.get(key));
return Promise.resolve(api.profile(id));
return Promise.reject(new Error("invalid document"));
return Promise.resolve(42);
```

One behavior difference is worth naming before a rewrite: `Promise.resolve(existing)` returns the
same promise instance, while `new Promise((resolve) => resolve(existing))` creates a new promise
that adopts it. Both settle with the same value for any consumer that awaits them; code that
compares promise identity would see the difference. The rule ships at `info` and offers no autofix
for that reason.

## Severity and exit codes

Shipped severity is `info`. The change is a readability rewrite with no behavior change for an
awaiting consumer, so it never fails a build: `info` does not set a failure exit code, not even
under `--error-on-warnings`.

| Command                                         | `positive.js`                     | `negative.js` |
| ----------------------------------------------- | --------------------------------- | ------------- |
| `biome lint`                                    | exit 0, 4 infos on lines 3, 8, 15, 22 | exit 0, 0 diagnostics |
| `biome lint --error-on-warnings`                | exit 0, the same 4 infos          | exit 0 |

`npm run lint:fixture` still gates the rule. The fixture gate copies the rule into a throwaway
package with `severity="info"` promoted to `severity="warn"`, then lints the positive fixture with
`--error-on-warnings` and requires exit 1, so a rule that ships at `info` is not left ungated.

## Known false negatives and bypasses

Named, deliberate limits. Each one is a site this rule does not report, not an oversight:

- A forwarding call with five or more arguments. The dialect treats a single metavariable in
  argument position as a wildcard over the whole argument list, so the rule excludes calls with two,
  three and four arguments by pattern and a wider call still matches. This is the rule's only known
  false positive.
- A block body written without a trailing semicolon, `new Promise((resolve) => { resolve(1) })`.
  The single-statement check reads the executor's text and looks for exactly one statement
  separator.
- A forwarded value whose own text contains a semicolon, `resolve(take("a;b"))`, for the same
  reason.
- A block arrow or function expression whose parameter list text contains a closing parenthesis,
  `(resolve = fallback()) => { resolve(one); }`, or a destructured parameter. GritQL cannot match a
  call pattern inside a block body in this dialect, so those two branches identify the executor by
  its text; the concise arrow form with the same parameter list is reported.
- An executor whose body is a conditional or an expression that is not a call
  (`(resolve) => ok ? resolve(a) : reject(b)`).
- Member-expression and computed parameters, and defaults that rename the forwarded callee.
- A shadowed or patched `Promise`, a `Promise` subclass, and an executor received as an argument or
  defined elsewhere. The rule matches the written shape `new Promise(...)` and evaluates nothing.
- Dataflow of any kind: it does not check that the forwarded value is the only value the executor
  ever produces, beyond the single-statement requirement.

Two pattern-level notes, recorded because they change what a hit means:

- `$params <: contains $callee` is what ties the call to this executor: rename either side and the
  site stops being reported, which is the price of matching identity without dataflow.
- A concise arrow body binds to the call node itself and needs no text check, so a value with an
  unbalanced-looking text such as `resolve(a ? b : c)` is still reported there.

## How to enable it

```json
{
  "plugins": ["biome-quality/preferPromiseShorthand"]
}
```

The entry is the manifest key after the package name. Install with `npm i -D biome-quality` next to
`@biomejs/biome` 2.6.10, the version the package is tested against. `npx biome inspect plugins`
prints the resolved rule before a lint run, which separates "the rule found nothing" from "the rule
did not load".

The repository's own `biome.json` and the fixture config use exactly that form. The rule is
unconfigured: there are no options, and the severity is fixed at `info` in the plugin source.

## Evidence

- `test/rules/prefer-promise-shorthand.test.js`: 4 diagnostics on lines 3, 8, 15 and 22 with exit 0
  under plain `biome lint`, 0 diagnostics on the negative fixture, and every diagnostic at severity
  `info`.
- `test/fixtures/prefer-promise-shorthand/`: `positive.js`, `negative.js` and the fixture-local
  `biome.json` that enables `biome-quality/preferPromiseShorthand` and nothing else.
- `evidence/prefer-promise-shorthand/probe.md`: the RED run of work unit 1, the GREEN suite, the
  `npx biome inspect plugins` output, the positive and negative `biome lint` transcripts with exit
  codes, and the dialect probes that fixed the rule's shape.
- `evidence/corpus.md` and `evidence/prefer-promise-shorthand/fp-corpus.md`: the false-positive
  budget, the pinned five-repository corpus, this package's own source, and the measured hits with
  their classification. `evidence/corpus-lines.py` reproduces the line counts.
- `npm test` and `npm run lint:fixture`, also run by CI on Node 22 (`.github/workflows/ci.yml`).

## Related Biome rules

None. The parity table row for this concept is `sonarjs/prefer-promise-shorthand` with verdict
`gap`, and Biome 2.6.10 has no rule that reports a forwarding executor: linting the positive fixture
with the built-in `recommended` and `all` presets reports the unused parameters, the function
expression that could be an arrow and the magic number, and nothing on the `new Promise` lines. This
is an independent GritQL implementation of the concept.

## Licensing

The concept comes from the ESLint ecosystem rule `sonarjs/prefer-promise-shorthand`. No rule text,
message string or implementation was copied; the pattern is written against Biome's own GritQL
dialect and the diagnostic message is this repository's wording.
