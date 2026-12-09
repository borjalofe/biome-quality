---
key: prefer-number-coercion
title: [UPDATE] Add preferNumberCoercion rule (parity: unicorn/prefer-number-coercion)
labels: rule, parity
milestone: v1.2.0
---

# preferNumberCoercion

## Context

`parseInt(value, 10)` and `parseFloat(value)` do not convert the whole string. They read the longest numeric prefix and
return it, so `parseFloat("1.5px")` is `1.5`, `parseInt("4:3", 10)` is `4`, and a leading-dot token such as `.5` is
read as `0.5` while the rest of the string is discarded. `parseInt` also converts its argument to a string first, so
`parseInt(1e21, 10)` reads `"1e+21"` and returns `1`. None of these throw: a truncated price, port or id travels on as
a plausible value, and the reader of the call site cannot tell whether the prefix behavior was intended. `Number(value)`
has one rule, the whole string must be numeric or the result is `NaN`, which the caller can test. The third spelling of
the same habit, `new Number(value)`, is worse in a different way: it returns a wrapper object, always truthy, which is a
separate hazard and not this rule's shape. Biome 2.6.10 reports nothing at any of these call sites.

## Scope

Detects four call shapes, which are the four the corpus measurement in `plan/evidence/prefer-number-coercion.md`
covered:

- `parseInt(value, 10)` and `Number.parseInt(value, 10)`, where the radix is the literal `10`;
- `parseFloat(value)` and `Number.parseFloat(value)`, with one argument.

The diagnostic span is the call expression, so the reported line is the line the call starts on, including calls nested
inside a larger expression or a method body.

Not detected, by construction: a radix that is not the literal `10` (`parseInt(value, 16)`, `parseInt(value, 2)`), a
radix held in a constant or a variable (the engine cannot resolve it), `parseInt(value)` with no radix argument, a
reference to either function that is not a call (`const parse = parseFloat`), and `new Number(value)`, whose wrapper
object is a separate concept rather than a coercion call.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `warn`, with the correctness argument: the truncation is silent and produces a value that looks right, so it
reaches stored data instead of failing at the boundary. Under the severity matrix in `plan/00-discovery.md` a `warn`
exits 0 alone and 1 under `--error-on-warnings`, which fails only a project that opted into that flag in its own CI.

## Cases

Fixture files live at `test/fixtures/prefer-number-coercion/positive.js` and
`test/fixtures/prefer-number-coercion/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `const quantity = parseInt(field.value, 10);` | reports line 3 | a field value with a trailing unit is truncated to its digits |
| positive, file line 9 | `return Number.parseInt(settings.port, 10);` | reports line 9 | the namespace spelling is the same prefix parse |
| positive, file line 14 | `const price = parseFloat(raw);` | reports line 14 | `parseFloat` keeps the leading number and drops the rest |
| positive, file line 20 | `return Number.parseFloat(entry.ratio);` | reports line 20 | a ratio of `"0.5 of 1"` converts as `0.5` with no signal |
| positive, file line 26 | `const unit = Number.parseInt(line.units, 10);` | reports line 26 | the shape is not limited to top-level functions |
| negative, file line 3 | `return Number(field.value);` | no diagnostic | the whole-value conversion the rule asks for |
| negative, file line 8 | `return parseInt(raw, 16);` | no diagnostic | a hexadecimal radix is a different conversion |
| negative, file line 13 | `return parseInt(raw);` | no diagnostic | no radix argument, outside this shape and a different defect |
| negative, file line 17 | `export const parseDecimal = parseFloat;` | no diagnostic | a function used as a value is not a call |
| negative, file line 22 | `return parseInt(raw, DECIMAL);` | no diagnostic | a radix held in a constant is not resolved, a declared false negative |

`test/fixtures/prefer-number-coercion/positive.js` (29 lines, diagnostics on lines 3, 9, 14, 20, 26):

```js
// Case 1: a decimal radix is written out, and the parse still stops early.
export function quantityOf(field) {
  const quantity = parseInt(field.value, 10);
  return quantity * 2;
}

// Case 2: the same call reached through the Number namespace.
export function portOf(settings) {
  return Number.parseInt(settings.port, 10);
}

// Case 3: a decimal parse that keeps whatever followed the number.
export function priceOf(raw) {
  const price = parseFloat(raw);
  return Math.round(price * 100);
}

// Case 4: the namespace form of the decimal parse.
export function ratioOf(entry) {
  return Number.parseFloat(entry.ratio);
}

// Case 5: the same shape inside a method body.
export class Cart {
  total(line) {
    const unit = Number.parseInt(line.units, 10);
    return unit * line.price;
  }
}
```

`test/fixtures/prefer-number-coercion/negative.js` (23 lines, zero diagnostics):

```js
// The whole-value conversion this rule asks for.
export function countOf(field) {
  return Number(field.value);
}

// A hexadecimal radix is a different conversion and is not matched.
export function colorOf(raw) {
  return parseInt(raw, 16);
}

// No radix argument: outside the measured shape, and a different defect.
export function legacyOf(raw) {
  return parseInt(raw);
}

