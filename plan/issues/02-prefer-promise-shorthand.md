---
key: prefer-promise-shorthand
title: [UPDATE] Add preferPromiseShorthand rule (parity: sonarjs/prefer-promise-shorthand)
labels: rule, parity
milestone: v1.0.0
---

# preferPromiseShorthand

## Context

`new Promise((resolve) => resolve(value))` builds an executor whose whole body forwards one value, so the wrapper adds
a promise object and an executor frame that carry no decision: `Promise.resolve(value)` states the same thing with the
same behavior. The same holds for the rejection branch, `new Promise((resolve, reject) => reject(error))` against
`Promise.reject(error)`. The cost is reading effort, not a defect: a reviewer has to open the executor to learn that
nothing happens inside it, and a later reader may assume there is logic to preserve. The harness and the fixture pair
for this rule already exist from the first rule issue; this issue adds one rule, its tests, its docs and its budget.

## Scope

Detects a `new Promise(executor)` expression whose executor is a function or arrow with a body that is exactly one
expression statement, that statement being a call to one of the executor's own parameter names with exactly one
argument. Both forwarding branches are covered: the first parameter (`resolve` by convention) and the second
parameter (`reject` by convention). Executor forms in the fixture set: concise arrow, block arrow and function
expression.

The diagnostic span is the `new Promise` expression, so the reported line is the line that starts it.

Not detected, by construction: executors with more than one statement, forwarding calls with zero or two arguments, and
executors that delegate instead of forwarding.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `info`, with the argument that no behavior changes: `new Promise((resolve) => resolve(v))` and
`Promise.resolve(v)` adopt the same value, including a thenable, and the same holds for the rejection branch. A rule
without a correctness consequence must never fail a build, so it stays `info`; under the measured matrix in
`plan/00-discovery.md` that exits 0 with and without `--error-on-warnings`.

## Cases

Fixture files live at `test/fixtures/prefer-promise-shorthand/positive.js` and
`test/fixtures/prefer-promise-shorthand/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return new Promise((resolve) => resolve(store.get(key)));` | reports line 1 of this snippet (file line 3) | a concise arrow that forwards its only value |
| positive, file line 8 | `return new Promise((resolve) => {` | reports file line 8, the header of the four-line expression | a block body holding a single forwarding call |
| positive, file line 15 | `return new Promise((resolve, reject) => {` | reports file line 15 | the rejection branch through the second parameter |
| positive, file line 22 | `return new Promise(function (resolve) {` | reports file line 22 | an executor written as a function expression |
| negative, file line 3 | `return new Promise((resolve) => {` with two `resolve(...)` calls | no diagnostic | the executor does more than forward one value |
| negative, file line 11 | `return new Promise((resolve) => resolve());` | no diagnostic | no argument to forward |
| negative, file line 16 | `return new Promise((resolve) => resolve(1, 2));` | no diagnostic | two arguments, not a single-value forward |
| negative, file line 21 | `return new Promise((resolve) => {` with a local declaration and a call | no diagnostic | two statements in the executor body |
| negative, file line 29 | `return new Promise(executor);` | no diagnostic | the executor is passed in, not written inline |

`test/fixtures/prefer-promise-shorthand/positive.js` (25 lines, diagnostics on lines 3, 8, 15, 22):

```js
// Case 1: a concise arrow executor that only forwards its resolution.
export function loadSetting(key) {
  return new Promise((resolve) => resolve(store.get(key)));
}

// Case 2: a block body with a single forwarding call.
export function loadProfile(id) {
  return new Promise((resolve) => {
    resolve(api.profile(id));
  });
}

// Case 3: the executor rejects through its second parameter.
export function validate(doc) {
  return new Promise((resolve, reject) => {
    reject(new Error("invalid document"));
  });
}

// Case 4: a function expression executor.
export function constant() {
  return new Promise(function (resolve) {
    resolve(42);
  });
}
```

`test/fixtures/prefer-promise-shorthand/negative.js` (30 lines, zero diagnostics):

```js
// The executor does more than forward one value.
export function twoCalls() {
  return new Promise((resolve) => {
    resolve(1);
    resolve(2);
  });
}

// A forwarding call with no argument is not the shorthand.
export function noArgument() {
  return new Promise((resolve) => resolve());
}

// A forwarding call with two arguments is not the shorthand.
export function twoArguments() {
  return new Promise((resolve) => resolve(1, 2));
}

// The executor body is not a single expression statement.
export function withSetup() {
  return new Promise((resolve) => {
    const value = compute();
    resolve(value);
  });
}

// The executor is passed in, not written inline.
export function delegated(executor) {
  return new Promise(executor);
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/prefer-promise-shorthand\t' plan/parity-table.tsv`:

```text
sonarjs/prefer-promise-shorthand	Shorthand promises should be used	gap	none		suggestion
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id covers this concept and no migration row
contradicts that. The 13 assist actions listed in `plan/00-discovery.md` contain no rewrite of a promise executor.

Re-check during implementation: run `npx biome lint --profile-rules` over the positive fixture with the fixture-local
`biome.json` (plugin entry plus `linter.rules.preset: "none"`) and confirm the plugin rule is the only rule executing on
lines 3, 8, 15 and 22. The exact output goes to `evidence/prefer-promise-shorthand/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect preferPromiseShorthand diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/prefer-promise-shorthand/biome.json`, `test/rules/prefer-promise-shorthand.test.js` with 4
   assertions (diagnostic count on the positive fixture, exact reported lines 3, 8, 15 and 22, zero diagnostics on the
   negative fixture, `severity` `info` on every diagnostic), and the manifest entry
   `{"preferPromiseShorthand": "./rules/prefer-promise-shorthand.grit"}`. RED:
   `node --test test/rules/prefer-promise-shorthand.test.js` exits 1 with 0 passing and `node --test
   test/manifest.test.js` fails on the missing rule file. Risk line, medium: the manifest entry lands before its file,
   so intermediate commits inside the pull request are red by design.
2. `feat(rules): preferPromiseShorthand`. `rules/prefer-promise-shorthand.grit`: one alternation per executor form and
   forwarding branch, each binding the parameter name and the callee through the same metavariable so the pattern only
   matches a call to that executor's own parameter, with `register_diagnostic(span = $new_promise, ...,
   severity = "info")`. GREEN: the focused file 4 of 4 passing and the full suite green.
3. `docs: document preferPromiseShorthand`. README row, `docs/rules/prefer-promise-shorthand.md`, and
   `evidence/prefer-promise-shorthand/probe.md`.
4. `test: record the false-positive budget for preferPromiseShorthand`.
   `evidence/prefer-promise-shorthand/fp-corpus.md` with the corpus numbers and the ten classified hits.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 10` with `# fail 0` (2 manifest tests plus 4 tests each from the two rules that
  exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/prefer-promise-shorthand.test.js` exits 0 with `# pass 4`.
- `npx biome lint test/fixtures/prefer-promise-shorthand/positive.js` exits 0 and reports exactly 4 diagnostics, on
  lines 3, 8, 15 and 22; `info` never fails a build, which is the argument for the severity.
- `npx biome lint --error-on-warnings test/fixtures/prefer-promise-shorthand/positive.js` exits 0 with the same 4
  diagnostics, the measured `info` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/prefer-promise-shorthand/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. An `info` rule exits 0 under `--error-on-warnings`, so the gate lints the severity-promoted copy
  from T1's harness and the shipped file keeps `info`.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 2 and contains the line
  `preferPromiseShorthand (listed directly)`.
- The GitHub Actions run on the pull request head is green on Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: the five pinned OSS repositories recorded in `evidence/corpus.md` (TypeScript ESM library, Node CLI, browser
utility, test-heavy project, CommonJS-era project) plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits with `path:line`, the
classification (true positive, false positive, debatable) and one line of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. This rule is declared at `info` from the start, so an over-budget measurement
can only exclude it, and that decision is posted as a comment on this issue and mirrored in the evidence file.

Expected classification classes: a single-value forward (true positive), an executor kept on purpose for its function
identity (debatable), and an executor whose forwarded value is the result of an awaited operation (true positive, the
shorthand reads better).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/preferPromiseShorthand"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`.

## Evidence

- `test/fixtures/prefer-promise-shorthand/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/prefer-promise-shorthand.test.js`, the 4 assertions listed under Acceptance.
- `evidence/prefer-promise-shorthand/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins`
  output; positive and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`;
  `biome lint --profile-rules` output; the exact config and manifest entries used.
- `evidence/prefer-promise-shorthand/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits, and
  the keep-or-exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `preferPromiseShorthand` | `sonarjs/prefer-promise-shorthand` | `info` | A `new Promise` executor whose body only forwards one value. |

`docs/rules/prefer-promise-shorthand.md`, sections in this order: what it reports; why it matters (the executor carries
no decision); examples (the positive and negative fixture shapes); severity `info` and why it never fails a build; known
false negatives and bypasses (the `Out of scope` list below); how to enable it; evidence links; related Biome rules
(none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem documentation, no rule text, message
string or implementation copied).

## Out of scope

- Forwarding calls with zero arguments, `new Promise((resolve) => resolve())`, or two arguments,
  `resolve(a, b)`. The pattern binds a present single argument, and a zero-argument forward is a separate shape.
- Executors whose body holds more than one statement, a conditional forward, or a call inside a `try`.
- A `Promise` binding that is shadowed, patched or polyfilled. The pattern matches by name and does no scope or binding
  resolution, so a local `Promise` alias is invisible to it.
- Executors passed in as values or returned by factories (`new Promise(executor)`).
- Promisification helpers (`util.promisify`, wrapper libraries) and any executor built at runtime.
- Explicit TypeScript type arguments, `new Promise<void>((resolve) => resolve())`, are outside the fixture set; the
  probe records whether the pattern matches them and, if it does not, the form is a named bypass.
- Rewrites and autofixes: this release ships diagnostics only, so a consumer applies the change by hand.
- Determining that a forwarded value is awaited or unwrapped: that needs dataflow, which a GritQL plugin does not do.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-prefer-promise-shorthand"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file
is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-prefer-promise-shorthand`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
