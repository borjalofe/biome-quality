---
key: no-non-null-asserted-nullish-coalescing
title: [UPDATE] Add noNonNullAssertedNullishCoalescing rule (parity: @typescript-eslint/no-non-null-asserted-nullish-coalescing)
labels: rule, parity
milestone: v1.1.0
---

# noNonNullAssertedNullishCoalescing

## Context

A non-null assertion on the left operand of `??` states that the operand is never `null` and never `undefined`. Those
are exactly the two values `??` exists to handle, so the assertion removes the only case the operator covers: the right
operand is dead for the type checker and for every reader, while the runtime still evaluates it whenever the operand is
nullish, because `!` is erased before the code runs. One of the two halves is therefore a mistake, and the code cannot
say which: either the fallback is unreachable or the annotation is false and a nullish value is already being treated
as present. Biome 2.6.10 reports nothing on this shape.

## Scope

Detects a TypeScript non-null assertion that is the left operand of a nullish coalescing expression, `left! ?? right`.
The assertion may sit on an identifier, on a member expression, or on a call result; the rule matches the assertion
itself, in any expression position (return, argument, assignment, class method).

- Reported: `input! ?? "untitled"`, `config! ?? defaultSettings`, `items.find(predicate)! ?? "none"`,
  `this.label! ?? fallback`.
- Not reported: `input ?? "untitled"` (no assertion), `input!.trim()` (assertion without coalescing),
  `input?.trim() ?? "untitled"` (optional chain, the form that keeps the fallback live),
  `(input ?? "untitled")!.toUpperCase()` (the assertion applies to the coalesced result, not to its left operand),
  and `input!.label ?? fallback` (the assertion is inside the left operand, not on it).

Target language: TypeScript. The fixtures use `.ts`, the extension the harness lints for every rule that needs type
syntax.

Severity `warn`, with the correctness argument: the two halves contradict each other, so at least one of them is wrong
in every hit. If the value can be nullish, the assertion denies it and consumers of the expression treat a nullish
value as present, which surfaces later as a property read on `null`. If it cannot, the fallback is dead code that the
type checker and the review still count as live, and the next refactor has to guess which half was intended. That holds
for every hit, which is the condition S3 sets for `warn`; the rule still ships `info` if the false-positive budget in
work unit 4 is exceeded.

## Cases

Fixture files live at
`test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` and
`test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return input! ?? "untitled";` | reports file line 3, span covers `input!` | the assertion says `input` is never nullish, so the fallback is dead by type |
| positive, file line 7 | `return value! ?? 0;` | reports file line 7, span covers `value!` | `value` is typed `number \| undefined`, which is the case `??` handles |
| positive, file line 11 | `return config! ?? defaultSettings;` | reports file line 11, span covers `config!` | the same contradiction on a member-free object operand |
| positive, file line 15 | `return items.find((item) => item !== "")! ?? "none";` | reports file line 15, span covers the assertion on the call result | the assertion is applied to a call result whose absence is what the fallback was written for |
| positive, file line 22 | `return this.label! ?? fallback;` | reports file line 22, span covers `this.label!` | the shape is not limited to top-level identifiers |
| negative, file line 3 | `return input ?? "untitled";` | no diagnostic | no assertion, so the fallback stays live |
| negative, file line 7 | `return input?.trim() ?? "untitled";` | no diagnostic | an optional chain keeps the nullish case intact |
| negative, file line 11 | `return input!.trim();` | no diagnostic | an assertion with no coalescing is a different review |
| negative, file line 15 | `return (input ?? "untitled")!.toUpperCase();` | no diagnostic | the assertion applies to the coalesced result, not to its left operand |
| negative, file line 22 | `return input!.trim();` after an explicit null check | no diagnostic | the assertion is narrowed by a real guard and no `??` follows it |

`test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` (24 lines, diagnostics on lines 3, 7, 11, 15 and
22):

```ts
// test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts
export function label(input: string | null): string {
  return input! ?? "untitled";
}

export function count(value: number | undefined): number {
  return value! ?? 0;
}

export function settings(config: { port: number } | undefined): { port: number } {
  return config! ?? defaultSettings;
}

export function first(items: string[]): string {
  return items.find((item) => item !== "")! ?? "none";
}

export class Snapshot {
  label: string | null = null;

  render(fallback: string): string {
    return this.label! ?? fallback;
  }
}
```

`test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts` (23 lines, zero diagnostics):

```ts
// test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts
export function label(input: string | null): string {
  return input ?? "untitled";
}

export function trimmed(input: string | null): string {
  return input?.trim() ?? "untitled";
}

export function announce(input: string | null): string {
  return input!.trim();
}

export function shout(input: string | null): string {
  return (input ?? "untitled")!.toUpperCase();
}

export function checked(input: string | null): string {
  if (input === null) {
    return "untitled";
  }
  return input!.trim();
}
```