// The function used as a value, without a call.
export const parseDecimal = parseFloat;

// A radix held in a constant: the pattern cannot resolve it.
const DECIMAL = 10;
export function fromConstant(raw) {
  return parseInt(raw, DECIMAL);
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^unicorn/prefer-number-coercion\t' plan/parity-table.tsv`: the verdict column is `gap`. Per
`plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The evidence column of that row names a built-in rule id as the nearest
match; that id's own concept is a numeric literal shape and it inspects no call, so it does not carry this form and is
not a parity row for it. The verdict comes from matching the 1,231 ESLint rules by concept against the 2.6.10
inventory measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript rule ids in the docs, and 13 assist `source` actions. No rule among those 882 ids covers the call shape of
a base-10 parse or a decimal parse.

The measurement is recorded rather than asserted: `biome lint` on both case files with this plugin disabled reports
nothing, and that transcript becomes `evidence/prefer-number-coercion-builtin.txt` in work unit 1. The same unit runs
`npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids; if a built-in already
reports one of the five lines, that case moves to `## Out of scope` with the recorded output and the move is posted as
a comment on this issue.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED. The package harness, the fixture gate and the
CI workflow already exist from the first v1.0.0 issue, so no unit here touches them.

1. `test(prefer-number-coercion): fixtures and failing rule test`. Adds both fixtures, the fixture-local `biome.json`
   that enables only `biome-quality/preferNumberCoercion` next to `"linter": {"rules": {"preset": "none"}}`, and
   `test/rules/prefer-number-coercion.test.js` with the four assertions. RED:
   `node --test test/rules/prefer-number-coercion.test.js` exits 1 with 0 passing, because
   `rules/prefer-number-coercion.grit` does not exist yet and the positive fixture yields 0 diagnostics where 5 are
   expected. Risk line, high: the first rule in this release that rewrites a call whose prefix behavior real code
   relies on, so the false-positive record below is the admission argument and the fixture pair must show both sides
   before the pattern exists.
2. `feat(rules): preferNumberCoercion`. Adds `rules/prefer-number-coercion.grit` with a `language js;` head, one
   pattern per callee name, the radix pinned to the literal `10` for the two integer forms, and
   `register_diagnostic(span = $call, message = "...", severity = "warn")`; `biome-manifest.json` gains
   `{"preferNumberCoercion": "./rules/prefer-number-coercion.grit"}`. GREEN: the focused file 4 of 4 passing,
   `npm run lint:fixture` exiting 0, and the exit codes below.
3. `docs(prefer-number-coercion): rule page and README row`. Adds `docs/rules/prefer-number-coercion.md`, the README
   row, and the `biome inspect plugins` transcript.
4. `test(prefer-number-coercion): record the false-positive budget`. Adds
   `evidence/prefer-number-coercion/fp-corpus.md` with the corpus commits, the per-file and per-1,000-line counts,
   every classified hit and the final severity decision, and re-runs the measurement against the shipped pattern. A
   change that exceeds the budget below excludes the rule or holds it at `info`, and that decision is a comment on
   this issue, never a rewritten body.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the fixture-local config that
enables only this plugin key and `"linter": {"rules": {"preset": "none"}}`.

- `npm test` exits 0 and prints `# pass 118` with `# fail 0`. The arithmetic is cumulative in file order: the closed
  v1.1.0 set leaves 114 passing assertions, and this issue adds four, so 114 plus 4.
- `node --test test/rules/prefer-number-coercion.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 5 diagnostics; those 5 land on lines 3, 9, 14, 20 and 26; the negative fixture
  reports 0; every reported diagnostic carries severity `warn`.
- `npx biome lint --error-on-warnings test/fixtures/prefer-number-coercion/positive.js` exits 1 and reports exactly 5
  diagnostics whose `location.span` lines are 3, 9, 14, 20 and 26.
- `npx biome lint test/fixtures/prefer-number-coercion/positive.js` exits 0 and reports the same 5 diagnostics, the
  measured `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/prefer-number-coercion/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0; `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry added in work unit 2.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code; the gate
  lints the positive fixture expecting exit 1 under `--error-on-warnings` and the negative fixture expecting exit 0,
  using a severity-promoted copy of each rule file built in a system temp directory that is removed when the gate
  ends.
- `npx biome inspect plugins` exits 0 and lists `preferNumberCoercion` as "listed directly".

## False-positive budget

The baseline is measured, not planned. On the corpus of four pinned repositories named under `## Evidence`,
`preferNumberCoercion` produced 8 hits over 69 files: 5 files with a hit, 0.1159 hits per file, and 8 hits over 7,864
lines, 1.0173 per 1,000 lines. All 8 hits are classified in `plan/evidence/prefer-number-coercion.md`: 7 real, 1 false
positive, 0 debatable, a real share of 7 of 8. That is the record this rule ships with. The corpus supplies 8 hits, two
short of the ten classifications the third threshold asks for, so the rate is measured over every hit that exists
rather than over a hand-picked sample.

The one known false positive, quoted from the measurement: `Number.parseInt("4:3")` style input, where the parse stops
before the unexpected character. The receiver is a composite SGR parameter and only its leading component identifies
the style, so `4` is the answer the code needs and `Number("4:3")` is `NaN`. A purely syntactic pattern cannot decide
whether the numeric value of a receiver is only the prefix of a larger token.

The budget a future change must respect, with the same three thresholds from `plan/02-scope.md`:

- no worse than the observed rate: 7 of 8 classified hits real, and every later measurement reports its own real share
  against this baseline rather than against a smaller sample;
- at most 3 hits per file and at most 5 hits per 1,000 lines;
- at least 7 of the 10 classified hits real.

Consequence of exceeding it: the rule is excluded, or held at `info`; it never ships at `warn`. The decision, with the
measured numbers, is posted as a comment on this issue and mirrored in
`evidence/prefer-number-coercion/fp-corpus.md`.

Expected classification classes for a future change: a whole-value conversion of a route parameter or a config string
(true positive), a prefix parse of a composite code, a date or a version (false positive, the class above), and a
receiver that is already a number (`parseInt(1e21, 10)`, true positive with a truncated magnitude).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/preferNumberCoercion"]
}
```

The `plugins` entry is the manifest key after the package name. The fixtures add
`"linter": {"rules": {"preset": "none"}}` next to it so only this rule reports on them. Install with
`npm i -D biome-quality` next to `@biomejs/biome` 2.6.10, the pinned version in `devDependencies`; other 2.x versions
are untested in this release. Because the severity is `warn`, a project that runs `biome lint --error-on-warnings` in
its own CI will fail on a hit.

## Evidence

Observed on the corpus of four pinned repositories, `expressjs/express`, `chalk/chalk`, `sindresorhus/p-limit` and
`sindresorhus/slugify`, cloned at a pinned commit each: 8 hits, 5 files with a hit, 69 files and 7,864 lines linted,
0.1159 hits per file, 1.0173 hits per 1,000 lines, 7 of 8 classified hits real. The pinned commit shas, the exclusion
rules that produce the 69-file set, the commands and the raw per-file counts are in
`plan/evidence/prefer-number-coercion.md` and `plan/evidence/corpus.md`; they are not restated here.

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/prefer-number-coercion/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that enables
  `biome-quality/preferNumberCoercion` and nothing else.
- `test/rules/prefer-number-coercion.test.js`: the four assertions listed under Acceptance.
- `evidence/prefer-number-coercion-probe.txt`: the RED run output of work unit 1, the `biome inspect plugins` output,
  and the positive and negative lint output with spans and exit codes.
- `evidence/prefer-number-coercion-builtin.txt`: `biome lint` output on both case files with the plugin disabled, plus
  `biome lint --profile-rules` over the positive fixture.
- `evidence/prefer-number-coercion/fp-corpus.md`: the re-measured counts per file and per 1,000 lines, every classified
  hit with `path:line`, the real share against the 7-of-8 baseline, and the severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

README row, appended to the existing rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `preferNumberCoercion` | `unicorn/prefer-number-coercion` | `warn` | A base-10 `parseInt` or a `parseFloat` call where `Number()` states the whole-value conversion. |

`docs/rules/prefer-number-coercion.md`, sections in this order: what it reports; why the prefix parse and the
whole-value conversion differ on real input (`"1.5px"`, `"4:3"`, `parseInt(1e21, 10)`); examples, the positive and
negative fixture shapes; severity `warn` and the exit-code matrix that the dev/prod cut relies on; the forms it cannot
resolve (a radix from a constant, `parseInt` with no radix, `new Number`); known false positives, the composite-code
receiver in full; what it does not catch, the `## Out of scope` list; how to enable it; evidence links; the parity row
`gap` and that no built-in rule inspects the call; licensing note (concept reused from the ESLint ecosystem
documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A radix held in a constant or read from a variable: `parseInt(raw, DECIMAL)`, `parseInt(raw, config.radix)`. The
  engine cannot resolve the value, so the call is not matched at all rather than matched on the wrong assumption.
- A radix that is not `10`: `parseInt(raw, 16)`, `parseInt(raw, 2)`, `parseInt(raw, 8)`. Those convert a binary,
  octal or hexadecimal token, where the whole-value rule does not hold.
- `parseInt(raw)` with no radix argument. That is the legacy form with its own hazard, a decimal-looking token that a
  future engine or a different runtime may read differently, and it is a separate concept.
- `new Number(raw)`, `new String(raw)` and `new Boolean(raw)`. The wrapper object is always truthy, which is a
  different defect and belongs with the wrapper concept, not with a parse call.
- A function reference rather than a call: `const parse = parseFloat`, `items.map(parseFloat)`, `parseFloat.call(raw)`.
  The pattern matches a call expression with a named callee.
- A callee reached through a destructured import, an alias, or a shadowing local function named `parseInt`. The rule
  matches the four names as written and cannot tell a shadowed binding apart.
- Whether the prefix behavior is what the code wants. That is the false-positive class above, and it is a question
  about the receiver, which is not decidable from the call.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

Trace JSON, per S10:

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-prefer-number-coercion"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` here and in the trace file until then.
The trace file is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-prefer-number-coercion`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through the publisher script, never from this document.
