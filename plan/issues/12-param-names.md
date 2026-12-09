---
key: param-names
title: [UPDATE] Add paramNames rule (parity: promise/param-names)
labels: rule, parity
milestone: v1.0.0
---

# paramNames

## Context

The executor of `new Promise` receives two callbacks: the first settles the promise as fulfilled, the second settles it
as rejected. Names such as `ok` and `fail`, or abbreviated forms such as `res` and `rej`, hide which parameter does
what, and the swapped pair `(reject, resolve)` makes both call sites look right while inverting the outcome. The defect
is invisible until a rejection path runs, and then a swallow or a spurious failure points at the wrong line. Biome
2.6.10 reports nothing at the executor's parameter list.

## Scope

Detects a `new Promise(executor)` expression whose executor is an inline function (arrow or `function` expression) and
whose first two parameters are not named `resolve` and `reject`, in that order.

- Reported: any other pair of names (`ok`/`fail`, `res`/`rej`, `onDone`/`onFail`).
- Reported: the swapped pair `(reject, resolve)`, which is the shape that silently inverts behaviour.
- Not reported: a single parameter (`(resolve) => ...`), an executor that is a function reference
  (`new Promise(executor)`), and a pair already named `resolve`/`reject`.
- The reported span is the executor's parameter list, which is where the names are.

Target languages: JavaScript and TypeScript.

Severity `info`. The promise works exactly as written; a project that consistently uses another pair of names is not
broken, only harder to read next to the rest of the ecosystem. The swapped-order case has a correctness edge, but it
cannot be separated from the naming shape without inspecting the call sites inside the body, which is a different
analysis (see `## Out of scope`). That keeps the rule at `info` per S3: no `warn` without a correctness argument that
holds for every hit.

## Cases

The positive fixture is `test/fixtures/param-names/positive.js`:

```js
1  // test/fixtures/param-names/positive.js
2  const first = new Promise((ok, fail) => {
3    load((error, data) => (error ? fail(error) : ok(data)));
4  });
5
6  const second = new Promise(function (res, rej) {
7    res(1);
8  });
9
10 const third = new Promise((reject, resolve) => {
11   resolve(1);
12 });
```

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `new Promise((ok, fail) => {` | reports line 2, span covers `(ok, fail)` | `ok` and `fail` do not name the fulfil and reject callbacks the constructor provides |
| `new Promise(function (res, rej) {` | reports line 6, span covers `(res, rej)` | the abbreviations are not the conventional pair, and the arrow and `function` forms must both be covered |
| `new Promise((reject, resolve) => {` | reports line 10, span covers `(reject, resolve)` | swapped names invert the meaning of both parameters, which is the case a reader cannot see at the call sites |
| `new Promise((resolve, reject) => { ... })` | no report | the conventional pair in the conventional order |
| `new Promise((resolve) => resolve(1))` | no report | one parameter only; nothing to order |
| `new Promise(executor)` with a named function | no report | the parameter list is not at the call site |
| `new Promise(function executor(resolve, reject) { ... })` | no report | a named executor function expression states the pair correctly |

The negative fixture is `test/fixtures/param-names/negative.js` and holds the last five rows.

## Why Biome 2.6.10 does not cover it

`plan/parity-table.tsv` row `promise/param-names` reads verdict `gap` and evidence `none`: no Biome lint rule and no
assist action covers the concept, and no closer rule is named. The measurement behind the row is the 2.6.10 inventory in
`plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs,
228 recommended rules and 13 assist `source` actions, none of which matches an executor's parameter names.

The first work unit re-checks the claim with `biome lint --profile-rules` over the positive fixture and records the
executed rule ids in `evidence/param-names-profile.txt`; if a built-in already reports one of the three spans, that
span moves to `## Out of scope` with the recorded output and the move is posted as a comment on this issue.

## Commit plan

1. `test(param-names): fixtures and failing rule test`. Adds `positive.js`, `negative.js`,
   `test/rules/param-names.test.js` and the probe pattern. Observed RED: the test asserts three diagnostics and the
   engine reports zero, because the rule file does not exist. The probe matrix, including the single-parameter form
   and the named-executor form that must not match, is recorded in `evidence/param-names-probe.txt` before the rule is
   written.
2. `feat(rules): paramNames`. Adds `rules/param-names.grit` with
   `register_diagnostic(span = $params, message = "...", severity = "info")` and the manifest entry
   `{"paramNames": "./rules/param-names.grit"}`. The test turns GREEN.
