---
key: no-useless-promise-resolve-reject
title: [UPDATE] Add noUselessPromiseResolveReject rule (parity: unicorn/no-useless-promise-resolve-reject)
labels: rule, parity
milestone: v1.0.0
---

# noUselessPromiseResolveReject

## Context

An `async` function already adopts whatever its `return` produces, so `return Promise.resolve(value)` delivers `value`
through a promise the caller never sees. On the rejection side the same wrapper changes what a reader sees rather than
what happens: `return Promise.reject(error)` is a rejection the surrounding `try` cannot catch, while `throw error`
in the same place is catchable, which is exactly the difference a reader has to reconstruct. The wrapper is dead weight
in both directions, and Biome 2.6.10 does not report it. The harness and the fixture pair convention come from the
first rule issue; this issue adds one rule, its tests, its docs and its budget.

## Scope

Detects a call to `Promise.resolve(value)` or `Promise.reject(error)` that sits in a position the `async` function
adopts, inside an `async` function:

- `return Promise.resolve(value);` and `return Promise.reject(error);`;
- a concise `async` arrow body, `async () => Promise.resolve(value)`;
- inside a `try` block, where the call is reported but never rewritten.

The diagnostic span is the `Promise.resolve` or `Promise.reject` member expression, so the reported line is the line
that carries the call.

Not detected, by construction: the same call in a non-async function, the call stored in a variable, the call passed as
an argument, and callbacks handed to `.then`, `.catch` or `.finally`.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `info`, with the argument that the delivered result is the same either way: the wrapper adds a promise object
and a microtask deadline, not a different outcome. The one place where the two forms differ, `Promise.reject` against
`throw` inside a `try`, is a readability signal rather than a defect, and this rule does not rewrite source. A rule
with no correctness consequence stays `info`; under the measured matrix in `plan/00-discovery.md` that exits 0 with and
without `--error-on-warnings`.

## Cases

Fixture files live at `test/fixtures/no-useless-promise-resolve-reject/positive.js` and
`test/fixtures/no-useless-promise-resolve-reject/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return Promise.resolve(cache.get(key));` | reports line 1 of this snippet (file line 3) | the async function adopts the value anyway |
| positive, file line 9 | `return Promise.reject(new Error("missing document"));` | reports file line 9 | same wrapper on the rejection side |
| positive, file line 15 | `export const loadCount = async () => Promise.resolve(count());` | reports file line 15 | a concise async arrow body is in the adopted position |
| positive, file line 20 | `return Promise.resolve(this.buffer);` | reports file line 20 | an async method is the same shape as an async function |
| positive, file line 27 | `return Promise.resolve(probe());` | reports file line 27 | inside a `try` the wrapper is still useless; it is reported and not rewritten |
| negative, file line 3 | `return Promise.resolve(value);` in a non-async function | no diagnostic | a deliberate adoption boundary |
| negative, file line 8 | `const pending = Promise.resolve(1);` | no diagnostic | the call is stored, not returned |
| negative, file line 14 | `const value = await Promise.resolve(1);` | no diagnostic | the awaited call is not in an adopted position |
| negative, file line 20 | `return run(Promise.resolve(1));` | no diagnostic | the call is an argument, not the returned expression |
| negative, file line 25 | `return promise.then(() => Promise.resolve(1));` | no diagnostic | promise callbacks are outside the implemented subset |
| negative, file line 30 | `Promise.resolve(1);` | no diagnostic | an expression statement is not a `return` or a `yield` |

`test/fixtures/no-useless-promise-resolve-reject/positive.js` (31 lines, diagnostics on lines 3, 9, 15, 20, 27):

```js
// Case 1: an async function wraps a value the promise machinery already adopts.
export async function readCache(key) {
  return Promise.resolve(cache.get(key));
}

// Case 2: the same wrapper with an explicit rejection.
export async function saveDocument(doc) {
  if (!doc) {
    return Promise.reject(new Error("missing document"));
  }
  return repository.save(doc);
}

// Case 3: an async arrow with a concise body.
export const loadCount = async () => Promise.resolve(count());

// Case 4: an async method.
export class Reader {
  async read() {
    return Promise.resolve(this.buffer);
  }
}

// Case 5: the wrapper inside a try block is still useless.
export async function guarded() {
  try {
    return Promise.resolve(probe());
  } catch (error) {
    throw error;
  }
}
```

`test/fixtures/no-useless-promise-resolve-reject/negative.js` (32 lines, zero diagnostics):

```js
// A non-async function adopts a promise on purpose.
export function adopt(value) {
  return Promise.resolve(value);
}

// The promise is stored before it is returned.
export async function stored() {
  const pending = Promise.resolve(1);
  return pending;
}

// The awaited promise feeds a variable, not the return value.
export async function observed() {
  const value = await Promise.resolve(1);
  return value;
}

// The promise is an argument, not the returned expression.
export async function wrapped() {
  return run(Promise.resolve(1));
}

// A promise callback is outside the implemented subset.
export function chained(promise) {
  return promise.then(() => Promise.resolve(1));
}

// An expression statement that drops the promise is not a return or yield.
export async function dropped() {
  Promise.resolve(1);
  return 2;
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^unicorn/no-useless-promise-resolve-reject\t' plan/parity-table.tsv`:

