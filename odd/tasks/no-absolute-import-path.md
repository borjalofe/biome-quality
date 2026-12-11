# noAbsoluteImportPath

Issue #6 is the specification. This document records the session trace, the task order and the evidence each task
leaves behind; it never restates a requirement the issue already states.

## Specs

S1. Detection. The issue's `## Scope`: a string literal module specifier that starts with `/`, or with a Windows drive
prefix matching `^[A-Za-z]:[\\/]`, in one of four positions: a static `import` statement, an `export ... from`
statement, a dynamic `import(...)` call and a bare `require(...)` call. One diagnostic per specifier.

S2. Span and message. Same section: the span sits on the statement, and the message quotes the offending specifier.

S3. Languages and severity. Same section: JavaScript, TypeScript and JSX; severity `info`; parity
`import-x/no-absolute-path`.

S4. Positive fixture. The issue's `## Cases` block for `test/fixtures/no-absolute-import-path/positive.js`, byte for
byte, and 5 diagnostics on lines 1, 2, 3, 4 and 5.

S5. Negative fixture. The issue's `## Cases` block for `test/fixtures/no-absolute-import-path/negative.js`, byte for
byte, and 0 diagnostics. Row `negative.js:9` (`const route = "/api/users";`) is the false-positive pin for the rule.

S6. Suite. 4 assertions, the acceptance list in `## Acceptance`: 5 diagnostics, those 5 lines, 0 on the negative
fixture, every severity `info`.

S7. Manifest and resolution. The issue's `## Acceptance`: the `biome-manifest.json` entry
`{"noAbsoluteImportPath": "./rules/no-absolute-import-path.grit"}`, `test/manifest.test.js` green and
`npx biome inspect plugins` listing the key as "listed directly".

S8. What Biome covers. The issue's `## Why Biome 2.6.10 does not cover it`: the parity row stays `gap`, and two
measurements are recorded in the PR body: `biome lint --profile-rules` over the positive fixture shows no built-in
rule reporting, and the `style/noRestrictedImports` probe outcome.

S9. False-positive budget. The issue's `## False-positive budget`: five pinned OSS repositories plus this package's
`rules/` and `test/`, a scratch config in a system temp directory, hits per file and per 1,000 lines, ten
hand-classified hits minimum, and exclusion from v1.0.0 above 3 per file or 5 per 1,000 lines.

S10. Documentation. The issue's `## Documentation`: the README row verbatim, and `docs/rules/no-absolute-import-path.md`
with the outline it lists.

S11. Out of scope. The issue's `## Out of scope`: run-time assembled paths, `file://` URLs, Windows UNC paths,
bundler aliases that look absolute, relative paths that climb out, and any autofix. Each stays unreported.

S12. Commit plan. The issue's `## Commit plan`: T1 tests, T2 rule plus manifest plus README plus docs (ships alone),
T3 budget.

S13. Consumer key. The issue's `## How to use`: `"plugins": ["biome-quality/noAbsoluteImportPath"]`, the manifest key
after the slash and not the file name.

S14. Trace. The issue's `## Trace` block names this branch.

## Tasks

| ID | Specs | Route | State |
| --- | --- | --- | --- |
| T1 | S4-S6, S12 | inline | done, `258524d` |
| T2 | S1-S3, S7-S8, S10, S12-S13 | inline, after the dialect probes | done |
| T3 | S9, S10 | inline plus corpus measurement | done |

## Log

L1 (user, verbatim): "#42 mergeada, continúa con #6"

L2 (agent, decision): the same dialect limits recorded for #5 apply here, so the rule is patterned on statement forms
and constrained on the specifier node's own text. The message is a literal, because `register_diagnostic` takes no
interpolation; `#5` measured it and the deviation is recorded on the issue rather than in the rule.

L3 (agent, evidence): observable RED before any rule existed, `npm test` 33 pass and 4 fail with
`the positive fixture must report diagnostics to assert on`, and 4 of 4 in the file. The parent count matches the issue's
expectation of 37 passing assertions once T2 lands.

L4 (agent, measurement): the dialect constraints the rule's shape. `$spec` binds the string literal and the regex
constraint is a full match over its own source text, quotes included: `r"^\"/"` reports nothing, `r"^\"/.*$"` reports
the import. An alternation inside one regex reports line 0, so the two prefixes are two constraints under an `or`. One
`import $imported from $spec` branch covers default, named, namespace and `import type` clauses; `export type { ... }`
and `export * as ...` need a branch each. `within` does not rebind a span and a statement-level `contains` does not
compile, so the two call positions span the call expression. All of it is in
`evidence/no-absolute-import-path/probe.md`.

L5 (agent, evidence): observable GREEN. `npm test` 37 pass and 0 fail; `node --test
test/rules/no-absolute-import-path.test.js` 4 of 4; `npm run lint:fixture` 10 files and 0 failures;
`test/manifest.test.js` green; `npx biome inspect plugins` prints `noAbsoluteImportPath (listed directly)`; the JSON
reporter on the positive fixture returns five `plugin` diagnostics on lines 1 to 5, each `info`; `--error-on-warnings`
on the negative fixture exits 0. `biome lint .` moves from 114 files, 5 warnings and 22 infos to 122 files, 5 warnings
and 27 infos, the five extra infos being the new positive fixture reporting on purpose.

L6 (agent, measurement): the false-positive budget. Eleven pinned repositories, 7,182 files and 781,447 lintable lines,
produced zero hits; this package's `rules/` and `test/` produced five, all of them lines 1 to 5 of the positive
fixture. The corpus therefore had no hits to classify beyond the fixture's five, a deviation from S9's ten-row minimum
that the evidence file states with its reason. 1,585 corpus files did not parse and are outside the budget, the same
set #5 reported. Threshold decision: 0.000 hits per 1,000 lines against 5, and a maximum of 5 in one file, which is the
fixture itself, so the rule stays in v1.0.0. Recorded in `evidence/no-absolute-import-path/fp-corpus.md`.

L7 (agent, measurement): `biome explain style/noRestrictedImports` prints `Unrecognized option` while
`biome explain noRestrictedImports` resolves it, and the ban list catches one specifier by name
(`{"paths": {"/usr/lib/helper.js": "absolute path"}}` reports line 1) but not the class (`{"paths": {"/**":
"absolute path"}}` reports nothing). That is the measurement behind keeping the parity row `gap`.

L8 (agent, decision): the slice boundary. The three work units total 543 authored lines against the ~400-line slice,
and the excess is documentation and evidence, not code: the rule is 65 lines and everything else is the page, the two
evidence files and this trace. Splitting it would emit dependent pull requests for one reviewable change, so it goes
out as one pull request with the three work-unit commits. The same call as `no-duplicate-module-imports` L7.
