# preferPromiseShorthand (issue #3)

Large ODD task: one `[UPDATE]` issue equals one tracked task equals one pull request.
Specification: issue #3 of `borjalofe/biome-quality`. Its body is authoritative and this
document does not restate it; where they disagree, the issue wins.

## Specs

- **S1 - Purpose and cost.** Reports `new Promise((resolve) => resolve(value))` and the `reject` branch, because the
  executor carries no decision. Issue #3, `## Context`.
- **S2 - Detected shape.** A `new Promise(executor)` whose executor is a function or arrow with a body of exactly one
  expression statement, that statement calling one of the executor's own parameter names with exactly one argument.
  Executor forms: concise arrow, block arrow, function expression. Span is the `new Promise` expression. Issue #3,
  `## Scope`.
- **S3 - Severity `info`.** No behavior changes, so it must never fail a build; exit 0 with and without
  `--error-on-warnings`. Issue #3, `## Scope` and `## Cases`.
- **S4 - Fixtures, byte-exact.** `test/fixtures/prefer-promise-shorthand/positive.js` (25 lines, diagnostics on 3, 8,
  15, 22) and `test/fixtures/prefer-promise-shorthand/negative.js` (30 lines, zero diagnostics), with the exact
  contents in the code blocks of issue #3, `## Cases`. Not a byte may differ. The table in that section is the
  per-case expectation.
- **S5 - Commit plan.** Four Conventional Commits, the first observing RED: `test(rules): expect preferPromiseShorthand
  diagnostics`, `feat(rules): preferPromiseShorthand`, `docs: document preferPromiseShorthand`, `test: record the
  false-positive budget for preferPromiseShorthand`. Issue #3, `## Commit plan`.
- **S6 - Acceptance.** Nine commands with their observed results, quoted literally in issue #3, `## Acceptance`. In
  particular `npm test` prints `# pass 10`, the focused file `# pass 4`, the positive fixture reports exactly 4
  diagnostics on lines 3, 8, 15 and 22 under both lint invocations, the negative fixture reports none, the manifest
  suite prints `# pass 2`, `npm run lint:fixture` prints one line per fixture, `npx biome inspect plugins` reports a
  plugin rule count of 2 and contains `preferPromiseShorthand (listed directly)`, and the GitHub Actions run on the
  pull request head is green on Node 22.
- **S7 - False-positive budget.** The five pinned repositories in `evidence/corpus.md` plus this package's own source.
  Per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits with `path:line`, classification and one
  line of reasoning. Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 per 1,000 lines excludes the
  rule, and it never ships at `warn`. Declared at `info`, so an over-budget measurement can only exclude it, and that
  decision is posted as a comment on issue #3 and mirrored in the evidence file. Issue #3, `## False-positive budget`.
- **S8 - Documentation.** README row `| `preferPromiseShorthand` | `sonarjs/prefer-promise-shorthand` | `info` | A
  `new Promise` executor whose body only forwards one value. |` appended to the existing table, and
  `docs/rules/prefer-promise-shorthand.md` with the nine sections in the order issue #3 fixes: what it reports; why it
  matters; examples; severity `info` and why it never fails a build; known false negatives and bypasses; how to enable
  it; evidence links; related Biome rules (none, parity row `gap`); licensing note. Issue #3, `## Documentation`.
- **S9 - Out of scope.** The eight bullets of issue #3, `## Out of scope`: zero- and two-argument forwards,
  multi-statement and conditional executors, shadowed or patched `Promise`, executors passed in, promisification
  helpers, `new Promise<void>(...)` beyond what the probe records, no autofixes, and no dataflow.
- **S10 - Trace.** Issue 3, repository `borjalofe/biome-quality`, branch `issue/3-prefer-promise-shorthand`, pull
  request body carrying `Closes #3`, base `main`. Tracker writes only through
  `python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py`. Issue #3, `## Trace`.

## Tasks

| ID | Specs | Route | Commit |
| --- | --- | --- | --- |
| T1 | S4, S6 | parent inline | `04b468c` `test(rules): expect preferPromiseShorthand diagnostics` |
| T2 | S2, S3 | parent inline | `c86a387` `feat(rules): preferPromiseShorthand` |
| T3 | S8 | parent inline (deviation L5) | `95c208f` `docs: document preferPromiseShorthand` |
| T4 | S7 | parent inline (deviation L5) | `aa1b5b4` `test: record the false-positive budget for preferPromiseShorthand` |

