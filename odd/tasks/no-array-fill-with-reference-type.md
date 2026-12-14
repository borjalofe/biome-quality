# noArrayFillWithReferenceType

Rule 4 of milestone `v1.1.0`, from issue #19: a `fill` call whose argument is a reference literal leaves one object
behind every slot. Parity row `unicorn/no-array-fill-with-reference-type` is `gap` with evidence `none`.

## Specs

S1. "Detects a call to `.fill(...)` whose first argument is a reference value written literally in the call:" an array
literal `new Array(count).fill([])` or `row.fill([0, 0])`, an object literal `cells.fill({})` or
`buckets.fill({ size, hits: 0 })`, and a `new` expression `slots.fill(new Map())`.

S2. "The optional `start` and `end` arguments do not change the aliasing, so a call that passes them is detected on the
same shape."

S3. "The diagnostic span is the `fill(...)` call expression, so the reported line is the line where the call starts."

S4. "Not detected, by construction: primitive arguments (`fill(0)`, `fill("pending")`), a bare `fill()` with no
argument, a call result (`fill(factory())`), and any value read from a parameter or a binding, because a syntax pattern
cannot know whether that value is fresh."

S5. "Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript."

S6. "Severity `warn`, with the correctness argument: every slot aliases one object, so a mutation through one slot
changes all of them and the array silently loses per-slot independence." "`warn` exits 0 alone and 1 with the flag"
`--error-on-warnings`.

S7. "`npm test` exits 0 and prints `# pass 74` with `# fail 0`." The four tests are "the positive fixture reports
exactly 5 diagnostics; those 5 land on lines 3, 10, 16, 23 and 30; the negative fixture reports 0; every reported
diagnostic carries `severity` `warn`."

S8. "`npx biome lint --error-on-warnings test/fixtures/no-array-fill-with-reference-type/positive.js` exits 1 and
reports exactly 5 diagnostics, on lines 3, 10, 16, 23 and 30." "`npx biome lint
test/fixtures/no-array-fill-with-reference-type/positive.js` exits 0 and reports the same 5 diagnostics". Negative fixture
with the flag: "exits 0 with 0 diagnostics". `node --test test/manifest.test.js` "prints `# pass 2`".
`npm run lint:fixture` "exits 0 and prints one line per fixture, including this rule's pair with its expected and
observed exit codes". `npx biome inspect plugins` "reports a plugin rule count of 17 ... and contains the line
`noArrayFillWithReferenceType (listed directly)`."

S9. "Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is
excluded or kept at `info`; it never ships at `warn`." "When the budget is exceeded, the shipped severity drops to
`info` (S7) and the decision, with the measured numbers, is posted as a comment on this issue and mirrored in
`evidence/no-array-fill-with-reference-type/fp-corpus.md`."

S10. "`docs/rules/no-array-fill-with-reference-type.md`, sections in this order: what it reports; why it matters ...
examples ...; severity `warn` and the exit-code matrix ...; known false negatives and bypasses ...; how to enable it;
evidence links; related Biome rules (none, parity row `gap`); licensing note". README row:
`| noArrayFillWithReferenceType | unicorn/no-array-fill-with-reference-type | warn | A fill call whose argument is a literal reference value, so every slot aliases one object. |`

## Tasks

| ID | Spec | Route | Commit |
| --- | --- | --- | --- |
| T1 | S1-S5, S7 | inline | `test(no-array-fill-with-reference-type): fixtures and failing rule test` |
| T2 | S1-S6, S10 | inline | `feat(no-array-fill-with-reference-type): rule and manifest entry` |
| T3 | S9, S10 | inline | `docs(no-array-fill-with-reference-type): README row and false-positive budget` |
| T4 | S7, S8 | inline | acceptance battery, pull request, issue comment |

## Log

L1 (user request, verbatim): "#56 mergeada, continúa con #19"

L2. Intake. Branch `issue/19-no-array-fill-with-reference-type` from `73c0a37`, the merge of #56. Baseline on `main`:
`npm test` `# pass 78 # fail 0`, `npm run lint:fixture` 28 files 0 failures. The issue's expected total is 74, so this
rule's green total is 82, not 78; that deviation goes on the issue.

L3. Built-in probe, as S6 of the issue asks. Copying the two fixtures into a directory with no local config and linting
them from a `root: true` config with `preset: none` gives `Checked 2 files in 3ms. No fixes applied.` and exit 0 over 56
lines, so nothing built in covers the form. The first attempt failed for a harness reason, not a coverage reason: the
fixture-local `biome.json` next to the files still named the plugin, and Biome exited 1 with "Biome manifest does not
export rule noArrayFillWithReferenceType".

L4. RED, T1: `node --test test/rules/no-array-fill-with-reference-type.test.js` gives `# tests 4`, `# pass 0`,
`# fail 4`, failing on `'no diagnostics to check'`. The fixtures are byte-exact from the issue and their lines were read
back with `nl -ba`: positive 31 lines with diagnostics expected on 3, 10, 16, 23 and 30; negative 25 lines with none.

L5. Deviation from the commit plan's unit 1: the manifest entry lands with the rule and its page in T2 rather than in
T1. `test/manifest.test.js` fails on an entry with no page, and the page cannot exist before the rule it documents, so
splitting them would leave two red commits instead of one. Same choice as the two rules before this one.

L6. GREEN, T2: focused test 4 pass 0 fail, `npm test` 82 pass 0 fail, `node --test test/manifest.test.js` 2 pass 0
fail, `npm run lint:fixture` 30 files 0 failures, `biome inspect plugins` 15 plugin rules with
`noArrayFillWithReferenceType (listed directly)`, positive plain lint exit 0 with 5 warnings and `--error-on-warnings`
exit 1, negative with the flag exit 0. Spans read from the JSON reporter: `3:16-3:41`, `10:3-10:17`, `16:3-16:24`,
`23:5-23:21`, `30:10-30:41`.

L7. Dialect, measured before the rule was written: the three literal shapes work as snippets, and one metavariable per
shape covers a list of any length, `[$item]` matching `[0, 0]` and `new $ctor($arg)` matching `new Foo(a, b)`. The
variadic spellings `[$...items]` and `new $ctor($...args)` match nothing, and so do text regexes on the argument node. A
call argument count is not absorbed, so the call is repeated per arity to honour S2.

L8. Corpus, T3: one hit over 1,822 files and 376,380 lines, `johnny-five/lib/led/ledcontrol.js:470`,
`Array(this.rows).fill([])`, a true positive on an LED matrix buffer. Zero hits in the declared five. The three
false-positive classes the issue names do not occur in this corpus, so the ten classified hits the issue asks for cannot
be produced from it; the budget file says so and classifies the reachable shapes instead. Severity stays `warn` per S6,
since neither threshold trips.

L9. Deviations, for the issue comment: the suite total is 82 rather than the quoted 74, because 78 tests existed on
`main` after #56; `biome inspect plugins` reports 15 plugin rules rather than the quoted 17, because v1.0.0 closed with
11 rules rather than 12; the manifest entry lands with the rule and its page in T2 instead of T1, recorded in L5; and
the corpus yields one classified hit rather than ten.

L10. Slice: 638 authored changed lines in three commits, past the ~400-line review slice. The boundary is recorded here
rather than by splitting one rule across pull requests, since the RED test, the rule, the page and the budget are one
story a reviewer reads top to bottom. Delivery shape: one pull request.
