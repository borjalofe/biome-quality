# noNonNullAssertedNullishCoalescing

Reports a TypeScript non-null assertion as the left operand of `??`, which removes the only case the operator handles.

Parity: `@typescript-eslint/no-non-null-asserted-nullish-coalescing`, verdict `gap` in `plan/parity-table.tsv`. Biome
2.6.10 ships no rule for the form; its closest id reports a non-null assertion paired with an optional chain, which is a
different shape.

## What it reports

A TypeScript non-null assertion that is the left operand of a nullish coalescing expression, `left! ?? right`. The
assertion may sit on an identifier (`input!`), a member expression (`this.label!`) or a call result
(`items.find(predicate)!`), in any expression position: return value, argument, assignment or class method.

The span is the assertion including its `!`, so the underlines on the fixtures cover `input!`, `value!`, `config!`,
`items.find((item) => item !== "")!` and `this.label!`, and nothing more.

## Why the two halves contradict each other

`left!` is a statement to the type checker that the value is never `null` and never `undefined`. `??` exists to handle
exactly those two values. Written together, the assertion deletes the only case the operator was written for:

- if the value can be nullish at run time, the assertion is false. TypeScript is told to treat a nullish value as
  present, so every consumer of the expression reads a property of `null` and the failure surfaces later, far from the
  line that caused it;
- if the value cannot be nullish, the right operand is dead code that the type checker, the review and the coverage
  report still count as live, and the next refactor has to guess which half was intended.

`!` is erased before the code runs, so the fallback still evaluates at run time. That is what makes the shape so easy to
miss: the code runs, the types check, and only one of the two halves is real. The severity section below records why a
rule with that argument still ships at `info`.

## Reported shapes next to accepted shapes

```ts
// Reported: the assertion denies the nullish case the operator handles.
return input! ?? "untitled";
return value! ?? 0;
return config! ?? defaultSettings;
return items.find((item) => item !== "")! ?? "none";
return this.label! ?? fallback;

// Accepted: no assertion, so the fallback stays live.
return input ?? "untitled";

// Accepted: an optional chain keeps the nullish case intact.
return input?.trim() ?? "untitled";

// Accepted: an assertion with no coalescing is a different review.
return input!.trim();

// Accepted: the assertion applies to the coalesced result, not to its left operand.
return (input ?? "untitled")!.toUpperCase();

// Accepted: the assertion is inside the left operand, so `??` guards the member read.
return input!.label ?? fallback;

// Accepted: the assertion is narrowed by a real guard and no `??` follows it.
if (input === null) {
  return "untitled";
}
return input!.trim();
```

The fixtures pin these shapes: `test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` (five cases,
diagnostics on lines 3, 7, 11, 15 and 22) and `test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts` (five
cases, zero diagnostics). The fixtures are `.ts`, the extension the harness lints for a rule that needs type syntax.

The harness parses and lints the fixture files; it does not compile them. Whether a checked build accepts a given
assertion depends on the installed TypeScript version, so this page records lint behaviour only.

## Severity and exit codes

Severity is `info`, below the `warn` the issue proposed. The corpus measurement decided it: 21 hits across 24,745 files
and 4,870,569 lines, all of them true positives of the pattern, but one file carries 4 of them
(`carbon-design-system/carbon-components-angular`, `src/modal/alert-modal.component.ts`, four
`inject(..., { optional: true })! ?? default` class fields). The budget in `plan/02-scope.md` sets 3 hits per file as
the ceiling and names that count, not the false-positive rate, as the trigger, so `warn` was above budget and the rule
ships at `info`. The measurement is in `evidence/no-non-null-asserted-nullish-coalescing/fp-corpus.md`.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 0, with the same 5 diagnostics |

`info` never changes an exit code, so the rule reports without gating a build. The fixture gate still covers it: the gate
stages every rule with `severity = "info"` promoted to `warn`, so the positive fixture is checked for exit 1 there.
Parentheses around the assertion do not hide it: `(input!) ?? fallback` reports the same span, because the
parenthesised expression and the assertion inside it are the same node for this pattern.

## Known false positives

No false positive was observed: all 21 corpus hits carry the contradiction the rule reports. The classes to watch are
the ones below, each of which would still be reported:

- **A leftover assertion after a narrowed signature.** The parameter was `T | null` and is now `T`, the `!` stayed, and
  the `??` documents behaviour for an untyped boundary such as a JSON payload or a config file. The shape is right and
  the intent is defensive: removing the `!` is the real fix, the fallback may well be needed at run time.
- **A boundary guard in code that parses untrusted input.** `payload! ?? emptyPayload` where the author wants the
  assertion for the type checker and a runtime fallback for a payload that can still be empty. Debatable: the assertion
  is what the rule says to drop, and dropping it is safe.
- **A generated or transpiled file**, where the assertion came from a macro expansion. Those are excluded from the
  measurement by the corpus file list rather than classified.

## What it does not catch

Each of these is deliberate.

- A type assertion instead of a non-null assertion: `(input as string) ?? "untitled"`. It removes the same nullish case,
  but it is a cast with its own conversion semantics and a different AST node, so it is a separate rule.
- An assertion inside the left operand: `input!.label ?? fallback`. The `??` guards the member read, not the asserted
  value, and the left operand is a member expression rather than an assertion.
- An assertion on the whole coalescing: `(input ?? fallback)!`, which asserts the result instead of denying the input.
- An optional chain paired with a non-null assertion, `value?.prop!` and `value!?.prop`, which the closest id in the
  parity row covers and this rule does not.
- Whether the asserted value is actually non-nullish at run time. That needs a type checker and, in the interesting
  cases, dataflow; a plugin receives neither.
- Definite-assignment assertions on declarations (`let cache!: Map<string, string>`) and parameter assertions in
  signatures, which have no coalescing operand.
- No autofix: this release ships diagnostics only, so a consumer removes the `!` by hand.

## How to enable it

```json
{
  "plugins": ["biome-quality/noNonNullAssertedNullishCoalescing"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it, which is what
`test/fixtures/no-non-null-asserted-nullish-coalescing/biome.json` does. The rule needs a `.ts`, `.tsx`, `.mts` or `.cts`
file; on plain JavaScript there is no assertion syntax to find.

## Evidence

- `evidence/no-non-null-asserted-nullish-coalescing/probe.md`: the RED run, the three candidate shapes measured side by
  side, the four accepted shapes and the measured spans.
- `evidence/no-non-null-asserted-nullish-coalescing/builtin-coverage.md`: `biome lint` on both fixtures with the plugin
  disabled, and the executed rule ids for the positive fixture.
- `evidence/no-non-null-asserted-nullish-coalescing/fp-corpus.md`: corpus shas, hits per file, hits per 1,000 lines, the
  classified hits and the severity decision.
- `evidence/corpus.md`: the repository list with pinned commit shas for the measurement.

## Related rules

None in this package. No rule here covers an assertion on the right side of an operator, an assertion inside a left
operand or an assertion applied to a whole expression; `noNewStatics` and `validParams` read call shapes, which is a
different question.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
