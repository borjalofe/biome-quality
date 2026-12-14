# noNonExistentOperator (issue #21, milestone v1.1.0)

Rule `noNonExistentOperator`, parity `sonarjs/non-existent-operator`, severity `warn`, no fixer.
Branch `issue/21-no-non-existent-operator`, base `main@b7f83dc`. The issue body is the specification; the specs below
quote it verbatim and the log records where execution deviated.

## Specs

S1. Scope, quoted: "Detects an assignment expression whose right side is a unary expression, so the reported forms are
`=+`, `=-` and `=!` written as one token run by their author". The three listed shapes are `total =+ 1`, `count =- y`
and `ready =! flag`; "The target may be an identifier or a member expression (`this.size =+ 2`), and the unary operand
may be a literal, an identifier or a member expression (`offset =+ row.index`)."

S2. Not detected, quoted: "compound assignments (`+=`, `-=`), increments and decrements (`++`, `--`), a plain assignment
of a binary or literal expression, and a unary operator that sits below the top of the right-hand side
(`acc = +value * 2`, where the top node is a multiplication)."

S3. Severity, quoted: "Severity `warn`, with the correctness argument". The matrix: "`info` exits 0 with and without
`--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, and `error` exits 1 alone."

S4. Cases, quoted: `test/fixtures/no-non-existent-operator/positive.js` (31 lines, diagnostics on lines 3, 9, 15, 22,
29) and `test/fixtures/no-non-existent-operator/negative.js` (29 lines, zero diagnostics), with the table rows
`total =+ 1;`, `count =- y;`, `ready =! flag;`, `this.size =+ 2;`, `offset =+ row.index;` reported and `total += step;`,
`total = total + step;`, `total++;`, `const total = 0;`, `total = 0;` silent.

S5. Parity, quoted: "Measured row, `grep -P '^sonarjs/non-existent-operator\t' plan/parity-table.tsv`. Verdict column:
`gap`. Evidence column: `none`".

S6. Acceptance quotes: `npm test` "prints `# pass 82` with `# fail 0`"; focused file "`# pass 4`"; positive with
`--error-on-warnings` "exits 1 and reports exactly 5 diagnostics"; positive without it "exits 0 and reports the same 5
diagnostics"; negative with the flag "exits 0 with 0 diagnostics"; manifest "`# pass 2`"; fixture gate "prints one line
per fixture"; `biome inspect plugins` "reports a plugin rule count of 19".

S7. Budget, quoted: "above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or kept at `info`;
it never ships at `warn`." Known false positives, quoted: "a deliberate assignment of a unary expression written with a
space, such as `sign = -value;`, `delta = -scale;`, `enabled = !flag;` or `total = +age;`. A syntax tree records no
whitespace, so the pattern cannot tell `=+` from `= +`, and every such line in the corpus is a hit."

S8. Documentation, quoted section order: "what it reports; why it matters (the value the author meant to accumulate is
replaced, with no error and no type error); examples (the positive and negative fixture shapes, plus the `+=`, `-=` and
`!=` rewrites); severity `warn` and the exit-code matrix the dev/prod cut relies on; the whitespace limitation stated
plainly, with the budget consequence; known false negatives and bypasses (the `Out of scope` list below); how to enable
it; evidence links; related Biome rules (none, parity row `gap`); licensing note".

S9. Out of scope, quoted list: the whitespace distinction; "A unary operator below the top of the right-hand side"; "`=*`
or `=/`, which are syntax errors"; "`if (ready = flag)`, which is the `no-cond-assign` concept and a different defect";
unary operators in legal positions and inside `typeof`, `void` and `delete`; "Type-aware questions of any kind"; "Rewrites
and autofixes: this release ships diagnostics only".

S10. Trace, quoted: `{"tracker":"issue","issue":21,"repository":"borjalofe/biome-quality","branch":"issue/21-no-non-existent-operator"}`
with `Closes #21` in the pull request body and `main` as base.

S11. Commit plan: four work units, "Conventional Commits, the first observing RED", the manifest entry in the first.

S12. Target language, quoted: "JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;`
head, and the grammar that accepts `x =+ 1` as valid syntax."

## Tasks

T1. Fixtures and the failing rule test. Commit `4874044`. S4, S6, S12.
T2. Rule, manifest and package entries, page, probe. Commit `3d337dc`. S1, S2, S3, S5, S8.
T3. Corpus, README row, budget decision. Commit pending. S7, S8.
T4. Slice record, acceptance battery, pull request, issue comment, memory. S6, S10, S11.

## Log

