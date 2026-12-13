# noUndefinedAssignment (issue #11)

Session trace for issue #11, parity `sonarjs/no-undefined-assignment`. The issue body is the specification and wins
over this document; `## Specs` quotes it verbatim, `## Tasks` and `## Log` are session-level.

Milestone v1.0.0. Branch `issue/11-no-undefined-assignment`, base `5c5c622` (merge of PR #47).

## Specs

**S1** (Context) — "`let cache = undefined;` and `cache = undefined;` state the value a missing initializer already
produces, so the code carries a second, weaker way to say "empty" next to `null`, an absent property and a missing
initializer. The cost is paid twice: readers have to decide which emptiness convention a given variable follows, and
the assignment hides the fact that the variable was never given a value. In the common case the assignment is noise; in
the uncommon case it overwrites a value with an absence that no later branch distinguishes from "never set". Biome
2.6.10 reports nothing at the assignment site."

**S2** (Scope) — "Detects a statement that assigns the identifier `undefined` to a binding:" with three bullets:
"variable declarators with an `undefined` initializer: `let x = undefined;`, `var x = undefined;`, `const x = undefined;`
and the second and later declarators of one statement, `const a = 1, b = undefined;`"; "plain assignments to an existing
binding: `x = undefined;`"; "assignment operators with an operand sequence that reaches `undefined` through the logical
forms (`x ||= undefined;`, `x &&= undefined;`, `x ??= undefined;`)". Then: "Not detected: a declarator with no
initializer (`let x;`), `null`, `void 0`, comparison against `undefined`, `return undefined`, an arrow body returning
`undefined`, and a default parameter or destructuring default, all of which are listed under `## Out of scope`. Target
languages: JavaScript and TypeScript."

**S3** (Severity) — "Severity `info`. This is a consistency and readability defect, not a wrong value: the program
behaves as the author intended, and a project may deliberately reset a variable to `undefined` before a guard. There is
no correctness argument that survives review, so the rule cannot ship at `warn` (S3)."

**S4** (Cases) — the positive fixture is `test/fixtures/no-undefined-assignment/positive.js`, quoted verbatim:

```js
1  // test/fixtures/no-undefined-assignment/positive.js
2  let cache = undefined;
3  var timer = undefined;
4
5  function reset() {
6    cache = undefined;
7  }
8
9  const a = 1, b = undefined;
```

with the ten-row table, quoted verbatim: `let cache = undefined;` reports line 2, span covers the declarator; `var
timer = undefined;` reports line 3; `cache = undefined;` inside `reset` reports line 6, span covers the assignment;
`const a = 1, b = undefined;` reports line 9, span covers the `b` declarator only; `let empty;` no report; `let value =
null;` no report; `let empty = void 0;` no report; `if (cache === undefined) {}` no report; `function optional() {
return undefined; }` no report; `function greet(name = undefined) {}` no report. "The negative fixture is
`test/fixtures/no-undefined-assignment/negative.js` and holds the last six rows."

**S5** (The overlap clause that governs the outcome) — "`plan/parity-table.tsv` row `sonarjs/no-undefined-assignment`
reads verdict `gap` and evidence `none (closest: noUselessUndefinedInitialization)`." Then: "the first work unit runs
`biome lint --profile-rules` over the positive fixture with the package `biome.json` reduced to the library defaults,
and records the executed rule ids plus every diagnostic line in `evidence/no-undefined-assignment-profile.txt`. Any span
the built-in preset already reports moves to `## Out of scope` together with that output, and the move is posted as a
comment on this issue; the spans the measurement leaves uncovered stay in the fixture, so the rule never duplicates a
built-in finding."

**S6** (Commit plan) — "1. `test(no-undefined-assignment): fixtures and failing rule test`. Adds `positive.js`,
`negative.js`, `test/rules/no-undefined-assignment.test.js`, the probe pattern, and the profile measurement from the
section above. Observed RED: the test asserts four diagnostics and the engine reports zero, because the rule file does
not exist." Then "2. `feat(rules): noUndefinedAssignment`. Adds `rules/no-undefined-assignment.grit` with
`register_diagnostic(span = $assign, message = "...", severity = "info")` and the manifest entry
`{"noUndefinedAssignment": "./rules/no-undefined-assignment.grit"}`. The test turns GREEN." Then "3.
`docs(no-undefined-assignment): rule page, README row and false-positive budget`. Adds
`docs/rules/no-undefined-assignment.md`, the README row and `evidence/no-undefined-assignment-fp.md`."

**S7** (Acceptance) — "Run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin), so only this rule's diagnostics can appear." Then the
bullets: `node --test test/rules/no-undefined-assignment.test.js` exits 0 with `# pass 6` and `# fail 0`, "The six
subtests are: `positive.js` reports exactly 4 diagnostics; the four spans start at lines 2, 3, 6 and 9; `negative.js`
reports 0 diagnostics"; `npx biome lint --reporter=json` on the positive fixture gives exit 0, exactly 4 diagnostics,
`location.span` lines 2, 3, 6 and 9, every `severity` field `info`; on the negative fixture exit 0 and exactly 0
diagnostics; "`npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both
cases"; the fixture gate "overall exit 0, and inside it the positive fixture exits 1 under `--error-on-warnings`", with
the gate promoting severity in a system temp directory because "the shipped rule registers `info` and `info` exits 0
with that flag; the shipped file keeps `info`"; `node --test test/manifest.test.js` passes with the manifest entry
present; `npx biome inspect plugins` lists `noUndefinedAssignment` as "listed directly"; `npm test` exits 0 with `# fail
0` and "`# pass` equal to the value printed by the same command on the parent commit plus 6, the number of assertions
this issue adds. The parent-commit count is quoted in the PR body from the RED run."

**S8** (False-positive budget) — "Declared before implementation, per S7. Corpus: the five pinned OSS repositories from
`plan/02-scope.md` plus this package's own source. The Node CLI and the browser utility are the slots where explicit
`undefined` initialization is most likely, and both are mandatory here. Repositories and commit hashes are recorded in
`evidence/no-undefined-assignment-fp.md` at measurement time." Thresholds: "at most 3 hits per file and at most 5 hits
per 1,000 lines. The file reports hits per file, hits per 1,000 lines, and ten hand-classified hits with file, line and
classification." Then: "Expected false-positive class: a deliberate reset of a variable to `undefined` in a state
machine or a cache, where the author wants the absence to be explicit and later guards to see it. That class is the
reason the rule stays at `info`: it flags a convention, not a fault. If the budget is exceeded the rule is excluded,
since `info` is already the floor and it cannot fall back to a lower severity."

**S9** (How to use) — the `biome.json` block with `"plugins": ["biome-quality/noUndefinedAssignment"]` and
`"preset": "none"`, plus "A project that already enforces an explicit-empty convention can add the entry without
touching its severity, because severity lives in the rule file (S3)."

**S10** (Evidence) — `evidence/no-undefined-assignment-profile.txt`: "the executed rule set and diagnostics over the
positive fixture with library defaults enabled, which settles the overlap with the built-in rule the parity row names";
`evidence/no-undefined-assignment-probe.txt`: "the GritQL probe matrix per S4, including the multi-declarator form and
the assignment form measured separately"; `evidence/no-undefined-assignment-fp.md`: "corpus table, thresholds, ten
classified hits"; and "The pull request body carries `Closes #11`, the RED capture, the GREEN capture and the
false-positive summary."

**S11** (Documentation) — README row
`| noUndefinedAssignment | sonarjs/no-undefined-assignment | info | Assigning undefined states what a missing initializer already means |`,
and a docs page with the outline the issue spells out.

**S12** (Out of scope) — "`let x;`, which assigns nothing.", "`null`, which is a different, stated convention.", "`void
0`, a deliberate legacy idiom whose rewrite is a style decision, not a defect.", "`return undefined;`, an arrow body
returning `undefined`, and `yield undefined`.", "Default parameters and destructuring defaults (`function f(a =
undefined)`, `const { a = undefined } = obj`).", "Assigning `undefined` to a property or an index (`obj.x = undefined`,
`arr[0] = undefined`), a different statement family with its own false-positive surface (`delete` versus an explicit
absent key).", "Comparisons, `typeof` checks and `in` tests.", "Shadowed meanings: an imported or local binding named
`undefined`, which the pattern cannot distinguish from the global."

**S13** (Trace) — the record `{"tracker": "issue", "issue": 11, "repository": "borjalofe/biome-quality", "branch":
"issue/11-no-undefined-assignment"}`, branch `issue/11-no-undefined-assignment`, "pull request body with `Closes #11`".

## Tasks

| ID | Task | Specs | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | Built-in measurement over the spec fixture, deciding which spans stay | S4, S5, S10 | inline | `95258f8` |
| T2 | Rule, fixtures and failing test | S2, S3, S4, S6 | inline | `95258f8` |
| T3 | Manifest entry and GREEN | S6, S7 | inline | `23d1db1` |
| T4 | Docs page and README row | S11 | inline | `8fba672` |
| T5 | False-positive corpus, and the defect it found | S8, S10 | delegated writer for the measurement, parent for the fix | see L10-L12 |

Slice boundary: three commits and 452 authored changed lines before the corpus; the package delivers one pull request
per issue, so the corpus, the defect it found and the session record land on the same branch.

Path divergence from S10, recorded rather than hidden: the issue names three flat files
(`evidence/no-undefined-assignment-profile.txt`, `-probe.txt`, `-fp.md`) and this branch writes one directory per rule
instead, `evidence/no-undefined-assignment/measurement.md` (profile plus probe matrix) and
`evidence/no-undefined-assignment/fp-corpus.md`. The measurement content is the same and the deviation is posted on the
issue.

## Log

L1. Human request, verbatim: "#47 mergeada, continúa con #11"

L2. Built-in measurement, run over the issue's own positive fixture with a bare `{ "root": true }` configuration
(scratch directory `/tmp/b11/fx`, never inside the repository):

| Fixture line | Shape | Reported by |
| --- | --- | --- |
| 2 | `let cache = undefined;` | `lint/complexity/noUselessUndefinedInitialization` at 2:11-2:22 |
| 3 | `var timer = undefined;` | `lint/complexity/noUselessUndefinedInitialization` at 3:11-3:22 |
| 6 | `cache = undefined;` | nothing |
| 9 | `const a = 1, b = undefined;` | nothing |

S5's clause therefore moves lines 2 and 3 to `## Out of scope`, and leaves lines 6 and 9 in the fixture: the rule ships
as the residual slice and never duplicates a built-in finding.

L3. The sibling rule `lint/complexity/noUselessUndefined` (not in the default preset, enabled by hand for the
measurement) covers every declarator initializer, including the exported bindings that
`noUselessUndefinedInitialization` leaves silent, and also `return undefined` and default parameters. It still reports
neither `x = undefined;` nor `const x = undefined;`, which is the residue, measured over a fifteen-shape matrix.

L4. Dialect probes (`/tmp/b11/probe`, Biome 2.6.10). The snippet `$target = undefined` matches the *declarator*
initializers and not the assignment statements, so a rule built on it would duplicate the built-in exactly where the
measurement says it must stay silent; the same snippet with a trailing semicolon (`$target = undefined;`) fails to
compile ("Failed to compile the Grit plugin"). Node-kind patterns (`variable_declarator() as $decl`,
`js"variable_declarator"`) report a compile error and no matches respectively. A statement-text anchor with the
trailing semicolon inside the regex is the shape that works: it reports `x = undefined;` at 5:1-5:15 and nothing for
`obj.x = undefined`, `arr[0] = undefined`, `j ||= undefined`, `const { p = undefined } = obj` or any declarator. The
same anchor with `^const[^\n]*=\s*undefined\s*;$` reports exactly one diagnostic per const statement, including the
mid-list declarator, once the regex requires the trailing semicolon.

L5. Human decision, verbatim: "Shipear el residuo (dos formas: reasignación + const)". The rule reports `x = undefined;`
and `const … = undefined;`, at `info`, and lines 2 and 3 of the issue fixture become a documented `Out of scope` with
the measurement above. Two spans instead of four, so S4's table, S7's acceptance and S6's commit plan are adjusted and
the deviation is posted on the issue, per S5.

L6. The logical assignment stayed in scope. It is not a declarator, no built-in reports it, and the dialect expresses it
with a non-capturing group, so dropping it would have narrowed the rule past what the measurement justifies: the rule
ships three shapes, and `positive.js` line 11 is the third. The `negative.js` row that had been silent as a logical
assignment became a positive one.

L7. Measured behaviour of the shipped file (`/tmp/b11/fx/biome-plugin.json`, `preset: none`): `a ??= undefined;` at
2:1-2:17 and `b &&= undefined;` at 4:1-4:17 report; the TypeScript `const typed: string | undefined = undefined;` reports
at 1:1-1:45; `cache = undefined` without a semicolon, `other = undefined as unknown;` and `a = b = undefined;` do not.
Those three are the documented false negatives.

L8. The package's own `biome.json` gained the plugin, so `npx biome inspect plugins` prints eight rules and
`biome lint .` reports five warnings and 41 infos, three of them the positive fixture by construction. Formatting is not
a gate in this repository: `biome check .` reports 121 format errors over files this branch does not touch, so the gate
stays `biome lint .`, as earlier issues recorded.

L9. Incident, recorded so it is not repeated: an edit script built its replacement slice with
`t[t.index("| ID | Task |"):t.index("## Log")]` and the second index came first, so the slice was empty,
`str.replace("", new)` inserted the new block between every character and the session document grew to 8 MiB. Biome's
own file-size rule caught it (`odd/tasks/no-undefined-assignment.md 0 | lint`). The document was rewritten in full from
its source text instead of patched in place, and the check that a slice is nonempty belongs in every such script.

L10. False-positive corpus, run over the five pinned repositories, six more selected with `gh search code` for the
literal form, and this package's own `rules/` and `test/`. 60 hits over 1,573 files and 276,045 lines, of which 3 are
the positive fixture by construction.

L11. The corpus found a defect the unit tests had not: `const enabled = crisp !== undefined;` was reported, because the
`const` branch was greedy (`[^\n]*` ate `const enabled = crisp !==` and the `=` of `!==` satisfied the assignment). The
branch now requires an identifier character immediately before the `=`. RED under the old pattern: the negative fixture
reports two diagnostics at lines 15 and 16; GREEN under the new one: zero, while the positive fixture still reports its
three. Two rows in `negative.js` pin it. After the fix the corpus stands at 57 hits (26 in cyph, 53 in the supplementary
tier), 56 false positives, 4 true positives, 0 debatable.

L12. One unactionable report survives and it belongs to the channel, not the pattern: on a line holding multi-byte
characters before the match, the plugin's columns are counted in characters while the reporter's are read as bytes, so
the span lands on unrelated text. Reproduced in one line: `x = undefined;` starts at byte column 16 and is reported at
12-26. Recorded in the docs page under known false positives; a rule cannot correct the columns it is handed.

L13. The native review started on the whole candidate (`baseRef` = `5c5c622`, committed only, twelve paths, lens
readability and reliability, tier medium). Readability was captured and admitted; reliability never produced a verdict:
the reviewer exhausted its reasoning budget, 37,816 output tokens all of them thinking, against a 65,536 ceiling, and
stopped with `stopReason` `length`, so nothing was admitted for that slot. The maintainer chose to disable receipt-driven
development for this clone instead of re-routing the reviewer, so the candidate ships with one lens of two and the gap is
recorded here rather than retried.

L14. Delivery: six commits, 860 authored lines, one pull request (#48). That is over the 400-line review slice the process
asks for; the issue explicitly wants its rule, test, evidence and docs in a single review, so the slice boundary stops
here and the next rule starts its own branch.