3. `docs(param-names): rule page, README row and false-positive budget`. Adds `docs/rules/param-names.md`, the README
   row and `evidence/param-names-fp.md`.

## Acceptance

Run from the package root with the package `biome.json` in effect (`"linter": {"rules": {"preset": "none"}}` plus
this plugin), so only this rule's diagnostics can appear.

- `node --test test/rules/param-names.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five subtests are:
  `positive.js` reports exactly 3 diagnostics; the three spans start at lines 2, 6 and 10; `negative.js` reports 0
  diagnostics.
- `npx biome lint --reporter=json test/fixtures/param-names/positive.js`: exit 0, exactly 3 diagnostics,
  `location.span` lines 2, 6 and 10, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/param-names/negative.js`: exit 0, exactly 0 diagnostics.
- `npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both cases. That
  is the measured `info` behaviour in the severity matrix of `plan/00-discovery.md`, not a tolerated gap.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. The gate lints a severity-promoted copy of the rule file built in a system temp
  directory, because the shipped rule registers `info` and `info` exits 0 with that flag; the shipped file keeps
  `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"paramNames": "./rules/param-names.grit"}` is present.
- `npx biome inspect plugins`: the output lists `paramNames` as "listed directly".
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.

## False-positive budget

Declared before implementation, per S7. Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this
package's own source. The browser utility and the Node CLI are the slots where hand-rolled promise wrappers are most
likely, and both are mandatory here. Repositories and commit hashes are recorded in `evidence/param-names-fp.md` at
measurement time.

Thresholds: at most 3 hits per file and at most 5 hits per 1,000 lines. The file reports hits per file, hits per 1,000
lines, and ten hand-classified hits with file, line and classification.

Expected false-positive class: a codebase with a deliberate naming convention for its executors, where every hit is
consistent and none is a defect. That is a real hit and the reason the rule stays at `info`; it flags a convention
mismatch, not a fault. If the budget is exceeded the rule is excluded, since `info` is already the floor. A rule that
exceeds the budget does not get a manifest entry.

## How to use

```json
{
  "plugins": ["biome-quality/paramNames"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

Because the severity is `info`, the entry never fails a build on its own; a project that wants it to gate can only get
that by running the rule at `warn`, which this rule does not offer.

## Evidence

- `evidence/param-names-probe.txt`: the GritQL probe matrix per S4, with the arrow form, the `function` expression form,
  the single-parameter form and the function-reference form measured separately.
- `evidence/param-names-profile.txt`: the executed rule set over the positive fixture.
- `evidence/param-names-fp.md`: corpus table, thresholds, ten classified hits.
- The pull request body carries `Closes #<n>`, the RED capture, the GREEN capture and the false-positive summary.

## Documentation

README row:
`| paramNames | promise/param-names | info | A Promise executor should name its parameters resolve and reject, in that order |`.

`docs/rules/param-names.md` outline: what the rule detects; why the two parameters are not interchangeable and the
swapped case inverts behaviour; the reported shapes next to the correct ones; why it is `info` (a consistent local
convention is not a defect); configuration, which is none; known false positives; out of scope.

## Out of scope

- An executor that is a function reference or a variable: `new Promise(executor)`, `new Promise(this.run)`.
- Verifying that a swapped pair actually inverts behaviour, which would need to follow the calls inside the body. The
  rule reports the swap as a naming hit only, which is why it stays at `info`.
- `Promise.withResolvers()` and other resolver-returning APIs.
- Promise-like constructors other than the global `new Promise` (custom wrappers, `Q`, `Bluebird`).
- A second pair of parameters beyond the first two (`(resolve, reject, extra)`), and destructured or rest parameters.
- `new Promise((resolve, reject) => ...)` where the names are correct but the order of use is inverted inside the body.
- Async executor functions, which the specification forbids at runtime.

## Trace

Per S10:

```json
{
  "tracker": "issue",
  "issue": "<n>",
  "repository": "borjalofe/biome-quality",
  "branch": "issue/<n>-param-names"
}
```

`<n>` is `TBD at publication`, as is `<sha>` in `~/.gentle-shell/agent/trace/<sha>.json`, where `<sha>` is the head
commit of the branch when the record is written. Branch `issue/<n>-param-names`, pull request body with `Closes #<n>`.
The trace record is written through the publisher script; this document authorizes no tracker write.