```text
unicorn/no-useless-promise-resolve-reject	Disallow returning/yielding `Promise.resolve/reject()` in async functions or promise callbacks	gap	none		suggestion
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id covers this concept and no migration row
contradicts that.

Re-check during implementation: run `npx biome lint --profile-rules` over the positive fixture with the fixture-local
`biome.json` (plugin entry plus `linter.rules.preset: "none"`) and confirm the plugin rule is the only rule executing on
lines 3, 9, 15, 20 and 27. The exact output goes to `evidence/no-useless-promise-resolve-reject/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect noUselessPromiseResolveReject diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/no-useless-promise-resolve-reject/biome.json`,
   `test/rules/no-useless-promise-resolve-reject.test.js` with 4 assertions (diagnostic count on the positive fixture,
   exact reported lines 3, 9, 15, 20 and 27, zero diagnostics on the negative fixture, `severity` `info` on every
   diagnostic), and the manifest entry
   `{"noUselessPromiseResolveReject": "./rules/no-useless-promise-resolve-reject.grit"}`. RED:
   `node --test test/rules/no-useless-promise-resolve-reject.test.js` exits 1 with 0 passing and
   `node --test test/manifest.test.js` fails on the missing rule file. Risk line, medium: the manifest entry lands
   before its file, so intermediate commits inside the pull request are red by design.
2. `feat(rules): noUselessPromiseResolveReject`. `rules/no-useless-promise-resolve-reject.grit`: one alternation per
   adopted position (async function declaration, async function expression, async method, concise async arrow) holding
   a `return`/body pattern for each of the two `Promise` methods, with `register_diagnostic(span = $promise_call, ...,
   severity = "info")`. GREEN: the focused file 4 of 4 passing and the full suite green.
3. `docs: document noUselessPromiseResolveReject`. README row, `docs/rules/no-useless-promise-resolve-reject.md`, and
   `evidence/no-useless-promise-resolve-reject/probe.md`.
4. `test: record the false-positive budget for noUselessPromiseResolveReject`.
   `evidence/no-useless-promise-resolve-reject/fp-corpus.md` with the corpus numbers and the ten classified hits.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 14` with `# fail 0` (2 manifest tests plus 4 tests each from the three rules
  that exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/no-useless-promise-resolve-reject.test.js` exits 0 with `# pass 4`.
- `npx biome lint test/fixtures/no-useless-promise-resolve-reject/positive.js` exits 0 and reports exactly 5
  diagnostics, on lines 3, 9, 15, 20 and 27.
- `npx biome lint --error-on-warnings test/fixtures/no-useless-promise-resolve-reject/positive.js` exits 0 with the
  same 5 diagnostics, the measured `info` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-useless-promise-resolve-reject/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. An `info` rule exits 0 under `--error-on-warnings`, so the gate lints the severity-promoted copy
  from T1's harness and the shipped file keeps `info`.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 3 and contains the line
  `noUselessPromiseResolveReject (listed directly)`.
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

Expected classification classes, and the one false positive the scope table already names: a presumably asynchronous
function whose signature will stay `async` for a stable API contract, so the wrapper is a deliberate adoption boundary
(debatable, and the reason this rule never rises above `info`); a wrapper kept so the value is not unwrapped twice
(debatable); an unneeded resolve in an async body (true positive).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noUselessPromiseResolveReject"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`.

## Evidence

- `test/fixtures/no-useless-promise-resolve-reject/`: `positive.js`, `negative.js` and the fixture-local
  `biome.json`.
- `test/rules/no-useless-promise-resolve-reject.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-useless-promise-resolve-reject/probe.md`: the RED run output of work unit 1; `npx biome inspect
  plugins` output; positive and negative `biome lint` output with spans; exit codes with and without
  `--error-on-warnings`; `biome lint --profile-rules` output; the exact config and manifest entries used.
- `evidence/no-useless-promise-resolve-reject/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified
  hits, and the keep-or-exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noUselessPromiseResolveReject` | `unicorn/no-useless-promise-resolve-reject` | `info` | A `Promise.resolve` or `Promise.reject` wrapper inside an async function's adopted position. |

`docs/rules/no-useless-promise-resolve-reject.md`, sections in this order: what it reports; why it matters (dead
wrapper, and the `reject` against `throw` difference a reader has to reconstruct); examples (the positive and negative
fixture shapes); severity `info` and why it never fails a build; known false negatives and bypasses (the `Out of scope`
list below); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note (concept
reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

- The same call in a non-async function, which is a deliberate promise adoption boundary.
- The call in a non-adopted position: assigned to a variable, used as an argument, or awaited into a variable
  (`const value = await Promise.resolve(1)`).
- Callbacks handed to `.then`, `.catch` or `.finally`. The upstream concept covers them; this rule's implemented subset
  is `async` function bodies and concise `async` arrow bodies, and the parity row stays `gap` for the covered shape
  only.
- `yield Promise.resolve(value)` in async generators.
- Concise `async` arrows with more than one parameter, destructured parameters, or default values.
- A `Promise` binding that is shadowed, patched or polyfilled. The pattern matches by name and does no scope or binding
  resolution.
- Rewriting `return Promise.reject(error)` to `throw error`: the rule reports and never rewrites, because inside a `try`
  a local `catch` would start receiving the error.
- Any dataflow question, such as whether the returned value is already a promise or whether the function needs to stay
  `async` for its callers.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-useless-promise-resolve-reject"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file
is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-useless-promise-resolve-reject`, and the pull request body carries `Closes #<n>` with the default branch
as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
