---
key: no-object-as-default-parameter
title: [UPDATE] Add noObjectAsDefaultParameter rule (parity: unicorn/no-object-as-default-parameter)
labels: rule, parity
milestone: v1.1.0
---

# noObjectAsDefaultParameter

## Context

`function configure(options = {})` puts a mutable object in the signature. A parameter default is evaluated on every
call, so the literal is re-created each time the argument is omitted: code that assigns into it, `options.retries = 3`,
discards the write at the end of the call while the assignment reads like persisted state. A caller who passes
`{ timeout: 5 }` replaces the defaults instead of overriding one key, and the signature gives no hint of which of the
two behaviours the body was written against. Biome 2.6.10 reports nothing at that parameter.

## Scope

Detects an object literal or an array literal used as the default value of a parameter:

- a parameter with an object literal default: `function f(options = {}) {}`, `const g = (options = {}) => options`;
- a parameter with an array literal default: `function f(items = []) {}`;
- the same default inside a class method or a function expression, and on a destructured pattern whose fallback is a
  literal: `function wrap({ label = "x", ...rest } = {}) {}`.

The diagnostic span is the literal, and the reported line is the line where the parameter list sits.

Not detected, by construction: a primitive default (`retries = 2`, `label = "x"`), `null` and `undefined`,
a call expression that builds a fresh object (`options = Object.create(null)`), and a default that names a binding
(`options = DEFAULT_OPTIONS`), which is covered under `## Out of scope`.

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`.

Severity `warn`, with the correctness argument: the default is evaluated per call, so the object is re-created on every
call that omits the argument, and any assignment into it is silently discarded with the call. The parameter therefore
reads like persisted state while being per-call state, which is the wrong half of the pair for whichever intent the body
was written against: per-call state needs no shared-looking object in the signature, and genuine cross-call state belongs
in a module-level constant where the sharing is visible. A shared mutable instance is a real defect, and the literal is
the shape that hides which of the two a reader is looking at. Per the severity matrix in `plan/00-discovery.md`, `warn`
exits 0 alone and 1 under `--error-on-warnings`, the dev/prod cut.

## Cases

Fixtures live at `test/fixtures/no-object-as-default-parameter/positive.js` and
`test/fixtures/no-object-as-default-parameter/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, snippet line 2 | `export function configure(options = {}) {` | reports line 2 | a per-call object in the signature, then written into at line 3, so the write dies with the call |
| positive, snippet line 8 | `export const collect = (items = []) => {` | reports line 8 | an array literal default accumulates into a fresh array per call |
| positive, snippet line 15 | `  reset(state = {}) {` | reports line 15 | a method reaches the same shape through a receiver, so the rule cannot be limited to declarations |
| positive, snippet line 21 | `export function subscribe(onEvent = {}) {` | reports line 21 | a callback parameter default is the same contract problem |
| positive, snippet line 26 | `export function wrap({ label = "x", ...rest } = {}) {` | reports line 26 | the fallback literal for a destructured pattern is the same default |
| negative, snippet line 4 | `export function withConstant(options = DEFAULT_OPTIONS) {` | no diagnostic | a named default states the sharing and is the suggested replacement |
| negative, snippet line 9 | `export function withoutLiteral(options = null) {` | no diagnostic | `null` is not a literal object and shares no identity |
| negative, snippet line 14 | `export function explicitUndefined(options = undefined) {` | no diagnostic | `undefined` states that the argument is required |
| negative, snippet line 19 | `export function freshOptions(options = Object.create(null)) {` | no diagnostic | a call expression builds a fresh object per call by construction |
| negative, snippet line 24 | `export function withRetries(retries = 2) {` | no diagnostic | a primitive default has no identity to share |
| negative, snippet line 29 | `export function merged(options) {` | no diagnostic | an explicit merge keeps the defaults visible at the call site |

`test/fixtures/no-object-as-default-parameter/positive.js` (28 lines, diagnostics on lines 2, 8, 15, 21 and 26):

