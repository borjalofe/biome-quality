# noNewStatics

Reports a `new` expression whose callee is a `Promise` static, which is not a constructor and throws.

Parity: `promise/no-new-statics`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule for the form.

## What it reports

A `new` expression whose callee is a member of the `Promise` identifier, where the member is one of `resolve`,
`reject`, `all`, `allSettled`, `race`, `any` or `withResolvers`. The span is the whole `new` expression, so the reported
line is the line that carries it.

The property name is matched by a full-match regex over the member name, so the seven statics are one branch and a new
static in the language is a change to the rule rather than a silent miss. The receiver is the literal `Promise`
identifier: the rule does no binding resolution, so a local binding with that name looks the same to it, and a subclass
or a differently named promise library is invisible.

## Why it matters

`new Promise.resolve(value)` reads as if it wraps the value in a promise. It does not. Every static on the object is an
ordinary function, not a constructor, so the engine throws

```text
TypeError: Promise.resolve is not a constructor
```

before any promise exists. The failure surfaces as a thrown exception at the call site instead of as a rejected promise
the surrounding error handling was written to catch, so the two things the line claims to do, wrap the value and report
failures through the promise, both do not happen.

The mistake is one keyword. Editing a constructor call into a static call leaves `new` in place while nothing else on the
line changes, which is why it survives review: the line has the shape of promise code and the name of a promise method.

## Examples

```js
// Reported: the resolve static is not a constructor.
return new Promise.resolve(value);

// Reported: the same defect on every collection static.
return new Promise.all(tasks);
return new Promise.allSettled(tasks);
return new Promise.race(handlers);

// Reported: the rejection static, and the newer withResolvers.
return new Promise.reject(error);
return new Promise.withResolvers();

// Not reported: the real constructor takes an executor.
return new Promise((resolve) => resolve(run()));

// Not reported: the static called without new is the correct form.
return Promise.resolve(value);

// Not reported: a static on another class is constructible.
return new Custom.all(items);

// Not reported: a built-in constructor that is not a promise static.
return new Map(entries);
return new AggregateError(errors, "several failures");
```

The fixtures pin these shapes: `test/fixtures/no-new-statics/positive.js` (five cases, diagnostics on lines 3, 8, 13, 18
and 23) and `test/fixtures/no-new-statics/negative.js` (five cases, zero diagnostics).

## Severity and exit codes

Severity is `info`. The expression throws when the receiver is the global `Promise`, which is the shape the rule names;
it is `info` because the pattern cannot tell the global object from a project that binds a promise library to that same
name, and the corpus finds that second case in a majority of the codebases the form appears in
(`evidence/no-new-statics/fp-corpus.md`: 71 of 78 hits have a shadowed receiver). An advisory diagnostic keeps the
finding visible without failing a build over code that runs.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 0 |

An `info` diagnostic never changes an exit code, in either mode. The severity was declared `warn` before the
measurement and dropped to `info` when the budget was exceeded, which is the path S7 of the issue describes; the
measured numbers are in the evidence file.

## Known false negatives and bypasses

Each of these is deliberate.

- A static reached through another receiver, `new PromiseLib.resolve(value)`, and a subclass, `new Task.all(items)`.
  The pattern names the `Promise` identifier.
- A computed member, `new Promise["resolve"](value)`, which is a different callee node kind.
- A destructured static, `const { resolve } = Promise` followed by `new resolve(value)`, which needs binding resolution.
- TypeScript generic arguments on the static, `new Promise.all<void>(tasks)`, which the JavaScript fixture set does not
  parse.
- A static list that grows with a new ECMAScript feature. The rule names the seven statics that exist in the target
  release.
- Shadowing and polyfills. A local `Promise` whose statics are constructible, and a polyfill that replaced the statics
  with constructible functions, are reported as if they were the real object. The first is a false positive, the second
  is debatable: the call runs, and only the intent argument is left.
- `new` on the result of a call, `new (Promise.resolve(value))()`, which is a nested construct expression over a call.
- No autofix: this release ships diagnostics only, so a consumer removes the keyword by hand.

## How to enable it

```json
{
  "plugins": ["biome-quality/noNewStatics"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it.

## Evidence

- `evidence/no-new-statics/probe.md`: the RED run, the shape probe, the plugin inventory, the spans, the exit codes with
  and without `--error-on-warnings`, and the engine error text recorded from Node 22.
- `evidence/no-new-statics/fp-corpus.md`: hits per file, hits per 1,000 lines, the classified hits with `path:line`, and
  the severity decision.

## Related Biome rules

None. The parity row records `gap`: no Biome 2.6.10 lint rule and no assist action carries the concept, and no built-in
rule reports on the fixtures with `preset: "none"`.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
