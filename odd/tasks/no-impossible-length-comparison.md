# noImpossibleLengthComparison (issue 16, milestone v1.1.0)

Feature document for ODD tracking. The specification is issue #16; this file quotes it and records execution.
Branch `issue/16-no-impossible-length-comparison`, base `main` = `9cfdb86`, three work units, one PR with `Closes #16`.

## Specs

S1. Context, quoted: "`.length` and `.size` are never negative, so `if (items.length < 0)` can never run its block, and
`if (rows.length >= 0)` always runs it. Both shapes read as a meaningful guard: the reviewer sees a boundary check and
approves it, while the code either skips a branch that was written for a reason or keeps a branch that the author
believed was conditional. A test that is always false and a test that is always true are the same defect seen from two
sides, and Biome 2.6.10 reports neither."

S2. Scope, quoted: "Detects a binary comparison whose left operand is a member access ending in `length` or `size` and
whose right operand is a numeric literal that makes the comparison constant:

- `length < 0`, `length <= -1` and `length === -1`, always false;
- `length >= 0` and `length > -1`, always true.

The same two operators apply to `size`. Both operator directions are covered, so `0 > items.length` and
`-1 === queue.size` report as well. Reversed forms are matched by reading the operator from the literal's side.

The diagnostic span is the comparison expression, and the reported line is the line where it starts.