L1. User request, verbatim: "mergeada, continúa" (after #20 merged as `b7f83dc`), continuing epic #14 with issue #21.

L2. Intake: issue read in full (309 lines), branch `issue/21-no-non-existent-operator` from `main@b7f83dc`, trace file
rewritten for issue 21.

L3. Baseline: `npm test` 86 pass 0 fail on `main`, so the issue's quoted `# pass 82` is stale by four; the fixture gate
holds 32 files.

L4. T1: fixtures written byte-exact from S4 and read back with `nl -ba` (hits on 3, 9, 15, 22, 29; 31 and 29 lines; 60
total), both files pass `node --check` when copied to `.mjs`, the test is the issue's four assertions, and the RED run is
`# tests 4 / # pass 0 / # fail 4` exit 1. Built-in probe on copies with `root: true` and the preset disabled:
`Checked 2 files in 2ms. No fixes applied.` exit 0 over the 60 lines.

L5. Dialect findings, which changed the shape of the rule. A unary snippet `` `+$x` `` matches both `a =+ 1;` and
`b = +1;`, and also `h = +value * 2;` as a child node. A plain assignment snippet `` `$target = $rhs` `` matches nothing
at all, `` `$target = $rhs;` `` and `` `$t += $r` `` fail to compile, `` `$t.j = $r` `` matches only the member-target
line, and `js_assignment_expression(...)` fails to compile. The statement text, in contrast, keeps the whitespace, which
is the fact `no-undefined-assignment` already used.

L6. Deviation from S7, in the rule's favour: the whitespace distinction is not out of reach. The rule anchors on the
statement and requires `=` and the unary operator to be adjacent, so the declared false-positive class (`sign = -value;`,
`enabled = !flag;`) does not report and the severity stays `warn` on the measurement instead of being demoted by
construction. Measured on twelve hand-written shapes: `this.size =+ 2;`, `x=+1;`, `x =! y.z;`, `x =- "s";` and
`x =!true;` report; `x = -y;`, `x === -1;`, `x =- foo();`, `arr[0] =+ 1;`, `const z = x =- y;` and `x = (-1);` stay
silent.

L7. Deviation, span: the issue specifies the assignment expression as the span. The statement anchor reaches the
statement, which reports the same five lines and underlines the whole line a reader has to change (spans `(3,3-14)
(9,3-14) (15,3-17) (22,5-20) (29,3-23)`).

L8. GREEN, T2: focused 4 pass 0 fail, `npm test` 90 pass 0 fail, manifest 2 pass 0 fail, fixture gate 34 files 0
failures, `biome inspect plugins` 17 plugin rules with `noNonExistentOperator (listed directly)`, positive plain exit 0
with 5 warnings, positive with `--error-on-warnings` exit 1, negative with the flag exit 0, `--profile-rules` showing
the plugin alone with 5 matches.

L9. Deviations for the issue comment: the suite total is 90 rather than the quoted 82, because 86 tests existed on `main`
after #58; `biome inspect plugins` reports 17 plugin rules rather than the quoted 19, because v1.0.0 closed with 11 rules
rather than 12; the manifest entry lands with the rule and its page in T2 rather than in T1, since
`test/manifest.test.js` fails on an entry with no page; the whitespace class is narrowed in the rule, so the budget is
not carrying it.

L10. T2 commit `3d337dc`: rule, manifest entry, package plugin entry, page and probe evidence, 648 authored changed
lines across two commits.

L11. Corpus deviation, which is the requirement change: 231 hits with the first rule, 30 after the two narrowings, over
1,822 files and 376,380 lines (0.08 per 1,000 lines). The residue crosses the per-file threshold: 18 hits in
`cannon.js/libs/Three.js`, all `this.x=-this.x;`, 9 more in `transparency/examples/`, `ractive/sandbox/` and
`cash/src/lib/sugar.js`. Every hit sits in a vendored minified third-party bundle; none in first-party source. Per S7 the
rule therefore ships at `info`, and S3's `warn` is the requirement that changed. Test assertion, page, README row and
probe evidence follow the shipped level: positive plain exit 0 with 5 infos, positive with `--error-on-warnings` exit 0,
negative with the flag exit 0, fixture gate 34 files 0 failures.

L12. The narrowing that took 201 of the 231 hits is the minifier's boolean constant: `enabled=!0` and `this.$=!1` are
`=!` with a numeric operand, and a bare `0` or `1` after `!` is now a named false negative. Every other operand still
reports, including `x =! 42`. The whitespace narrowing, in contrast, cost nothing in the corpus because the shipped
pattern already required adjacency.

L13. T3: `evidence/no-non-existent-operator/fp-corpus.md` (config pin, twenty-row corpus table, ten classified hits,
the named-shape table, own source, decision), README row, and this log.

L14. Slice: 791 authored changed lines in three commits, past the ~400-line guide. Recorded rather than split, because
the rule, its page, its probe evidence and its budget are one reviewable unit and the last two commits are the
consequence of the first. Delivery shape: one pull request on `issue/21-no-non-existent-operator`, `Closes #21`, base
`main`. Acceptance on `d0961ef`, all observed: focused 4 pass 0 fail, manifest 2 pass 0 fail, `npm test` 90 pass 0 fail,
fixture gate 34 files 0 failures, positive with `--error-on-warnings` exit 0 with 5 infos, negative with the flag exit 0,
`biome inspect plugins` 17 plugin rules with the rule listed directly, spans `(3,3-14) (9,3-14) (15,3-17) (22,5-20)
(29,3-23)`, `--profile-rules` one match by the plugin alone.
