# noUselessPromiseResolveReject (issue #4)

Large ODD task: one `[UPDATE]` issue equals one tracked task equals one pull request.
Specification: issue #4 of `borjalofe/biome-quality`. Its body is authoritative and this
document does not restate it; where they disagree, the issue wins.

## Specs

- **S1 - Purpose and cost.** Reports a `Promise.resolve` or `Promise.reject` wrapper that sits in a position an
  `async` function already adopts, because the wrapper adds a promise object and a microtask deadline, not a different
  outcome. Issue #4, `## Context`.
- **S2 - Detected shape.** Inside an `async` function: `return Promise.resolve(value)`, `return Promise.reject(error)`,
  a concise `async` arrow body (`async () => Promise.resolve(value)`), an `async` method, and the same calls inside a
  `try` block. The span is the `Promise.resolve` or `Promise.reject` member expression, so the reported line is the
  line that carries the call. Four adopted positions, one alternation per position. Issue #4, `## Scope`.
- **S3 - Not detected, by construction.** The same call in a non-async function, stored in a variable, passed as an
  argument, awaited into a variable, or inside a `.then`/`.catch`/`.finally` callback. Issue #4, `## Scope` and
  `## Cases`.
- **S4 - Severity `info`.** No correctness consequence, so exit 0 with and without `--error-on-warnings`; the shipped
  file keeps `info`, and the fixture gate lints the severity-promoted copy from T1's harness. Issue #4, `## Scope`.
- **S5 - Fixtures, byte-exact.** `test/fixtures/no-useless-promise-resolve-reject/positive.js` (31 lines, diagnostics
  on 3, 9, 15, 20, 27) and `test/fixtures/no-useless-promise-resolve-reject/negative.js` (32 lines, zero diagnostics),
  with the exact contents in the code blocks of issue #4, `## Cases`. Not a byte may differ. The table in that section
  is the per-case expectation.
- **S6 - Commit plan.** Four Conventional Commits, the first observing RED: `test(rules): expect
  noUselessPromiseResolveReject diagnostics`, `feat(rules): noUselessPromiseResolveReject`, `docs: document
  noUselessPromiseResolveReject`, `test: record the false-positive budget for noUselessPromiseResolveReject`. Issue #4,
  `## Commit plan`.
- **S7 - Acceptance.** Nine criteria with their observed results, quoted literally in issue #4, `## Acceptance`. In
  particular `npm test` prints `# pass 14`, the focused file `# pass 4`, the positive fixture reports exactly 5
  diagnostics on lines 3, 9, 15, 20 and 27 under both lint invocations, the negative fixture reports none, the manifest
  suite prints `# pass 2`, `npm run lint:fixture` prints one line per fixture, `npx biome inspect plugins` reports a
  plugin rule count of 3 and contains `noUselessPromiseResolveReject (listed directly)`, and the GitHub Actions run on
  the pull request head is green on Node 22.
- **S8 - False-positive budget.** The five pinned repositories in `evidence/corpus.md` plus this package's own source.
  Per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits with `path:line`, classification and one
  line of reasoning. Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 per 1,000 lines excludes the
  rule, and it never ships at `warn`. Declared at `info`, so an over-budget measurement can only exclude it, and that
  decision is posted as a comment on issue #4 and mirrored in the evidence file. Expected classes: a deliberate
  adoption boundary (debatable), a wrapper kept so the value is not unwrapped twice (debatable), an unneeded resolve in
  an async body (true positive). Issue #4, `## False-positive budget`.
- **S9 - Documentation.** README row `| `noUselessPromiseResolveReject` | `unicorn/no-useless-promise-resolve-reject`
  | `info` | A `Promise.resolve` or `Promise.reject` wrapper inside an async function's adopted position. |` appended
  to the existing table, and `docs/rules/no-useless-promise-resolve-reject.md` with the nine sections in the order
  issue #4 fixes: what it reports; why it matters; examples; severity `info` and why it never fails a build; known
  false negatives and bypasses; how to enable it; evidence links; related Biome rules (none, parity row `gap`);
  licensing note. Issue #4, `## Documentation`.
- **S10 - Out of scope.** The eight bullets of issue #4, `## Out of scope`: non-async functions; non-adopted positions;
  `.then`/`.catch`/`.finally` callbacks; `yield` in async generators; concise arrows with more than one parameter,
  destructured parameters or defaults; a shadowed or patched `Promise` binding; rewriting `reject` to `throw`; and any
  dataflow question.
- **S11 - Evidence.** `evidence/no-useless-promise-resolve-reject/probe.md` with the RED output, `npx biome inspect
  plugins` output, positive and negative lint output with spans, exit codes with and without `--error-on-warnings`,
  `biome lint --profile-rules` output, and the exact config and manifest entries; plus
  `evidence/no-useless-promise-resolve-reject/fp-corpus.md`. Issue #4, `## Evidence`.