Fixture note: the harness parses and lints the case files, it does not compile them. Whether a checked build accepts a
given assertion depends on the installed TypeScript version, so this issue records the lint behaviour only and the rule
page states the same limit.

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^@typescript-eslint/no-non-null-asserted-nullish-coalescing\t' plan/parity-table.tsv`: verdict
column `gap`, evidence column `none` with a single closest id named after it. That id reports a non-null assertion
paired with an optional chain, a different form from an assertion that is itself the left operand of `??`, and it does
not report any of the five case lines.

Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The verdict comes from matching the 1,231 ESLint rules by concept against
the 2.6.10 inventory measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript rule ids in the docs, and 13 assist `source` actions. No rule among those 882 ids covers a non-null
assertion on the left operand of a nullish coalescing expression.

The measurement is recorded rather than asserted: `biome lint` on both case files with this plugin disabled reports
nothing, and that transcript becomes `evidence/no-non-null-asserted-nullish-coalescing-builtin.txt` in work unit 1.
The same unit runs `npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids; if a
built-in already reports one of the five lines, that case moves to `## Out of scope` with the recorded output and the
move is posted as a comment on this issue.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED.

1. `test(no-non-null-asserted-nullish-coalescing): fixtures and failing rule test`. Adds `positive.ts`, `negative.ts`,
   the fixture-local `biome.json` that enables only this plugin key, and
   `test/rules/no-non-null-asserted-nullish-coalescing.test.js` with the four assertions. RED:
   `node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js` exits 1 with 0 passing, because
   `rules/no-non-null-asserted-nullish-coalescing.grit` does not exist and the positive fixture yields 0 diagnostics
   where 5 are expected. The probe matrix, including the assertion-on-result form and the assertion-inside-left-operand
   form that must not match, goes into `evidence/no-non-null-asserted-nullish-coalescing-probe.txt` here.
2. `feat(rules): noNonNullAssertedNullishCoalescing`. Adds `rules/no-non-null-asserted-nullish-coalescing.grit` with
   `language js;` and the TypeScript grammar available, one braced pattern binding the asserted expression and its
   coalescing right operand, and `register_diagnostic(span = $asserted, message = "...", severity = "warn")`; the
   manifest gains `{"noNonNullAssertedNullishCoalescing":
   "./rules/no-non-null-asserted-nullish-coalescing.grit"}`. GREEN: the focused file 4 of 4 passing,
   `npm run lint:fixture` exiting 0, and the exit-code pair below.
3. `docs(no-non-null-asserted-nullish-coalescing): rule page and README row`. Adds
   `docs/rules/no-non-null-asserted-nullish-coalescing.md`, the README row, and the `biome inspect plugins` transcript.
4. `test(no-non-null-asserted-nullish-coalescing): record the false-positive budget`. Adds
   `evidence/no-non-null-asserted-nullish-coalescing/fp-corpus.md` with corpus commits, per-file and per-1,000-line
   counts, the ten classified hits and the final severity decision. Exceeding the budget holds the rule at `info`,
   never at `warn`, or excludes it when most hits are debatable; either way the decision is a comment on this issue,
   not a rewritten body.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the fixture-local config that
enables only this plugin key and `"linter": {"rules": {"preset": "none"}}`.

- `npm test` exits 0 and prints `# pass 110` with `# fail 0`. The arithmetic is cumulative in file order: the closed
  v1.0.0 set leaves 54 passing assertions, and each rule issue adds four, so the fourteen rules from T13 through T26
  bring the suite to 54 plus 56.
- `node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js` exits 0 with `# pass 4`. The four
  assertions are: the positive fixture reports exactly 5 diagnostics; those 5 land on lines 3, 7, 11, 15 and 22; the
  negative fixture reports 0; every reported diagnostic carries severity `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` exits 1 with
  exactly 5 diagnostics on lines 3, 7, 11, 15 and 22. `warn` is the only shipped severity that fails this flag, so the
  exit code is the dev/prod cut rather than a default failure.
