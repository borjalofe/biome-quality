# noCodeAfterDone (issue #12)

Session trace for issue #12, parity `sonarjs/no-code-after-done`. The issue body is the specification and wins over this
document; `## Specs` quotes it verbatim, `## Tasks` and `## Log` are session-level.

Milestone v1.0.0. Branch `issue/12-no-code-after-done`, base `bd368c6` (merge of PR #48).

## Specs

**S1** (Context) - "A callback test that takes `done` ends when `done()` returns; the runner has already recorded a pass
and torn the test down, so every statement after the call is dead code. The assertions in that dead tail never run, the
suite stays green, and a regression the test was written to catch ships undetected. The failure mode is worse than a
failing test: the test reports success while verifying nothing after the call. Biome 2.6.10 reports nothing at those
statements."

**S2** (Scope) - "Detects statements that follow a `done()` call statement inside a function that declares `done` as one
of its parameters." Then, verbatim: "The call must be a statement of the form `done();` or `done($arg);`." - "The
enclosing function whose parameter list contains `done` is the callback boundary; the call may sit inside a nested
closure within it." - "The reported span is the first statement after the call, and the message names the call line." -
"A `done()` call that is the last statement of its block is not reported: `if (...) { done(); return; }` reports nothing
when `done()` is the last statement of that block."

**S3** (Not detected) - "Not detected: a `done` that is a local variable or a parameter of a function that does not take
one (the known false-positive class), `done` passed as a value (`subscribe(done)`), and a `done()` call in a body with no
statement after it." Then: "Target languages: JavaScript and TypeScript, test files included."

**S4** (Severity) - "Severity `warn`. Correctness argument: the assertions after `done()` never execute, so a passing
test gives false assurance instead of a failure. That is a defect in the verification the project depends on, and it
fails a build only where the project runs `biome lint --error-on-warnings` (S3)."

**S5** (Cases) - the positive fixture is `test/fixtures/no-code-after-done/positive.js`, quoted verbatim:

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

The table, verbatim:

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `done();` then `expect(saved).toBe(true);` | reports line 5, span covers `expect(saved).toBe(true);`, message names line 4 | the assertion is the whole point of the test and it can never run |
| `done();` inside the loader callback, then `expect(data).toHaveLength(3);` | reports line 12, span covers the `expect` statement, message names line 11 | the call sits in a nested closure, so the report must follow the closure, not the outer callback header |
| the same call followed by two statements (`expect`, then `cleanup`) | one report at line 12, not two | the defect is the `done()` call site; counting statements would multiply one fix into a noisy list |
| `done();` as the last statement of the callback | no report | nothing follows, the callback ends where it should |
| `if (!ready) { done(); }` followed by `finish();` | no report | `finish()` runs when the guard does not fire; it is not after the `done()` statement in the same block |
| `const done = makeDone(); done(); cleanup();` inside a callback that takes no `done` | no report | the binding is a local helper, the declared false-positive class |
| `subscribe(done);` | no report | a value reference, not a call |

"The negative fixture is `test/fixtures/no-code-after-done/negative.js` and holds the last four rows."

**S6** (Coverage claim and probe duty) - "`plan/parity-table.tsv` row `sonarjs/no-code-after-done` reads verdict `gap`
and evidence `none`: no Biome lint rule and no assist action covers the concept, and no closer rule is named." Then:
"S14 excludes rules that need an ordering pass over a file; this rule needs no such pass, only the sequence of statements
inside a single block, and that is the shape the first work unit has to prove." Then: "The probe therefore measures two
forms separately and records both in `evidence/no-code-after-done-probe.txt`: the adjacency form, which matches only an
immediately following statement, and the sequence form, which binds the statements before and after the call and covers
the table above. The Cases table is valid only under the sequence form; if the probe shows it cannot be expressed, the
non-adjacent rows move to `## Out of scope` with the recorded probe output and the move is posted as a comment on this
issue, because a rule that silently detects only the adjacent case would understate what it covers."

**S7** (Commit plan) - verbatim, three units: "1. `test(no-code-after-done): fixtures and failing rule test`. Adds
`positive.js`, `negative.js`, `test/rules/no-code-after-done.test.js` and the probe pattern. Observed RED: the test
asserts two diagnostics and the engine reports zero, because the rule file does not exist. The probe matrix for both
forms is recorded in `evidence/no-code-after-done-probe.txt` before any rule file is written." - "2. `feat(rules):
noCodeAfterDone`. Adds `rules/no-code-after-done.grit` with `register_diagnostic(span = $after, message = "...",
severity = "warn")`, where `$after` is the first statement following the call, and the manifest entry
`{"noCodeAfterDone": "./rules/no-code-after-done.grit"}`. The test turns GREEN." - "3. `docs(no-code-after-done): rule
page, README row and false-positive budget`. Adds `docs/rules/no-code-after-done.md`, the README row and
`evidence/no-code-after-done-fp.md`."

**S8** (Acceptance) - verbatim: "Run from the package root with the package `biome.json` in effect (`"linter": {"rules":
{"preset": "none"}}` plus this plugin), so only this rule's diagnostics can appear." Then the nine bullets:
"`node --test test/rules/no-code-after-done.test.js`: exit 0, prints `# pass 4` and `# fail 0`. The four subtests are:
`positive.js` reports exactly 2 diagnostics; the two spans start at lines 5 and 12; `negative.js` reports 0
diagnostics." - "`npx biome lint --reporter=json test/fixtures/no-code-after-done/positive.js`: exit 0, exactly 2
diagnostics, `location.span` lines 5 and 12, and every `severity` field `warn`." - "`npx biome lint
--error-on-warnings test/fixtures/no-code-after-done/positive.js`: exit 1." - "`npx biome lint --reporter=json
test/fixtures/no-code-after-done/negative.js`: exit 0, exactly 0 diagnostics." - "`npx biome lint --error-on-warnings
test/fixtures/no-code-after-done/negative.js`: exit 0." - "Fixture gate inherited from T1 (`npm run lint:fixture`):
overall exit 0, and inside it the positive fixture exits 1 under `--error-on-warnings`." - "`node --test
test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
`node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry `{"noCodeAfterDone":
"./rules/no-code-after-done.grit"}` is present." - "`npx biome inspect plugins`: the output lists `noCodeAfterDone` as
"listed directly"." - "`npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on
the parent commit plus 4, the number of assertions this issue adds. The parent-commit count is quoted in the PR body
from the RED run."

**S9** (False-positive budget) - "Declared before implementation, per S7. Corpus: the five pinned OSS repositories from
`plan/02-scope.md` plus this package's own source. The test-heavy project is mandatory here, because `done` callbacks
are concentrated in older test suites, and the Node CLI is the second slot where callback tests survive. Repositories
and commit hashes are recorded in `evidence/no-code-after-done-fp.md` at measurement time." Then: "Thresholds: at most 3
hits per file and at most 5 hits per 1,000 lines. The file reports hits per file, hits per 1,000 lines, and ten
hand-classified hits with file, line and classification." Then: "Expected false-positive class: a project that passes
its own `done`-named helper into a callback, so the call ends a local operation rather than the test. The fixture's
negative case for a locally declared `done` covers the shape the pattern can see; a helper injected from the outer scope
needs the parameter check the rule requires, and hits that survive that check are the ones to classify. If the budget is
exceeded the rule drops to `info` and the correctness argument is withdrawn from the rule file; it never ships at `warn`
with an exceeded budget. If it is exceeded at `info` as well, the rule is excluded and the measurement is attached to
the pull request."

**S10** (How to use) - verbatim:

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

Then: "Test files only in practice: the rule fires only inside a function that takes `done`, and production callbacks
almost never name that parameter. No `overrides` entry is needed."

**S11** (Evidence) - "`evidence/no-code-after-done-probe.txt`: the GritQL probe matrix per S4, with the adjacency form
and the sequence form measured separately, plus the variant that matches nothing because it omits the braces." -
"`evidence/no-code-after-done-fp.md`: corpus table, thresholds, ten classified hits." - "The pull request body carries
`Closes #12`, the RED capture, the GREEN capture and the false-positive summary."

## Tasks

| ID | Spec | Route | Commit |
| --- | --- | --- | --- |
| T1 | S5, S6, S7 unit 1, S11 probe | inline: probe matrix, fixtures, failing test, probe evidence | pending |
| T2 | S2, S3, S4, S7 unit 2, S8 | inline: rule + manifest entry, focused test green | pending |
| T3 | S9, S11 fp | inline: docs page, README row, corpus and budget | pending |
| T4 | S8, S11 | inline: full acceptance run, PR with Closes #12 | pending |

Slice boundary: the three commits of S7 plus a fourth only if the corpus finds a defect worth its own commit.

## Log

L1. "#48 está mergeada, continúa con #12" - the pull request for issue #11 merged as `bd368c6`, so #12 starts from that
commit on a new branch, as one issue = one branch = one pull request.