- **S12 - Re-check the parity verdict.** `npx biome lint --profile-rules` over the positive fixture with the
  fixture-local `biome.json` (plugin entry plus `linter.rules.preset: "none"`) must show the plugin rule as the only
  rule executing on lines 3, 9, 15, 20 and 27. Output goes to `probe.md`. Issue #4, `## Why Biome 2.6.10 does not
  cover it`.
- **S13 - Trace.** Trace declaration `{"tracker":"issue","issue":4,"repository":"borjalofe/biome-quality","branch":
  "issue/4-no-useless-promise-resolve-reject"}`, branch `issue/4-no-useless-promise-resolve-reject`, pull request body
  carrying `Closes #4` with the default branch as base, and tracker writes only through
  `publish_issues.py`. Issue #4, `## Trace`.

## Tasks

| Task | Specs | Route | Commit |
| --- | --- | --- | --- |
| T1 | S5, S6, S7 | parent inline | `6f43339` |
| T2 | S2, S3, S4, S12 | parent inline | `6181c0b` |
| T3 | S9, S11 | parent inline | `c9d535c` |
| T4 | S8 | parent inline | `6b8558d` |

## Verification

| Spec | Verdict | Evidence |
| --- | --- | --- |
| S1 | met | Rule header and `docs/rules/no-useless-promise-resolve-reject.md`, `## Why it matters`: the wrapper adds an object and a microtask deadline, not a different outcome. |
| S2 | met | Four branches in `rules/no-useless-promise-resolve-reject.grit`; spans from the JSON reporter are `3:10-3:25`, `9:12-9:26`, `15:38-15:53`, `20:12-20:27`, `27:12-27:27`, 15 characters each, so the underline is the member expression and stops before the argument. The `try` case is positive line 27. |
| S3 | met | Negative fixture: 0 diagnostics, exit 0. Separate probe over non-async `adopt`, a stored promise and an awaited variable: 0 diagnostics. |
| S4 | met | `positive.js` exit 0 with and without `--error-on-warnings`; `negative.js` exit 0 both ways; the fixture gate promotes `severity="info"` to `warn` in a throwaway copy and still sees 5 diagnostics. |
| S5 | met | Both fixtures written from the issue's code blocks by script, not by hand: 31 and 32 lines, trailing newline, diagnostics on 3, 9, 15, 20, 27. |
| S6 | met with deviation | Commits `test(rules): expect noUselessPromiseResolveReject diagnostics`, `feat(rules): noUselessPromiseResolveReject`, `docs: document noUselessPromiseResolveReject` as planned; the fourth is `docs(evidence): record the false-positive budget for noUselessPromiseResolveReject` instead of `test: ...`, because it is a markdown measurement, not a test. |
| S7 | met except CI | `npm test` `# tests 14 / # pass 14 / # fail 0`; focused `# pass 4`; manifest `# pass 2`; `npm run lint:fixture` prints six lines and `fixture gate: 6 files checked, 0 failures`; `npx biome inspect plugins` prints `The configuration enables 3 plugin rules.` and `noUselessPromiseResolveReject (listed directly)`; positive fixture 5 diagnostics under both invocations, negative 0. The CI run on the pull request head is recorded in the publication comment. |
| S8 | met with deviation | `evidence/no-useless-promise-resolve-reject/fp-corpus.md`: 126 files and 29,067 lines across the five pinned repositories, 0 hits, so 0.000 per file and 0.000 per 1,000 lines; every clone proved the plugin loaded with a probe file that produced exactly one diagnostic. The corpus contains only 2 `Promise.resolve`/`Promise.reject` calls and both sit in non-async code. A supplementary corpus of four more published packages added 198 files and 25,648 lines with 0 hits. Ten corpus hits do not exist to classify, so the file classifies fifteen rows instead: the 5 deliberate fixture hits, 5 probed shapes and 5 measured non-hits. |
| S9 | met | README row appended verbatim from S9 and the three documentation paths listed; `docs/rules/no-useless-promise-resolve-reject.md` has the nine sections in the fixed order. |
| S10 | met with deviation | Non-async functions, non-adopted positions, `.then`/`.catch`/`.finally`, `yield`, a shadowed binding, rewriting `reject` to `throw` and every dataflow question stay out. The arrow forms the issue declared out of scope (several parameters, destructured, defaulted) and `Promise.resolve()` with no argument are reported, because none of them is a false positive. |
| S11 | met | `evidence/no-useless-promise-resolve-reject/probe.md` carries the RED output, the plugin inventory, the positive and negative lint output with spans, the four exit codes, the rule profile, the presets re-check, the dialect probes and the exact config and manifest entries; `fp-corpus.md` carries the budget. |
| S12 | met with nuance | `--profile-rules` lists `plugin/biome-quality/noUselessPromiseResolveReject` as the rule that reports on those five lines; the profile also lists `correctness/noDuplicatePrivateClassMembers` and `correctness/noTypeOnlyImportAttributes`, which run on the file under the fixture's `preset: "none"` and report nothing. The only diagnostics inside the five lines are the plugin's, and a preset re-check in a scratch copy confirms no built-in reports them: `recommended` reports nothing, `all` reports only `correctness/noUndeclaredVariables` on lines 3, 15 and 27 for the fixture's undeclared helpers. |
| S13 | met | Trace declared for issue 4 and branch `issue/4-no-useless-promise-resolve-reject`; no tracker write went through anything but the publisher path this feature never needed. The pull request carries `Closes #4` against the default branch. |

