---
key: prefer-then-catch
title: [UPDATE] Add preferThenCatch rule (parity: unicorn/prefer-then-catch)
labels: rule, parity
milestone: v1.1.0
---

# preferThenCatch

## Context

`load(id).then(onLoaded, onFailed)` handles a rejection of `load`, but not a rejection thrown inside `onLoaded`: the
second argument only covers the promise the handler was attached to. `load(id).then(onLoaded).catch(onFailed)` covers
both, so the two-argument form leaves a hole exactly where a handler can throw, and the hole is silent because the
resulting rejection lands on a promise nobody attached anything to. The difference between the two forms is one call
and one line, and Biome 2.6.10 reports nothing on either.

## Scope

Detects a call to a member named `then` with exactly two arguments, where the second argument is a handler rather than an
explicit empty slot:

- two function references: `load(id).then(onLoaded, onFailed)`;
- two inline handlers, arrow or `function` expression: `.then((response) => response.json(), (error) => report(error))`;
- the same shape anywhere in a longer chain, and on any receiver, `store.read(key).then(onValue, onStoreError)`.

The diagnostic span is the `then` call, and the reported line is the line where that call starts.

Not detected, by construction: a single-argument `then`, which cannot swallow the handler's own rejection; the
recommended `.then(handle).catch(handleError)` chain; `.catch` and `.finally` calls; and a two-argument call whose second
argument is `null` or `undefined`, which states that no error handler is attached.

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`.

Severity `info`. The pattern is a real gap, but it cannot be separated from its false positive class: a receiver that is
not a promise, such as a task queue or an event source with a two-argument `then(handlerA, handlerB)` method, is
indistinguishable from a promise at the syntax level, and a plugin receives no type checker. `info` is the honest
severity for a shape that needs the receiver's type to be a defect in every case, and per the severity matrix in
`plan/00-discovery.md` it exits 0 with and without `--error-on-warnings`, so it never gates a build.

## Cases

Fixtures live at `test/fixtures/prefer-then-catch/positive.js` and `test/fixtures/prefer-then-catch/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, snippet line 3 | `return fetchRecord(id).then(onLoaded, onFailed);` | reports line 3 | the pair covers a rejection of the fetch but not a throw inside `onLoaded` |
| positive, snippet line 8 | `return fetch(url).then(` | reports line 8 | two inline handlers, so the second cannot catch the first |
| positive, snippet line 16 | `return source.read().then(applyTo(target), onCopyFailed);` | reports line 16 | the pair sits mid-chain, where a throw in `applyTo` is still uncovered |
| positive, snippet line 21 | `return store.read(key).then(onValue, onStoreError);` | reports line 21 | the same shape through a variable receiver |
| negative, snippet line 3 | `return fetchRecord(id).then(onLoaded);` | no diagnostic | a single handler keeps the chain able to reject downstream |
| negative, snippet line 8 | `return fetchRecord(id).then(onLoaded).catch(onFailed);` | no diagnostic | the recommended form, where `catch` also covers the handler |
| negative, snippet line 13 | `return fetchRecord(id).then(onLoaded, null);` | no diagnostic | an explicit empty slot attaches no error handler |
| negative, snippet line 18 | `return fetchRecord(id).finally(cleanup);` | no diagnostic | `finally` is not a handler pair |
| negative, snippet line 23 | `const record = await fetchRecord(id);` | no diagnostic | `await` has no `then` call |

`test/fixtures/prefer-then-catch/positive.js` (22 lines, diagnostics on lines 3, 8, 16 and 21):

```js
// Case 1: two handlers passed to one then call.
export function loadRecord(id) {
  return fetchRecord(id).then(onLoaded, onFailed);
}

// Case 2: two inline handlers created at the call.
export function loadCount(url) {
  return fetch(url).then(
    (response) => response.json(),
    (error) => report(error),
  );
}

// Case 3: a handler pair inside a longer chain.
export function copy(source, target) {
  return source.read().then(applyTo(target), onCopyFailed);
}

// Case 4: the same shape reached through a variable receiver.
export function storeValue(store, key) {
  return store.read(key).then(onValue, onStoreError);
}
```

