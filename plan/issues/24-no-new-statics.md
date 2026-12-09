---
key: no-new-statics
title: [UPDATE] Add noNewStatics rule (parity: promise/no-new-statics)
labels: rule, parity
milestone: v1.1.0
---

# noNewStatics

## Context

`new Promise.resolve(value)` reads as if it wraps the value in a promise. It does not: the static is an ordinary
function, not a constructor, so the engine throws `TypeError: Promise.resolve is not a constructor` before any promise
exists. The same holds for every static on the object, `new Promise.all(tasks)`, `new Promise.reject(error)`,
`new Promise.race(handlers)`, `new Promise.allSettled(tasks)`. The mistake is one keyword: `new` stays in place when a
constructor call is edited into a static call, and nothing else on the line changes. The intent is lost twice over:
the wrapping the code claims to perform never happens, and the failure surfaces as a thrown exception at the call site
rather than as a rejected promise the surrounding error handling was written to catch.

## Scope

Detects a `new` expression whose callee is a member of `Promise` named:

- `resolve`, `reject`;
- `all`, `allSettled`, `race`, `any`;
- `withResolvers`.

The diagnostic span is the `new` expression, so the reported line is the line that carries it.

Not detected, by construction: the real constructor, `new Promise((resolve) => resolve(run()))`; a static called
without `new`, `Promise.resolve(value)`; a static on another class, `new Custom.all(items)`; and a built-in constructor
that is not a promise static, `new Map(entries)` or `new AggregateError(errors, "message")`.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `warn`, with the correctness argument: the construct expression always throws a `TypeError`, so the operation
cannot do what it says. Under `plan/00-discovery.md` the severity matrix is `info` exits 0 with and without
`--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, `error` exits 1 alone. `warn` therefore fails only a
project that opted into `--error-on-warnings` in its own CI, which is the dev/prod cut S3 describes.

## Cases

Fixture files live at `test/fixtures/no-new-statics/positive.js` and `test/fixtures/no-new-statics/negative.js`, with
the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return new Promise.resolve(value);` | reports line 3 | the static is not a constructor, so the expression throws |
| positive, file line 8 | `return new Promise.all(tasks);` | reports line 8 | the collection static is called with `new` |
| positive, file line 13 | `return new Promise.reject(error);` | reports line 13 | the rejection static is called with `new` |
| positive, file line 18 | `return new Promise.race(handlers);` | reports line 18 | the shape is not limited to a synchronous function |
| positive, file line 23 | `return new Promise.allSettled(tasks);` | reports line 23 | the same defect on a static added later in the API |
| negative, file line 3 | `return new Promise((resolve) => resolve(run()));` | no diagnostic | the real constructor takes an executor |
| negative, file line 8 | `return Promise.resolve(value);` | no diagnostic | the static called without `new` is the correct form |
| negative, file line 13 | `return new Custom.all(all);` | no diagnostic | a static on another class is not a promise static |
| negative, file line 18 | `return new Map(entries);` | no diagnostic | a built-in constructor is not a promise static |
| negative, file line 23 | `return new AggregateError(errors, "several failures");` | no diagnostic | a built-in error constructor, unrelated to promises |

`test/fixtures/no-new-statics/positive.js` (24 lines, diagnostics on lines 3, 8, 13, 18, 23):

```js
// Case 1: new applied to the resolve static.
export function resolved(value) {
  return new Promise.resolve(value);
}

// Case 2: new applied to the all static.
export function allOf(tasks) {
  return new Promise.all(tasks);
}

// Case 3: new applied to the reject static.
export function rejected(error) {
  return new Promise.reject(error);
}

// Case 4: new applied to the race static inside an async function.
export async function raced(handlers) {
  return new Promise.race(handlers);
}

// Case 5: new applied to the allSettled static.
export function settled(tasks) {
  return new Promise.allSettled(tasks);
}
```

`test/fixtures/no-new-statics/negative.js` (24 lines, zero diagnostics):

```js
// The real constructor takes an executor.
export function executor(run) {
  return new Promise((resolve) => resolve(run()));
}

// A static called without new is the correct form.
export function direct(value) {
  return Promise.resolve(value);
}

// A static on another class is constructible and the call is intentional.
export function own(all) {
  return new Custom.all(all);
}

// A built-in constructor is not a promise static.
export function map(entries) {
  return new Map(entries);
}

// A built-in error constructor groups several errors.
export function grouped(errors) {
  return new AggregateError(errors, "several failures");
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^promise/no-new-statics\t' plan/parity-table.tsv`:

```text
promise/no-new-statics	Disallow calling `new` on a Promise static method.	gap	none		problem
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id was found for this concept and no
migration row contradicts that.

No rule among the 882 rule ids in the Biome 2.6.10 configuration schema covers this form: the inventory is counted in
`plan/00-discovery.md` and the row above is the concept match against it. The measurement the implementation records in
`evidence/no-new-statics/probe.md`: `npx biome lint test/fixtures/no-new-statics/positive.js` with a fixture-local
`biome.json` that has `linter.rules.preset: "none"` and no plugin entry reports nothing on the case files, and the same
command after adding the plugin entry reports exactly the five diagnostics on lines 3, 8, 13, 18 and 23.
`biome lint --profile-rules` over the same file confirms the plugin rule is the only rule executing there.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect noNewStatics diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/no-new-statics/biome.json`, `test/rules/no-new-statics.test.js` with 4 assertions (diagnostic count on
   the positive fixture, exact reported lines 3, 8, 13, 18 and 23, zero diagnostics on the negative fixture, `severity`
   `warn` on every diagnostic), and the manifest entry `{"noNewStatics": "./rules/no-new-statics.grit"}`. RED:
   `node --test test/rules/no-new-statics.test.js` exits 1 with 0 passing, and `node --test test/manifest.test.js` fails
   on the missing rule file. Risk line, medium: the manifest entry lands before its file, so intermediate commits
   inside the pull request are red by design.