```js
// Case 1: one literal object default in a function declaration.
export function configure(options = {}) {
  options.retries = options.retries || 1;
  return options;
}

// Case 2: one literal array default in an arrow function.
export const collect = (items = []) => {
  items.push("seen");
  return items;
};

// Case 3: a literal default inside a class method.
export class Store {
  reset(state = {}) {
    this.state = state;
  }
}

// Case 4: a literal default on a callback parameter.
export function subscribe(onEvent = {}) {
  return () => onEvent;
}

// Case 5: a literal default on a destructured parameter.
export function wrap({ label = "x", ...rest } = {}) {
  return { label, rest };
}
```

`test/fixtures/no-object-as-default-parameter/negative.js` (31 lines, zero diagnostics):

```js
// A named default is a deliberate cross-call instance.
const DEFAULT_OPTIONS = { retries: 1 };

export function withConstant(options = DEFAULT_OPTIONS) {
  return options;
}

// null is not an object literal.
export function withoutLiteral(options = null) {
  return options;
}

// undefined states that the argument is required.
export function explicitUndefined(options = undefined) {
  return options;
}

// A call expression builds a fresh object per call.
export function freshOptions(options = Object.create(null)) {
  return options;
}

// A primitive default has no identity to share.
export function withRetries(retries = 2) {
  return retries;
}

// An explicit merge keeps the defaults visible at the call site.
export function merged(options) {
  return { ...DEFAULT_OPTIONS, ...options };
}
```

## Why Biome 2.6.10 does not cover it

Row `unicorn/no-object-as-default-parameter` in `plan/parity-table.tsv`, columns quoted as recorded: subject "Disallow
the use of objects as default parameters.", verdict `gap`, evidence `none (closest: <one rule id>)`, category
`problem`.

Verdict `gap`: no Biome lint rule and no assist action carries the concept. The evidence column records a closest
candidate id; that candidate is about a typed React prop shape and never inspects a parameter default, and this body
does not reproduce Biome rule ids. The verdict rests on matching 1,231 ESLint rules by concept against the 2.6.10
inventory measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript ids in the docs, 228 recommended rules and 13 assist `source` actions. No rule in that 882-id schema covers
an object or array literal as a parameter default, and `biome lint` on the two case files above reports nothing.

The first work unit records the check rather than restating it: `biome lint` and `biome lint --profile-rules` over the
positive fixture, plus `biome lint` over the negative fixture, written to
`evidence/no-object-as-default-parameter/probe.md`. If a built-in already reports one of the five spans, that span
moves to `## Out of scope` with the recorded output, and the move is posted as a comment on this issue.

## Commit plan

Three work units, Conventional Commits, the first observing RED. The harness, the fixture gate and the CI workflow
already exist from v1.0.0, so no unit carries a high-risk line.

1. `test(no-object-as-default-parameter): fixtures and failing rule test`. Files:
   `test/fixtures/no-object-as-default-parameter/positive.js`, `test/fixtures/no-object-as-default-parameter/negative.js`,
   `test/fixtures/no-object-as-default-parameter/biome.json`, `test/rules/no-object-as-default-parameter.test.js`. RED:
   `node --test test/rules/no-object-as-default-parameter.test.js` exits 1 with `# pass 0`, because
   `rules/no-object-as-default-parameter.grit` does not exist and the positive fixture yields 0 diagnostics where 5 are
   expected. The probe transcript lands in `evidence/no-object-as-default-parameter/probe.md` in this unit.
2. `feat(no-object-as-default-parameter): rule and manifest entry`. Files:
   `rules/no-object-as-default-parameter.grit` with `language js;`, one parameter pattern per literal kind (object,
   array, destructured fallback) and `register_diagnostic(span = $literal, message = "...", severity = "warn")`; plus
   the manifest entry `{"noObjectAsDefaultParameter": "./rules/no-object-as-default-parameter.grit"}`. GREEN: the
   focused file 4 of 4 passing, `npm test` at 66, `npm run lint:fixture` exiting 0.