`test/fixtures/prefer-then-catch/negative.js` (25 lines, zero diagnostics):

```js
// A single handler leaves the chain able to reject downstream.
export function loadOne(id) {
  return fetchRecord(id).then(onLoaded);
}

// The recommended shape keeps the error handler in its own catch.
export function loadTwo(id) {
  return fetchRecord(id).then(onLoaded).catch(onFailed);
}

// An explicit empty second argument passes no error handler.
export function loadThree(id) {
  return fetchRecord(id).then(onLoaded, null);
}

// finally is not a handler pair.
export function loadFour(id) {
  return fetchRecord(id).finally(cleanup);
}

// await has no then call at all.
export async function loadFive(id) {
  const record = await fetchRecord(id);
  return record;
}
```

## Why Biome 2.6.10 does not cover it

Row `unicorn/prefer-then-catch` in `plan/parity-table.tsv`, columns quoted as recorded: subject "Prefer
`.then().catch()` over `.then(...)` for error handling.", verdict `gap`, evidence `none`, category `problem`. The row's
ellipsis is transcribed as three dots so that this body stays ASCII.

Verdict `gap`: no Biome lint rule and no assist action carries the concept, and the evidence column names no closer
candidate. The verdict rests on matching 1,231 ESLint rules by concept against the 2.6.10 inventory measured in
`plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript ids in the docs, 228
recommended rules and 13 assist `source` actions. No rule in that 882-id schema covers the two-argument `then` form, and
`biome lint` on the two case files above reports nothing. This body names no Biome rule id.

The first work unit records the check rather than restating it: `biome lint` and `biome lint --profile-rules` over the
positive fixture, plus `biome lint` over the negative fixture, written to `evidence/prefer-then-catch/probe.md`. If a
built-in already reports one of the four spans, that span moves to `## Out of scope` with the recorded output, and the
move is posted as a comment on this issue.

## Commit plan

Three work units, Conventional Commits, the first observing RED. The harness, the fixture gate and the CI workflow
already exist from v1.0.0, so no unit carries a high-risk line.

1. `test(prefer-then-catch): fixtures and failing rule test`. Files:
   `test/fixtures/prefer-then-catch/positive.js`, `test/fixtures/prefer-then-catch/negative.js`,
   `test/fixtures/prefer-then-catch/biome.json`, `test/rules/prefer-then-catch.test.js`. RED: `node --test
   test/rules/prefer-then-catch.test.js` exits 1 with `# pass 0`, because `rules/prefer-then-catch.grit` does not exist
   and the positive fixture yields 0 diagnostics where 4 are expected. The probe transcript lands in
   `evidence/prefer-then-catch/probe.md` in this unit.
2. `feat(prefer-then-catch): rule and manifest entry`. Files: `rules/prefer-then-catch.grit` with `language js;`, a
   call pattern with exactly two arguments, the member name constrained to `then`, and
   `register_diagnostic(span = $call, message = "...", severity = "info")`; plus the manifest entry
   `{"preferThenCatch": "./rules/prefer-then-catch.grit"}`. GREEN: the focused file 4 of 4 passing, `npm test` at 70,
   `npm run lint:fixture` exiting 0.
3. `docs(prefer-then-catch): rule page, README row and false-positive budget`. Files:
   `docs/rules/prefer-then-catch.md`, the README row, `evidence/prefer-then-catch/fp-corpus.md`. If the budget is
   exceeded the rule is excluded, since `info` is already the floor; the decision is posted as a comment on this issue.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin).

- `npm test` exits 0 and prints `# pass 70` with `# fail 0`: 66 after the previous rule in this milestone closes, plus
  the 4 assertions this file adds.
- `node --test test/rules/prefer-then-catch.test.js` exits 0 with `# pass 4`. The four assertions are: the positive
  fixture reports exactly 4 diagnostics; those diagnostics land on lines 3, 8, 16 and 21; the negative fixture reports
  0; every reported diagnostic carries `severity` `info`.
- `npx biome lint test/fixtures/prefer-then-catch/positive.js` exits 0 and reports exactly 4 diagnostics on lines 3, 8,
  16 and 21.
