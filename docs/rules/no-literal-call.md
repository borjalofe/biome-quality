# noLiteralCall

Parity: `sonarjs/no-literal-call`. Severity: `warn`. Manifest key: `noLiteralCall`.

## What it reports

One diagnostic per call expression whose callee is a literal. The span is the call expression, so the reported line is
the line that carries the call:

```js
return (5)(seed);
```

Five callee families are reported: a numeric literal, a string literal, a boolean literal, a null literal and a
template literal. Two spellings per family are accepted, because the callee node keeps its parentheses in its text:
`(5)(seed)` and `"s"(argument)` are both reported, and so are `("s")(argument)` and `((5))(seed)`.

A bare numeric callee, `5()`, is a parse error, so the parenthesized form is the only numeric shape that reaches this
rule.

## Why it matters

The expression always throws `TypeError: ... is not a function` the moment it runs. There is no configuration, no
input and no runtime state that makes it work: a literal is never callable, and a null callee throws one step earlier,
while the property read happens.

The usual cause is a typo that survived review: a callee name with one character replaced by a literal
(`(5)(seed)` for `f(seed)`), or a template string left where a handler belonged (`` `t`(name) ``). The defect is
invisible to a reader who is not looking for it, and it surfaces as a stack trace on the first execution path that
reaches the statement, after the type error has already aborted the operation. A rule that names the line before the
code runs is worth more than the stack trace that names it afterwards.

## Examples

Reported:

| Family | Code |
| --- | --- |
| numeric literal | `return (5)(seed);`, `return (1_000)(seed);`, `return (0xFF)(seed);` |
| string literal | `return "s"(argument);`, `return ("s")(argument);` |
| boolean literal | `return (true)(argument);`, `return (false)(argument);` |
| null literal | `return (null)(argument);` |
| template literal | ``return `t`(name);``, with substitutions and across lines |

Not reported, and each is pinned by `test/fixtures/no-literal-call/negative.js`:

| Shape | Code | Why it stays silent |
| --- | --- | --- |
| identifier callee | `return handler("input");` | the binding may hold a function |
| computed member callee | `return registry[key]();` | a table lookup |
| call result as callee | `return handler();` | a higher-order call |
| immediately invoked arrow | `return ((value) => value + 1)(seed);` | a function, not a literal |
| literal in member position | `const label = (5).toString();`, `return 0.5.toFixed(2);` | a method call on a primitive, which is correct |

The member case is why the callee text matters: `(5).toString()` reads `(5).toString` as a node, so it matches no
literal family and needs no guard of its own. The unparenthesized spelling is the trap: `0.5.toFixed(2)` reads
`0.5.toFixed`, and a numeric pattern that admits letters after a dot reads that as a number. The pattern in
`rules/no-literal-call.grit` separates the digits from the suffix for exactly this reason, and a corpus measurement
found the bug before release (`evidence/no-literal-call/fp-corpus.md`).

## Severity and exit codes

`warn`, with the correctness argument: the operation always throws, so this is a defect and not a style preference.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0 |
| `biome lint --error-on-warnings <file>` | 1 |

`warn` therefore fails only a project that opted into `--error-on-warnings` in its own CI, which is the dev/prod cut
this package documents in `plan/00-discovery.md`.

## Known false negatives and bypasses

Each is deliberate, not an oversight.

- A bare numeric literal callee, `5()`. The parser reports the syntax error before any rule runs.
- A literal passed to `Reflect.apply` or `Function.prototype.call`, `Reflect.apply(5, null, [])`. A different shape and
  a different concept.
- `new (5)()`, a construct expression over a literal. This rule matches call expressions; a constructor rule is a
  separate issue.
- A literal or member callee that a transpiler rewrites into a valid call, and any form reached only after a build step.
- A callee that is a `new` expression, a class expression, a function expression or a sequence expression.
- Shadowed or patched globals: the pattern reads syntax and does no binding resolution, so a polyfill that replaced a
  literal with a callable at runtime is not distinguished from a literal that was never callable.
- Type-aware questions: the pattern receives no type checker, so a callee whose static type is known to be a
  non-callable literal is reported on its syntax only.
- A parenthesized literal that is a TypeScript type assertion, `(<number>value)()`. The fixture set is JavaScript, so
  the parser does not offer those nodes there.

A literal callee inside a string that a code generator emits at runtime is not a hit at all: the parser never sees it.

## How to enable it

```json
{
  "plugins": ["biome-quality/noLiteralCall"]
}
```

Install with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10,
the version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

- `evidence/no-literal-call/probe.md`: the RED run, the plugin inventory, the positive and negative lint output with
  spans, the exit codes with and without `--error-on-warnings`, the `--profile-rules` output, and the exact config and
  manifest entries used.
- `evidence/no-literal-call/fp-corpus.md`: the corpus measurement, the hits per file and per 1,000 lines, the
  hand-classified hits and the keep, drop-to-`info` or exclude decision.
- `test/fixtures/no-literal-call/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/no-literal-call.test.js`: the four assertions.

## Related Biome rules

None. Biome 2.6.10 carries no lint rule and no assist action for this concept: the parity row
`sonarjs/no-literal-call` is `gap` with an empty evidence column, and a lint of the fixture with
`linter.rules.preset: "none"` and no plugin reports nothing at all.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied; the pattern and the message in `rules/no-literal-call.grit` are original to this package.