3. `docs(no-object-as-default-parameter): rule page, README row and false-positive budget`. Files:
   `docs/rules/no-object-as-default-parameter.md`, the README row,
   `evidence/no-object-as-default-parameter/fp-corpus.md`. If the budget is exceeded the shipped severity becomes
   `info`, posted as a comment on this issue.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin).

- `npm test` exits 0 and prints `# pass 66` with `# fail 0`: 62 after the previous rule in this milestone closes, plus
  the 4 assertions this file adds.
- `node --test test/rules/no-object-as-default-parameter.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 5 diagnostics; those diagnostics land on lines 2, 8, 15, 21 and 26; the negative
  fixture reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-object-as-default-parameter/positive.js` exits 1 and reports
  exactly 5 diagnostics on lines 2, 8, 15, 21 and 26.
- `npx biome lint test/fixtures/no-object-as-default-parameter/positive.js` exits 0 with the same 5 diagnostics.
- `npx biome lint --error-on-warnings test/fixtures/no-object-as-default-parameter/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
  `{"noObjectAsDefaultParameter": "./rules/no-object-as-default-parameter.grit"}` is present and its target file
  exists.
- `npx biome inspect plugins` exits 0 and contains the line `noObjectAsDefaultParameter (listed directly)`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code, the positive
  fixture at exit 1 and the negative fixture at exit 0.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits, each with `path:line`, a
classification (true positive, false positive, debatable) and one line of reasoning.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. It never ships at `warn`. When the budget is exceeded the shipped severity drops to `info`, and the
decision with its measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-object-as-default-parameter/fp-corpus.md`.

Concrete false positives this rule is expected to produce, each named before the measurement:

- A function that reads the default and never writes to it, `function render(node = {})`, where the object is a
  throwaway record of optional fields and per-call re-creation is exactly what is wanted. The hit is real and the code
  is correct, so this is the class most likely to consume the budget.
- A callback whose parameter is immediately spread or destructured, `function onEvent({ type } = {})`, where the
  literal exists only to make the destructuring safe against a missing argument.
- A default object in a TypeScript file whose parameter type is `Readonly<Options>`, where assignment is impossible and
  the literal is only a placeholder.

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noObjectAsDefaultParameter"]
}
```

The entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`. The
fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them. Install
with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the
version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

Written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-object-as-default-parameter/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/no-object-as-default-parameter.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-object-as-default-parameter/probe.md`: the RED run output; `npx biome inspect plugins` output; positive
  and negative `biome lint` output with spans; the four exit codes; `biome lint --profile-rules` output; the exact
  config and manifest entries used.
- `evidence/no-object-as-default-parameter/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits
  with `path:line`, and the final severity decision.
- The pull request body: the RED commit sha, the GREEN commit sha and the CI run URL.

## Documentation

README row, appended to the table the v1.0.0 harness created:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noObjectAsDefaultParameter` | `unicorn/no-object-as-default-parameter` | `warn` | An object or array literal used as a parameter default. |

`docs/rules/no-object-as-default-parameter.md`, sections in this order: what it reports; why a literal default reads
like persisted state while being re-created per call; examples with the named-constant and merge replacements; severity
`warn` and the exit-code matrix; known false positives (read-only option records); how to enable it; evidence links;
related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem documentation,
no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate.

- A default that names a module-level constant, `options = DEFAULT_OPTIONS`. That constant is a real cross-call
  instance and is a genuine hazard of its own; reporting it needs the declaration, which is outside the parameter list,
  so it stays a declared false negative and the docs recommend `Object.freeze` at the declaration.
- A factory call that is fresh by construction, `options = createOptions()`, `options = Object.create(null)`.
- A literal default nested inside a larger expression, `options = { ...base }`, whose node is not an object literal.
- A destructured parameter with no fallback, `function f({ a = 1 }) {}`, which cannot run without an argument at all.
- Defaults in `.d.ts` declarations, class field declarations and function overloads.
- A caller-side mutation of the default, `configure()` then reading a cached object, which the rule cannot see.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-object-as-default-parameter"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` until then. The trace file is written to
`~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-object-as-default-parameter`, and the pull request body carries `Closes #<n>` with the default branch as
base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
