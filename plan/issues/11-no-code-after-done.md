---
key: no-code-after-done
title: [UPDATE] Add noCodeAfterDone rule (parity: sonarjs/no-code-after-done)
labels: rule, parity
milestone: v1.0.0
---

# noCodeAfterDone

## Context

A callback test that takes `done` ends when `done()` returns; the runner has already recorded a pass and torn the test
down, so every statement after the call is dead code. The assertions in that dead tail never run, the suite stays
green, and a regression the test was written to catch ships undetected. The failure mode is worse than a failing test:
the test reports success while verifying nothing after the call. Biome 2.6.10 reports nothing at those statements.

## Scope

Detects statements that follow a `done()` call statement inside a function that declares `done` as one of its
parameters.

- The call must be a statement of the form `done();` or `done($arg);`.
- The enclosing function whose parameter list contains `done` is the callback boundary; the call may sit inside a
  nested closure within it.
- The reported span is the first statement after the call, and the message names the call line.
- A `done()` call that is the last statement of its block is not reported: `if (...) { done(); return; }` reports
  nothing when `done()` is the last statement of that block.

Not detected: a `done` that is a local variable or a parameter of a function that does not take one (the known
false-positive class), `done` passed as a value (`subscribe(done)`), and a `done()` call in a body with no statement
after it.

Target languages: JavaScript and TypeScript, test files included.

Severity `warn`. Correctness argument: the assertions after `done()` never execute, so a passing test gives false
assurance instead of a failure. That is a defect in the verification the project depends on, and it fails a build only
where the project runs `biome lint --error-on-warnings` (S3).

## Cases

The positive fixture is `test/fixtures/no-code-after-done/positive.js`:

```js
1  // test/fixtures/no-code-after-done/positive.js
2  it("saves the record", (done) => {
3    save();
4    done();
5    expect(saved).toBe(true);
6  });
7
8  it("loads asynchronously", function (done) {
9    load((error, data) => {
10     expect(error).toBeNull();
11     done();
12     expect(data).toHaveLength(3);
13     cleanup();
14   });
15 });
```

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `done();` then `expect(saved).toBe(true);` | reports line 5, span covers `expect(saved).toBe(true);`, message names line 4 | the assertion is the whole point of the test and it can never run |
| `done();` inside the loader callback, then `expect(data).toHaveLength(3);` | reports line 12, span covers the `expect` statement, message names line 11 | the call sits in a nested closure, so the report must follow the closure, not the outer callback header |
| the same call followed by two statements (`expect`, then `cleanup`) | one report at line 12, not two | the defect is the `done()` call site; counting statements would multiply one fix into a noisy list |
| `done();` as the last statement of the callback | no report | nothing follows, the callback ends where it should |
| `if (!ready) { done(); }` followed by `finish();` | no report | `finish()` runs when the guard does not fire; it is not after the `done()` statement in the same block |
| `const done = makeDone(); done(); cleanup();` inside a callback that takes no `done` | no report | the binding is a local helper, the declared false-positive class |
| `subscribe(done);` | no report | a value reference, not a call |

The negative fixture is `test/fixtures/no-code-after-done/negative.js` and holds the last four rows.

## Why Biome 2.6.10 does not cover it

`plan/parity-table.tsv` row `sonarjs/no-code-after-done` reads verdict `gap` and evidence `none`: no Biome lint rule and
no assist action covers the concept, and no closer rule is named. The measurement is the 2.6.10 inventory in
`plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs,
13 assist `source` actions.

The concept needs statement order inside one body, which is why it sits outside what most syntax-only rules attempt.
S14 excludes rules that need an ordering pass over a file; this rule needs no such pass, only the sequence of
statements inside a single block, and that is the shape the first work unit has to prove. The probe therefore measures
two forms separately and records both in `evidence/no-code-after-done-probe.txt`: the adjacency form, which matches
only an immediately following statement, and the sequence form, which binds the statements before and after the call
and covers the table above. The Cases table is valid only under the sequence form; if the probe shows it cannot be
expressed, the non-adjacent rows move to `## Out of scope` with the recorded probe output and the move is posted as a
comment on this issue, because a rule that silently detects only the adjacent case would understate what it covers.

## Commit plan

1. `test(no-code-after-done): fixtures and failing rule test`. Adds `positive.js`, `negative.js`,
   `test/rules/no-code-after-done.test.js` and the probe pattern. Observed RED: the test asserts two diagnostics and
   the engine reports zero, because the rule file does not exist. The probe matrix for both forms is recorded in
   `evidence/no-code-after-done-probe.txt` before any rule file is written.
2. `feat(rules): noCodeAfterDone`. Adds `rules/no-code-after-done.grit` with
   `register_diagnostic(span = $after, message = "...", severity = "warn")`, where `$after` is the first statement
   following the call, and the manifest entry `{"noCodeAfterDone": "./rules/no-code-after-done.grit"}`. The test turns
   GREEN.