- `npx biome lint --reporter=json test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` exits 0 with
  exactly 5 diagnostics at those span lines, the measured `warn` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings
  test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts` exits 0 with 0 diagnostics.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code, the positive
  fixture exiting 1 inside the gate and the negative fixture exiting 0.
- `node --test test/manifest.test.js` exits 0 and `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry named in work unit 2.
- `npx biome inspect plugins` exits 0 and lists `noNonNullAssertedNullishCoalescing` as "listed directly".

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`, and measured in work unit 4.

Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this package's own source. The TypeScript ESM
library is the mandatory slot, because it is the only corpus repository where `!` appears in volume; the Node CLI is
the secondary slot. Repository URLs and pinned commit shas go into `evidence/corpus.md` before the measurement runs.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds: more than 3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded, or held at `info`
when the hits are real but not defects. It is never shipped at `warn` after exceeding the budget.

Known false-positive classes, named concretely:

- A leftover assertion after a signature narrowed from `T | null` to `T`, where the `??` documents behaviour for an
  untyped boundary (a JSON payload, a config file). The shape is right, the intent is defensive, and removing `!` is
  the real fix; that still counts as a hit, and this class is why the rule can drop to `info`.
- A boundary guard in code that parses untrusted input, `payload! ?? emptyPayload`, where the author wants both the
  assertion for the type checker and a runtime fallback. Debatable, since the assertion is what the rule says to drop.
- A generated or transpiled file where the assertion came from a macro expansion; those are excluded from the corpus by
  the file list rather than classified.

Expected classification classes: a genuine contradiction (true positive), a defensive double guard (debatable), and the
leftover-assertion refactor (false positive by intent).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noNonNullAssertedNullishCoalescing"]
}
```

The `plugins` entry is the manifest key after the package name. The fixtures add
`"linter": {"rules": {"preset": "none"}}` next to it so only this rule reports on them. Install with
`npm i -D biome-quality` next to `@biomejs/biome` 2.6.10, the pinned version; other 2.x versions are untested in this
release. A project that opts into `--error-on-warnings` in its own CI is the one this `warn` gates.

## Evidence

- `test/fixtures/no-non-null-asserted-nullish-coalescing/`: `positive.ts`, `negative.ts` and the fixture-local
  `biome.json` that enables `biome-quality/noNonNullAssertedNullishCoalescing` and nothing else.
- `test/rules/no-non-null-asserted-nullish-coalescing.test.js`: the four assertions listed under Acceptance.
- `evidence/no-non-null-asserted-nullish-coalescing-probe.txt`: the RED run output and the probe matrix, with the two
  non-matching forms measured separately.
- `evidence/no-non-null-asserted-nullish-coalescing-builtin.txt`: `biome lint` output on both case files with the
  plugin disabled, plus `biome lint --profile-rules` over the positive fixture.
- `evidence/no-non-null-asserted-nullish-coalescing-profile.txt`: the `npx biome inspect plugins` output containing the
  direct listing.
- `evidence/no-non-null-asserted-nullish-coalescing/fp-corpus.md`: corpus shas, counts per file and per 1,000 lines,
  the ten classified hits and the severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

README row, appended to the table created by the first v1.0.0 issue:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noNonNullAssertedNullishCoalescing` | `@typescript-eslint/no-non-null-asserted-nullish-coalescing` | `warn` | A non-null assertion as the left operand of `??`, which removes the only case the operator handles. |

`docs/rules/no-non-null-asserted-nullish-coalescing.md`, sections in this order: what it reports; why the two halves
contradict each other and why one of them is always wrong; the reported shapes next to the accepted shapes
(`input ?? x`, `input?.trim() ?? x`, `(input ?? x)!`, `input!.trim()`); severity `warn` and the exit-code matrix; the
limit that the harness lints and does not compile; known false positives (the list above); what it does not catch (the
`## Out of scope` list); how to enable it; evidence links; related rules (none in this package covers assertions on the
right side or inside the operand); licensing note (concept reused from the ESLint ecosystem documentation, no rule
text, message string or implementation copied).

## Out of scope

- A type assertion instead of a non-null assertion: `(input as string) ?? "untitled"`. It removes the same nullish
  case, but it is a cast with its own conversion semantics and a different AST node, so it is a separate rule.
- An assertion inside the left operand: `input!.label ?? fallback`. The `??` then guards the member read, not the
  asserted value.
- An assertion on the whole coalescing: `(input ?? fallback)!`, which asserts the result instead of denying the input.
- An optional chain paired with a non-null assertion (`value?.prop!`, `value!?.prop`), which the closest id in the
  parity row covers and this rule does not.
- Whether the asserted value is actually non-nullish at runtime. That needs a type checker and, in the interesting
  cases, dataflow; a GritQL plugin receives neither.
- Definite-assignment assertions on declarations (`let cache!: Map<string, string>`) and parameter assertions in
  signatures, which have no coalescing operand.

## Trace

Trace JSON, per S10:

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-non-null-asserted-nullish-coalescing"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` here and in the trace file until then.
The trace file is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-non-null-asserted-nullish-coalescing`, and the pull request body carries `Closes #<n>` with the default
branch as base. Tracker writes happen only through the publisher script, never from this document.