Not detected, by construction: a comparison whose literal is reachable (`.length > 0`, `.length === 0`,
`.length <= 1`), a comparison against a variable or an expression (`items.length < limit`,
`items.length - 1 === 0`), a negated form (`!(items.length < 0)`), and every operand that does not end in `.length` or
`.size` (`index >= 0`).

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`."

S3. Severity, quoted: "Severity `warn`, with the correctness argument: the branch is either dead or always taken, so the
code does not do what its shape claims. A dead branch holds code nobody runs and no test can reach; an always-taken
branch makes the following `else` dead in the same way. Per the severity matrix in `plan/00-discovery.md`, `warn` exits
0 alone and 1 under `--error-on-warnings`, the dev/prod cut."

S4. Cases, quoted table:

| Fixture | Code | Expected | Why (quoted) |
| --- | --- | --- | --- |
| positive, snippet line 3 | `if (items.length < 0) {` | reports line 3 | a length is never negative, so the throw is unreachable |
| positive, snippet line 11 | `if (rows.length >= 0) {` | reports line 11 | a length is always at least zero, so the copy always runs |
| positive, snippet line 19 | `while (seen.size === -1) {` | reports line 19 | a size is never -1, so the loop body never runs |
| positive, snippet line 27 | `if (name.length <= -1) {` | reports line 27 | no length is at most -1, so the empty string is never returned |
| positive, snippet line 35 | `if (map.size > -1) {` | reports line 35 | every size is greater than -1, so the guard always passes |
| negative, snippet line 3 | `return items.length > 0;` | no diagnostic | the non-empty check is meaningful |
| negative, snippet line 8 | `return items.length === 0;` | no diagnostic | the exact empty check is meaningful |
| negative, snippet line 13 | `return rows.length <= 1;` | no diagnostic | one element or none is a reachable boundary |
| negative, snippet line 18 | `return loaded < limit;` | no diagnostic | a variable bound makes the comparison meaningful |
| negative, snippet line 23 | `return index >= 0;` | no diagnostic | a counter is not a length or a size |

Quoted fixture sizes: "`test/fixtures/no-impossible-length-comparison/positive.js` (39 lines, diagnostics on lines 3,
11, 19, 27 and 35)" and "`test/fixtures/no-impossible-length-comparison/negative.js` (24 lines, zero diagnostics)".
Both files are byte-exact from the issue body.

S5. Built-in check, quoted: "The first work unit records the check rather than restating it: `biome lint` and
`biome lint --profile-rules` over the positive fixture, plus `biome lint` over the negative fixture, written to
`evidence/no-impossible-length-comparison/probe.md`. If a built-in already reports one of the five spans, that span
moves to `## Out of scope` with the recorded output, and the move is posted as a comment on this issue."

S6. Commit plan, quoted: three work units, Conventional Commits, "the first observing RED".
1. `test(no-impossible-length-comparison): fixtures and failing rule test`.
2. `feat(no-impossible-length-comparison): rule and manifest entry`.
3. `docs(no-impossible-length-comparison): rule page, README row and false-positive budget`.

S7. Acceptance, quoted criteria: "`npm test` exits 0 and prints `# pass 62` with `# fail 0`: 58 after the previous rule
in this milestone closes, plus the 4 assertions this file adds." Four assertions quoted: "the positive fixture reports
exactly 5 diagnostics; those diagnostics land on lines 3, 11, 19, 27 and 35; the negative fixture reports 0; every
reported diagnostic carries `severity` `warn`." Exit codes quoted: `--error-on-warnings` on the positive fixture exits 1
with 5 diagnostics, plain lint exits 0 with the same 5, `--error-on-warnings` on the negative fixture exits 0 with 0,
`node --test test/manifest.test.js` exits 0 with 2 passes, `biome inspect plugins` contains
`noImpossibleLengthComparison (listed directly)`, `npm run lint:fixture` exits 0.

S8. False-positive budget, quoted: "Corpus: five small OSS repositories at pinned commits, recorded with repository,
commit sha and kind in `evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a
browser utility, a test-heavy project and a CommonJS-era project. Plus this package's own source." Thresholds quoted:
"above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or kept at `info`. It never ships at
`warn`." Named expected false positives, quoted: a custom `get length()` or `get size()` returning a negative number or
a `-1` sentinel; a proxy forwarding `length`; and a defensive check kept for a JavaScript caller of a TypeScript API,
"classified as debatable, not false positive".

S9. Documentation, quoted README row:
`| `noImpossibleLengthComparison` | `unicorn/no-impossible-length-comparison` | `warn` | A comparison against `.length` or `.size` that is always true or always false. |`
"Sections in this order: what it reports; why the branch is dead or always taken; examples with the paired reachable
comparisons; severity `warn` and the exit-code matrix; known false positives (custom getters, sentinel values); how to
enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note".

S10. Out of scope, quoted: "Named bypasses this rule will not catch. Each is deliberate." The list: a reachable literal;
a negated or wrapped form `!(items.length < 0)`, `Boolean(rows.length >= 0)`, `(items.length < 0) === false`; a variable,
constant reference or expression on the right; `!== -1` and `=== 0` style checks "not in the operator and literal set
this release covers"; non-JavaScript files; a `.length` or `.size` on a string, "the rule treats like any other
receiver"; and "Type-aware questions of any kind: a GritQL plugin receives no type checker."

S11. Parity, quoted: row `unicorn/no-impossible-length-comparison` records subject "Disallow impossible comparisons
against `.length` or `.size`.", verdict `gap`, evidence `none (closest: <one rule id>)`, category `problem`.

S12. Trace, quoted: `{"tracker":"issue","issue":16,"repository":"borjalofe/biome-quality","branch":"issue/16-no-impossible-length-comparison"}`.

## Tasks

| ID | Task | Specs | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | Fixtures, failing test, built-in probe evidence | S4, S5, S6.1 | inline, RED first | `test(no-impossible-length-comparison): fixtures and failing rule test` |
| T2 | Rule with both operator directions, manifest entry, docs page | S2, S3, S6.2, S9 | inline, GREEN | `feat(no-impossible-length-comparison): rule and manifest entry` |
| T3 | False-positive corpus, README row | S8, S9, S10 | inline | `docs(no-impossible-length-comparison): rule page, README row and false-positive budget` |
| T4 | Acceptance battery, PR, issue comment | S7, S11, S12 | inline | none, PR body carries the evidence |

## Log

L1. User request, quoted: "#53 mergeada, continúa con #16".

L2. Starting state: `main` = `9cfdb86` (merge of PR #53), 66 assertions green, 10 rules, 20 fixture files. Issue #16 asks
for `# pass 62` in S7, which is stale for the same reason issue #15's `# pass 58` was: the milestone closed #15 at 66, so
"the previous rule plus the 4 assertions this file adds" yields 70. Same deviation, recorded on the issue.

L3. Built-in check (S5), measured before the rule existed: recommended preset on the positive fixture gives 0
diagnostics and exit 0; on the negative fixture 0 and exit 0; `noConstantComparisons` is the row's closest candidate, it
lives in the `nursery` group in 2.6.10 (`$defs/Nursery/properties/noConstantComparisons`, default severity `error`), and
forcing it to `error` still gives 0 diagnostics on both fixtures; `--profile-rules` lists 73 lines of invoked rules and
none of them carries `length` or `comparison` in its id.

L4. Dialect finding: a regex constraint on a snippet metavariable is full-match, so the member test is
`r"^.*\.(?:length|size)$"` and not `r"\.(?:length|size)$"` (the latter reports 0 diagnostics and looks like a broken
plugin). Two constraints in one branch (`$left` and `$right` of the same comparison) work under a single `where` block,
and the five operators parse as plain snippets, `<` included.

L5. Dialect finding: one snippet per operator with the member on the left covers `M op literal`, and a second snippet per
operator with the member on the right covers `literal op M`. Ten branches are needed because the literal that makes a
comparison constant depends on the operator's side: `M < 0` and `-1 < M` are both constant, but `0 < M` and `M > 0` are
not. A single `>` branch constrained to `^-1$` on the left silently misses `0 > items.length`, which the probe caught on
a 34-line shape file rather than in the fixture.

L6. Deviation, wrapped forms (S2/S10): a 34-line shape probe showed the rule reports the inner comparison of
`!(items.length < 0)`, `Boolean(rows.length >= 0)` and `(items.length < 0) === false`, which S2 lists under "not detected,
by construction". The rule keeps reporting them: each is the same constant comparison, the span is the inner comparison,
and suppressing them would need a guard per wrapper shape with no product gain. Recorded on the issue.

L7. Confirmed silent on the shapes S2 excludes: `items.length > 0`, `items.length === 0`, `rows.length <= 1`,
`items.length < limit`, `items.length - 1 === 0`, `loaded < limit`, `index >= 0`, `0 < items.length`,
`0 >= items.length`, `-1 > map.size`, `1 === items.length`, `items.length == -1`, `items.length < 0n` and the
parenthesised operand `(items.length) < 0`. Reported beyond the fixture, as S10 allows: `"x".length < 0` (a string
receiver is treated like any other) and `items?.length < 0` (an optional member still ends in `.length`).

L8. Slice boundaries, recorded because the review-slice guidance is about 400 authored lines: work unit 1 is 413 lines
(`7492202`, of which 286 are the new feature document and the probe evidence and 132 are fixtures and the test), and
work unit 2 is 265 lines (`beb706e`, the rule plus its documentation page plus the two registration edits). Work unit 3
carries the measurement and the README row. The three units stay separate commits because the issue's commit plan names
them, and the first two carry the rule's behaviour and its tests together.

L9. False-positive measurement (S8), on the corpus pinned in `evidence/corpus.md`: declared five repositories 127 files
and 37,513 lines, 0 hits; sixteen supplementary repositories 1,695 files and 338,867 lines, 0 hits; this package at
`beb706e` 54 files and 1,711 lines, 5 hits, all of them the positive fixture's own five lines. Both thresholds hold on
real code (0 hits per file, 0.00 per 1,000 lines), so severity stays `warn`. The ten-row hand-classification table has no
corpus rows to hold; the three classes S8 named were probed on a 32-line hand-written file and all three report.

L10. Acceptance on the final tree: `npm test` 70 passed and 0 failed, the rule suite 4 of 4, `test/manifest.test.js` 2 of
2, `npm run lint:fixture` 24 files and 0 failures, `biome inspect plugins` listing 11 rules plus the new one as
`noImpossibleLengthComparison (listed directly)`.

L11. PR #54 opened with `Closes #16`, base `main`, and both `node 22` checks green (`9s` and `17s`,
`https://github.com/borjalofe/biome-quality/actions/runs/49177810705/job/151283293306` and
`https://github.com/borjalofe/biome-quality/actions/runs/49177824443/job/151283337603`). A fourth commit records this
closing state; the three work-unit commits above hold the behavior, its tests and its documentation. Merge is the
maintainer's decision, so this task closes on the green checks and the merge stays pending.