- `npx biome lint --error-on-warnings test/fixtures/prefer-then-catch/positive.js` exits 0, the measured `info` row of
  the severity matrix. The positive fixture does exit 1 under `--error-on-warnings` only through the fixture gate, which
  lints a severity-promoted copy of the rule file built in a system temp directory: `npm run lint:fixture` exits 0 after
  observing exit 1 for the promoted positive fixture and exit 0 for the negative fixture, and deletes the temporary
  directory before it ends. The shipped file keeps `info`.
- `npx biome lint --error-on-warnings test/fixtures/prefer-then-catch/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
  `{"preferThenCatch": "./rules/prefer-then-catch.grit"}` is present and its target file exists.
- `npx biome inspect plugins` exits 0 and contains the line `preferThenCatch (listed directly)`.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits, each with `path:line`, a
classification (true positive, false positive, debatable) and one line of reasoning.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. It never ships at `warn`. This rule already ships at `info`, so exceeding the budget removes it from the
manifest rather than lowering its severity, and the decision with its measured numbers is posted as a comment on this
issue and mirrored in `evidence/prefer-then-catch/fp-corpus.md`.

Concrete false positives this rule is expected to produce, each named before the measurement:

- A thenable that is not a promise, such as a task queue or a state machine whose `then(handlerA, handlerB)` runs both
  handlers on success. The pair is correct for that receiver and the rule cannot see the receiver's type.
- A two-argument `then` on a promise wrapper that already routes the handler's rejection to the second argument, which
  some libraries implement.
- A two-argument call whose second argument is a handler produced by a factory, `then(a, makeHandler(b))`, where the
  intent is the same as `.catch` and the shape differs only in spelling. Debatable, not false positive.

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/preferThenCatch"]
}
```

The entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`. The
fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them. Install
with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the
version pinned in `devDependencies`; other 2.x versions are untested in this release. Because the severity is `info`,
the entry never fails a build on its own.

## Evidence

Written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/prefer-then-catch/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/prefer-then-catch.test.js`, the 4 assertions listed under Acceptance.
- `evidence/prefer-then-catch/probe.md`: the RED run output; `npx biome inspect plugins` output; positive and negative
  `biome lint` output with spans; the exit codes with and without `--error-on-warnings`; the fixture-gate output for the
  promoted positive fixture; `biome lint --profile-rules` output; the exact config and manifest entries used.
- `evidence/prefer-then-catch/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the final decision to ship or to drop the rule.
- The pull request body: the RED commit sha, the GREEN commit sha and the CI run URL.

## Documentation

README row, appended to the table the v1.0.0 harness created:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `preferThenCatch` | `unicorn/prefer-then-catch` | `info` | A two-argument `.then(onOk, onErr)` call, where a thrown handler leaves the chain uncovered. |

`docs/rules/prefer-then-catch.md`, sections in this order: what it reports; why the second argument does not cover a
throw inside the first handler; examples with the `.then().catch()` replacement; severity `info` and the exit-code
matrix, including why the rule cannot be `warn` without the receiver's type; known false positives (non-promise
thenables); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note (concept
reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate.

- Whether the receiver is a promise at all. That question needs types, which a GritQL plugin does not receive, and it is
  the reason the rule stays at `info`.
- A two-argument `then` spread across a variable, `const settle = promise.then; settle(a, b)`.
- A `then` reached through a computed member, `promise["then"](a, b)`.
- A `.then` whose second argument is `null` or `undefined`, which attaches no error handler and is listed as a negative
  case rather than a hit.
- Whether the second handler duplicates a later `.catch`, and whether the chain is awaited or returned, which are
  questions about the surrounding function rather than the call.
- A `.catch` that is itself unable to cover the handler because it was attached before another `then`, a different
  ordering defect.
- `async` functions using `try`/`catch`, and callback APIs with an error-first parameter, which have no `then` call.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-prefer-then-catch"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` until then. The trace file is written to
`~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is `issue/<n>-prefer-then-catch`, and the pull
request body carries `Closes #<n>` with the default branch as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