## Deviations

1. The fourth commit is a `docs(evidence)` commit, not the `test:` commit S6 named, because the false-positive
   budget is a markdown measurement and no test changes in it.
2. The false-positive budget cannot classify ten corpus hits: the pinned five produce none, so the file classifies
   fifteen rows of deliberate and probed shapes instead, and states the zero explicitly. Same resolution issue #3
   recorded and issue #3's acceptance accepted.
3. The rule reports three arrow shapes the issue declared out of scope (several parameters, destructured, defaulted)
   and `Promise.resolve()` with no argument. All four are true positives; narrowing the arrow branch to one simple
   parameter would be artificial. Posted on issue #4.
4. `--profile-rules` cannot literally show the plugin as the only rule executing: two built-in correctness rules
   execute on the file under `preset: "none"` and report nothing. The evidence states the nuance and adds the preset
   re-check instead of claiming a cleaner result than the tool prints.
5. Known false positive kept and documented: `within` matches any enclosing async function, so a `return
   Promise.resolve(value)` inside a plain function nested in an async one is reported. The dialect has no
   innermost-function predicate, and excluding plain functions by pattern would exclude the async forms too, because
   `function $name($params)` also matches them.
6. Known false negative kept and documented: a block-bodied async arrow, `async () => { return ... }`, because the
   arrow branch binds a concise body only, and a wrapper inside a non-async `.then`, `.catch` or `.finally`
   callback, because no adopting function encloses it.
7. The native review approved the candidate and left ten advisory findings. Two factual errors it found are fixed
   here: the probe evidence called every span 15 characters and `Promise.resolve` 14 characters long, while the
   member expressions are 15 and 14 characters, and the rule header, the rule page and the budget file said
   wrappers handed to `.then`, `.catch` or `.finally` are never reported, while an async callback there is reported.
   Both were re-probed before the correction (`evidence/no-useless-promise-resolve-reject/probe.md`, section 9).
   The remaining eight are advisory and stay as later work: the single message reusing `throw error` for the
   rejection branch, the fourfold duplication of the diagnostic registration, and the missing regression tests for
   the documented boundaries, which cannot enter the byte-exact fixture pair.

## Slice

804 authored changed lines in 6 commits, above the ~400-line review slice, delivered as one pull request with a
reading guide over the commits instead of chained pull requests, which is the shape issue #3 used and its review
accepted. The feature document is the last commit and the review corrections follow it.

## Log

L1 (user, verbatim): "#34 mergeada, continua con #4"
L2 (agent, evidence): pinned corpus measured at 0 hits / 126 files / 29,067 lines; 2 `Promise.resolve` occurrences in
the corpus, both in non-async code; supplementary measurement 0 hits / 198 files / 25,648 lines across axios,
node-fetch, p-limit and p-retry.
L3 (agent, decision): keep the broader arrow coverage rather than narrowing to the declared subset, and post it on
issue #4 as a deviation instead of silently exceeding the declared scope.
L4 (agent, evidence): native review `review-7a874351f8a58f01` approved the candidate at 12 files and 781 lines
(risk, readability and reliability lenses), with ten non-blocking findings; the acknowledgement burned the receipt.
L5 (agent, decision): fix the two factual errors the review found (span widths, callback boundary) in two docs files,
the rule header and the budget file, after re-probing both claims; leave the eight advisory findings as later work,
since the message wording, the branch duplication and the boundary tests change the rule or its fixtures and would
need their own candidate.
L6 (agent, decision): the shared message this document lists as later work was split per member in issue #37,
`feat(rules): split the noUselessPromiseResolveReject message per member`. The resolve side keeps the adoption
message; the reject side states that the rejection is adopted and names the `try` boundary where `return
Promise.reject(error)` stops being equivalent to `throw error`. Span, severity and reported positions are
unchanged, and `test/rules/no-useless-promise-resolve-reject.test.js` now asserts both texts.