2. `feat(rules): noNewStatics`. `rules/no-new-statics.grit`: one alternative per static name, each anchored on a `new`
   expression whose callee is a member of the `Promise` identifier, with
   `register_diagnostic(span = $new, message = ..., severity = "warn")`. GREEN: the focused file 4 of 4 passing, the
   full suite green, and the exit-code pair from the acceptance list.
3. `docs: document noNewStatics`. README row, `docs/rules/no-new-statics.md`, and `evidence/no-new-statics/probe.md`.
4. `test: record the false-positive budget for noNewStatics`. `evidence/no-new-statics/fp-corpus.md` with the corpus
   numbers and the ten classified hits. If the budget is exceeded the shipped severity becomes `info` (S7), which is a
   requirement change and goes as a comment on this issue, never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 102` with `# fail 0` (6 manifest tests plus 4 tests for each of the 24 rules
  that exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/no-new-statics.test.js` exits 0 with `# pass 4`. The four tests are: the positive fixture
  reports exactly 5 diagnostics; those 5 land on lines 3, 8, 13, 18 and 23; the negative fixture reports 0; every
  reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-new-statics/positive.js` exits 1 and reports exactly 5
  diagnostics, on lines 3, 8, 13, 18 and 23.
- `npx biome lint test/fixtures/no-new-statics/positive.js` exits 0 and reports the same 5 diagnostics, the measured
  `warn` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-new-statics/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 6`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 24 and contains the line
  `noNewStatics (listed directly)`.
- The GitHub Actions run on the pull request head is green on Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded the shipped severity drops to `info` (S7), or the
rule is excluded, and the decision with the measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-new-statics/fp-corpus.md`.

Known false positives, named concretely:

- A local or imported binding named `Promise` whose static is constructible, `new Promise.resolve(value)` inside a
  module that imported a promise library as `Promise`. The pattern matches the name and does no binding resolution.
- A polyfill that replaced the statics with constructible functions, where `new Promise.resolve()` happens to run. The
  call then does not throw, and the intent argument weakens to a readability one, which makes the hit debatable.
- A subclass that inherits the Promise statics, `class Task extends Promise {}` followed by `new Task.resolve(value)`.
  The receiver is not the `Promise` identifier, so this is out of the pattern by construction and recorded as a false
  negative rather than a false positive.

Expected classification classes: `new` left in place after a constructor call became a static call (true positive), a
constructible local static behind the name `Promise` (false positive), and a polyfilled static (debatable).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noNewStatics"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

- `test/fixtures/no-new-statics/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that enables
  `biome-quality/noNewStatics` and nothing else.
- `test/rules/no-new-statics.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-new-statics/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output; positive
  and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  `biome lint --profile-rules` output; the exact config and manifest entries used; and the engine error text recorded
  from running `new Promise.resolve(1)` in Node 22, which is the evidence for the `TypeError` claim.
- `evidence/no-new-statics/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the keep, drop-to-`info` or exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noNewStatics` | `promise/no-new-statics` | `warn` | `new` applied to a `Promise` static, which throws because the static is not a constructor. |

`docs/rules/no-new-statics.md`, sections in this order: what it reports; why it matters (the constructor call throws and
the intent is lost); examples (the positive and negative fixture shapes); severity `warn` and the exit-code matrix that
the dev/prod cut relies on; known false negatives and bypasses (the `Out of scope` list below); how to enable it;
evidence links; related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem
documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A static reached through a different receiver, `new PromiseLib.resolve(value)`, and a promise subclass,
  `new Task.all(items)`. The pattern names the `Promise` identifier.
- A computed member, `new Promise["resolve"](value)`, and a destructured static, `const { resolve } = Promise` followed
  by `new resolve(value)`. The second is a different shape and needs binding resolution.
- TypeScript generic arguments on the static, `new Promise.all<void>(tasks)`, which the JavaScript fixture set does not
  parse.
- A statics list that grows with a new ECMAScript feature. The pattern names the seven statics that exist in the target
  release, and an addition is a change to the rule, not a silent miss.
- Shadowing and polyfills: the pattern reads syntax and does no binding resolution, so a local `Promise` is invisible
  to it, which is both the false-positive source named in the budget and the bypass.
- `new` on a promise instance or on the result of a call, `new (Promise.resolve(value))()`, which is a nested construct
  expression over a call.
- Rewrites and autofixes: this release ships diagnostics only, so a consumer removes the keyword by hand.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-new-statics"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is `issue/<n>-no-new-statics`, and the
pull request body carries `Closes #<n>` with the default branch as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
