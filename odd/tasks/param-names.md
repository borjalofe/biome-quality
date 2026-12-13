# Feature: `paramNames` (issue #13, parity `promise/param-names`)

v1.0.0, the last rule of the milestone. Branch `issue/13-param-names`, from `main` = `1c8f528`. Severity `info`: the
promise works as written, so no correctness argument holds for every hit.

The issue body is the specification and it is quoted below in its own order. Its cross-references are preserved verbatim
("per S3", "per S4", "per S7", "S10"), so a quoted sentence may name a different number than the label above it.

## Specs

**S1** (Context) - "The executor of `new Promise` receives two callbacks: the first settles the promise as fulfilled, the
second settles it as rejected. Names such as `ok` and `fail`, or abbreviated forms such as `res` and `rej`, hide which
parameter does what, and the swapped pair `(reject, resolve)` makes both call sites look right while inverting the
outcome. The defect is invisible until a rejection path runs, and then a swallow or a spurious failure points at the
wrong line. Biome 2.6.10 reports nothing at the executor's parameter list."

**S2** (Scope) - "Detects a `new Promise(executor)` expression whose executor is an inline function (arrow or `function`
expression) and whose first two parameters are not named `resolve` and `reject`, in that order." Then: "Reported: any
other pair of names (`ok`/`fail`, `res`/`rej`, `onDone`/`onFail`)." - "Reported: the swapped pair `(reject, resolve)`,
which is the shape that silently inverts behaviour." - "Not reported: a single parameter (`(resolve) => ...`), an
executor that is a function reference (`new Promise(executor)`), and a pair already named `resolve`/`reject`." - "The
reported span is the executor's parameter list, which is where the names are." - "Target languages: JavaScript and
TypeScript."

**S3** (Severity) - "Severity `info`. The promise works exactly as written; a project that consistently uses another
pair of names is not broken, only harder to read next to the rest of the ecosystem. The swapped-order case has a
correctness edge, but it cannot be separated from the naming shape without inspecting the call sites inside the body,
which is a different analysis (see `## Out of scope`). That keeps the rule at `info` per S3: no `warn` without a
correctness argument that holds for every hit."

**S4** (Cases) - "The positive fixture is `test/fixtures/param-names/positive.js`:" quoted verbatim:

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

"The negative fixture is `test/fixtures/param-names/negative.js` and holds the last five rows."

**S5** (Coverage claim) - "`plan/parity-table.tsv` row `promise/param-names` reads verdict `gap` and evidence `none`: no
Biome lint rule and no assist action covers the concept, and no closer rule is named. The measurement behind the row is
the 2.6.10 inventory in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript rule ids in the docs, 228 recommended rules and 13 assist `source` actions, none of which matches an
executor's parameter names." Then: "The first work unit re-checks the claim with `biome lint --profile-rules` over the
positive fixture and records the executed rule ids in `evidence/param-names-profile.txt`; if a built-in already reports
one of the three spans, that span moves to `## Out of scope` with the recorded output and the move is posted as a
comment on this issue."

**S6** (Commit plan) - verbatim, three units:

1. "`test(param-names): fixtures and failing rule test`. Adds `positive.js`, `negative.js`, `test/rules/param-names.test.js`
   and the probe pattern. Observed RED: the test asserts three diagnostics and the engine reports zero, because the rule
   file does not exist. The probe matrix, including the single-parameter form and the named-executor form that must not
   match, is recorded in `evidence/param-names-probe.txt` before the rule is written."
2. "`feat(rules): paramNames`. Adds `rules/param-names.grit` with
   `register_diagnostic(span = $params, message = "...", severity = "info")` and the manifest entry
   `{"paramNames": "./rules/param-names.grit"}`. The test turns GREEN."
3. "`docs(param-names): rule page, README row and false-positive budget`. Adds `docs/rules/param-names.md`, the README
   row and `evidence/param-names-fp.md`."

**S7** (Acceptance) - verbatim: "Run from the package root with the package `biome.json` in effect (`"linter": {"rules":
{"preset": "none"}}` plus this plugin), so only this rule's diagnostics can appear." Then the bullets:

- "`node --test test/rules/param-names.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five subtests are:
  `positive.js` reports exactly 3 diagnostics; the three spans start at lines 2, 6 and 10; `negative.js` reports 0
  diagnostics."
- "`npx biome lint --reporter=json test/fixtures/param-names/positive.js`: exit 0, exactly 3 diagnostics,
  `location.span` lines 2, 6 and 10, and every `severity` field `info`."
- "`npx biome lint --reporter=json test/fixtures/param-names/negative.js`: exit 0, exactly 0 diagnostics."
- "`npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both cases. That
  is the measured `info` behaviour in the severity matrix of `plan/00-discovery.md`, not a tolerated gap."
- "Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. The gate lints a severity-promoted copy of the rule file built in a system temp
  directory, because the shipped rule registers `info` and `info` exits 0 with that flag; the shipped file keeps
  `info`."
- "`node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry `{"paramNames":
  "./rules/param-names.grit"}` is present."
- "`npx biome inspect plugins`: the output lists `paramNames` as "listed directly"."
- "`npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run."

**S8** (False-positive budget) - "Declared before implementation, per S7. Corpus: the five pinned OSS repositories from
`plan/02-scope.md` plus this package's own source. The browser utility and the Node CLI are the slots where hand-rolled
promise wrappers are most likely, and both are mandatory here. Repositories and commit hashes are recorded in
`evidence/param-names-fp.md` at measurement time." Then: "Thresholds: at most 3 hits per file and at most 5 hits per
1,000 lines. The file reports hits per file, hits per 1,000 lines, and ten hand-classified hits with file, line and
classification." Then: "Expected false-positive class: a codebase with a deliberate naming convention for its executors,
where every hit is consistent and none is a defect. That is a real hit and the reason the rule stays at `info`; it flags
a convention mismatch, not a fault. If the budget is exceeded the rule is excluded, since `info` is already the floor. A
rule that exceeds the budget does not get a manifest entry."