3. `docs(no-code-after-done): rule page, README row and false-positive budget`. Adds
   `docs/rules/no-code-after-done.md`, the README row and `evidence/no-code-after-done-fp.md`.

## Acceptance

Run from the package root with the package `biome.json` in effect (`"linter": {"rules": {"preset": "none"}}` plus
this plugin), so only this rule's diagnostics can appear.

- `node --test test/rules/no-code-after-done.test.js`: exit 0, prints `# pass 4` and `# fail 0`. The four subtests are:
  `positive.js` reports exactly 2 diagnostics; the two spans start at lines 5 and 12; `negative.js` reports 0
  diagnostics.
- `npx biome lint --reporter=json test/fixtures/no-code-after-done/positive.js`: exit 0, exactly 2 diagnostics,
  `location.span` lines 5 and 12, and every `severity` field `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-code-after-done/positive.js`: exit 1.
- `npx biome lint --reporter=json test/fixtures/no-code-after-done/negative.js`: exit 0, exactly 0 diagnostics.
- `npx biome lint --error-on-warnings test/fixtures/no-code-after-done/negative.js`: exit 0.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noCodeAfterDone": "./rules/no-code-after-done.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noCodeAfterDone` as "listed directly".
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 4, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.

## False-positive budget

Declared before implementation, per S7. Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this
package's own source. The test-heavy project is mandatory here, because `done` callbacks are concentrated in older
test suites, and the Node CLI is the second slot where callback tests survive. Repositories and commit hashes are
recorded in `evidence/no-code-after-done-fp.md` at measurement time.

Thresholds: at most 3 hits per file and at most 5 hits per 1,000 lines. The file reports hits per file, hits per 1,000
lines, and ten hand-classified hits with file, line and classification.

Expected false-positive class: a project that passes its own `done`-named helper into a callback, so the call ends a
local operation rather than the test. The fixture's negative case for a locally declared `done` covers the shape the
pattern can see; a helper injected from the outer scope needs the parameter check the rule requires, and hits that
survive that check are the ones to classify. If the budget is exceeded the rule drops to `info` and the correctness
argument is withdrawn from the rule file; it never ships at `warn` with an exceeded budget. If it is exceeded at `info`
as well, the rule is excluded and the measurement is attached to the pull request.

## How to use

```json
{
  "plugins": ["biome-quality/noCodeAfterDone"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

Test files only in practice: the rule fires only inside a function that takes `done`, and production callbacks almost
never name that parameter. No `overrides` entry is needed.

## Evidence

- `evidence/no-code-after-done-probe.txt`: the GritQL probe matrix per S4, with the adjacency form and the sequence
  form measured separately, plus the variant that matches nothing because it omits the braces.
- `evidence/no-code-after-done-fp.md`: corpus table, thresholds, ten classified hits.
- The pull request body carries `Closes #<n>`, the RED capture, the GREEN capture and the false-positive summary.

## Documentation

README row:
`| noCodeAfterDone | sonarjs/no-code-after-done | warn | Statements after done() never run, so the test passes without asserting |`.

`docs/rules/no-code-after-done.md` outline: what the rule detects; why a dead assertion is worse than a failing one;
the reported shape next to the correct shapes (call last, call inside a guard); the severity rationale and the
`--error-on-warnings` cut; configuration, which is none; known false positives (a differently scoped `done`); out of
scope.

## Out of scope

- A callback that names its parameter something other than `done` and receives the same runner function, which needs to
  know the runner API.
- A `done` that is a local function, an import or a property (`helper.done()`), which the parameter check excludes.
- `done` passed as a value or returned: `subscribe(done)`, `return done;`.
- Statements after a `done()` call that lives in a different block from them, including the guard form the negative
  fixture pins.
- Counting the number of dead statements, or ranking them: the rule reports the call site once and the span is the
  first dead statement.
- Assertions after a promise-returning test that never calls `done`, and any ordering across functions or files.
- Whether the runner actually honours `done` (Mocha, Jasmine, Jest legacy, `vitest` callback style); the rule treats the
  parameter name as the signal.

## Trace

Per S10:

```json
{
  "tracker": "issue",
  "issue": "<n>",
  "repository": "borjalofe/biome-quality",
  "branch": "issue/<n>-no-code-after-done"
}
```

`<n>` is `TBD at publication`, as is `<sha>` in `~/.gentle-shell/agent/trace/<sha>.json`, where `<sha>` is the head
commit of the branch when the record is written. Branch `issue/<n>-no-code-after-done`, pull request body with
`Closes #<n>`. The trace record is written through the publisher script; this document authorizes no tracker write.