## Log

L1 (human, request, verbatim): "#33 mergeada, continua con #3"

L2 (parent, prior state): pull request #33 merged as `9b4aea4b2c664437ab689b513efc661a11e7ed29`, issue #2 closed,
`main` fast-forwarded to it. The harness, the fixture gate, the manifest validation, CI and the pre-commit hook come
from that issue.

L3 (parent, harness finding): `test/fixture-gate.mjs` already copies each rule into a temp package with every
`severity = "info"` promoted to `severity = "warn"` before linting the positive fixture with `--error-on-warnings`.
That is the mechanism S6 asks for, so no harness change is needed and the shipped file keeps `info`.

L4 (parent, probe result): the executor shape needs three branches, not one. A call pattern inside a block body
matches nothing in this dialect, and `$statements` binds a list node whose text is empty, so the block arrow and the
function expression are identified by a regex over the executor's own text while the concise arrow binds the call
node directly. The table of probes is in `evidence/prefer-promise-shorthand/probe.md`, `## 7`.

L5 (parent, routing deviation): T3 and T4 were declared `delegated writer` in the plan above and were executed by the
parent inline instead. Neither fires a delegation trigger on its own: T3 is documentation for a rule the parent had
just written, and T4 is one measurement procedure over five existing clones plus one evidence file. Splitting them
into two writers would have cost more context than it saved. Recorded because the plan said otherwise.

L6 (parent, harness defect found and fixed): the fixture gate promoted `severity = "info"` with a literal
`replaceAll` that never matched the `severity="info"` layout the rule files use, so an `info` rule was never gated.
The commit `c86a387` replaces it with `/severity\s*=\s*"info"/g` and drops the initial `throw`, which existed only
because no shipped rule was at `warn` yet. Evidence: `npm run lint:fixture` before the fix failed
`prefer-promise-shorthand/positive.js: expected exit 1, observed exit 0 (4 diagnostics)`, and after it prints
`fixture gate: 4 files checked, 0 failures`. A second harness fix rides in the same commit: the shared helper's
comment named `information` as the JSON severity of an `info` diagnostic, and the reporter prints `info`.

L7 (parent, commit message deviation): the second commit is `feat(rules): preferPromiseShorthand`; S5 records it as
`feat(rules): preferPromiseShorthand` and the issue's commit plan headings read the same way. The message body names
the rule and the two harness fixes, which is why it is not a one-liner.

L8 (parent, slice boundary): the branch carries 742 authored changed lines across 4 commits, past the ~400-line
slice. It is one coherent unit — one rule, its fixtures, its test, its documentation, its evidence and two harness
lines the rule needed in order to be gated — so the delivery shape is a single pull request with a review guide that
names the four commits and the order to read them in, not chained pull requests that would split a rule from its own
documentation.

L9 (parent, false-positive budget): 0 hits over 126 files and 29,067 lines on the five pinned repositories, so the
rate is far under the threshold and the severity stays `info`. The corpus writes 12 `new Promise` occurrences and the
rule skips all of them: ten have multi-statement bodies, and the two `setTimeout` idioms are skipped because
`setTimeout` is not one of the executor's parameters. The zero is controlled by a sentinel file the plugin reports
through the same mechanism, so it is not a plugin that failed to load.

L10 (parent, acceptance, observed): `npm test` `# tests 10 / # pass 10 / # fail 0`; focused
`# tests 4 / # pass 4 / # fail 0`; manifest `# tests 2 / # pass 2 / # fail 0`; positive fixture under `biome lint`
exit 0 with 4 infos on `3:10`, `8:10`, `15:10`, `22:10`; positive fixture under `--error-on-warnings` exit 0 with the
same 4 infos; negative fixture under both invocations exit 0 with 0 plugin diagnostics; `npm run lint:fixture` 4 files
checked, 0 failures; `npx biome inspect plugins` reports 2 plugin rules with `preferPromiseShorthand (listed
directly)`. The CI run on the pull request head is the tenth item and is pending publication.

L11 (parent, publication): branch uploaded, pull request #34 opened against the default branch with the closing
reference, and the deviations plus the observed acceptance posted as a comment on issue #3:
https://github.com/borjalofe/biome-quality/issues/3#issuecomment-7585265068. CI on head `128b6cc` is green:
pull request run `48541168384`, job `node 22` success; the pull request reports `MERGEABLE` with `CLEAN` merge
state. The merge is the human's decision and stays open.