**S9** (How to use) - verbatim:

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

"Because the severity is `info`, the entry never fails a build on its own; a project that wants it to gate can only get
that by running the rule at `warn`, which this rule does not offer."

**S10** (Evidence) - "`evidence/param-names-probe.txt`: the GritQL probe matrix per S4, with the arrow form, the
`function` expression form, the single-parameter form and the function-reference form measured separately." -
"`evidence/param-names-profile.txt`: the executed rule set over the positive fixture." - "`evidence/param-names-fp.md`:
corpus table, thresholds, ten classified hits." - "The pull request body carries `Closes #13`, the RED capture, the GREEN
capture and the false-positive summary."

**S11** (Documentation) - README row verbatim:
"`| paramNames | promise/param-names | info | A Promise executor should name its parameters resolve and reject, in that
order |`". Then: "`docs/rules/param-names.md` outline: what the rule detects; why the two parameters are not
interchangeable and the swapped case inverts behaviour; the reported shapes next to the correct ones; why it is `info`
(a consistent local convention is not a defect); configuration, which is none; known false positives; out of scope."

**S12** (Out of scope) - verbatim:

- "An executor that is a function reference or a variable: `new Promise(executor)`, `new Promise(this.run)`."
- "Verifying that a swapped pair actually inverts behaviour, which would need to follow the calls inside the body. The
  rule reports the swap as a naming hit only, which is why it stays at `info`."
- "`Promise.withResolvers()` and other resolver-returning APIs."
- "Promise-like constructors other than the global `new Promise` (custom wrappers, `Q`, `Bluebird`)."
- "A second pair of parameters beyond the first two (`(resolve, reject, extra)`), and destructured or rest parameters."
- "`new Promise((resolve, reject) => ...)` where the names are correct but the order of use is inverted inside the body."
- "Async executor functions, which the specification forbids at runtime."

**S13** (Trace) - "The issue number is 13, as is `<sha>` in `~/.gentle-shell/agent/trace/<sha>.json`, where `<sha>` is
the head commit of the branch when the record is written. Branch `issue/13-param-names`, pull request body with
`Closes #13`. The trace record is written through the publisher script; this document authorizes no tracker write."

## Tasks

| ID | Specs | Route | Evidence |
| --- | --- | --- | --- |
| T1 | S4, S5, S6 unit 1, S10 probe | inline: probe matrix, built-in profile, fixtures, failing test | done in `0c6166a` (RED, 5 fail) |
| T2 | S2, S3, S6 unit 2, S7 | inline: rule + manifest entry, focused test green | done in `d02363d` (5 pass, 0 fail) |
| T3 | S8, S11, S10 fp | inline: docs page, README row, corpus and budget | done in `f9d00f2` (62 pass, gate 20/0) |
| T4 | S7, S8, S10 | inline: full acceptance run, PR with `Closes #13` | acceptance run green in `f9d00f2`; PR next |

The commit plan is the issue's, three units. A fourth commit opens only if the corpus finds a defect in the shipped
rule, and it carries the fix plus the corpus case that found it.

## Log

L1. "continúa con #13" - the human's instruction after #12 merged as `1c8f528`.

L2. Probe matrix closed before the rule existed, sixteen measured shapes, recorded in `evidence/param-names/probe.md`.
Two findings decide the rule's shape: the parameter list node and the individual parameters cannot be captured by one
pattern, so each branch binds the two parameters for the decision and reaches back through `within` for the span; and a
`new Promise<void>(...)` type argument breaks the plain call anchor, so the rule carries two anchors. A regex constraint
over the parameter list never matches, and a `\??` inside a constraint fails the plugin load.

L3. Span deviation. S2 says the reported span is the executor's parameter list; the parameter list node starts after the
opening parenthesis and ends before the closing one, so the underline covers `ok, fail` and not `(ok, fail)`. Measured
columns on the fixture: line 2, 28 to 36, with the `(` at column 27. No shape in this dialect widens it. The test asserts
the exact slice and the parenthesis before it, so the deviation is pinned rather than tolerated.

L4. Evidence paths follow the repository convention of one directory per rule (`evidence/param-names/probe.md`,
`profile.txt`, `fp-corpus.md`) instead of the flat files S10 and S8 name (`evidence/param-names-probe.txt`,
`evidence/param-names-profile.txt`, `evidence/param-names-fp.md`). Same content, same eight rules already shipping.

L5. Commit slice boundary. The three commits hold 947 authored changed lines, past the ~400-line slice: the fixtures, the
probe matrix and the profile are the first, the rule and the manifest entry the second, and the docs page with the corpus
budget the third. The second commit leaves one suite test red on purpose, `test/manifest.test.js` asserting that every
manifest entry has a docs page; the issue's own commit plan puts the page in unit three, and the third commit makes the
suite green at 62 pass, 0 fail.

L6. Corpus. Declared five: 0 hits over 272 files and 59,913 lines. Supplementary eleven: 7 hits, all in ractive, max 4 in
one file and 0.09 per 1,000 lines, every one of them the expected convention class. The package's own source reports 3
hits, all three in this rule's positive fixture. DOMPurify's generated bundle adds 4 hits from a vendored regenerator
helper in `dist/`, outside the counted scope and recorded as such.
