# noEmptyNamedBlocks — session trace

Issue [borjalofe/biome-quality#8](https://github.com/borjalofe/biome-quality/issues/8) is the specification and wins on
disagreement. Branch `issue/8-no-empty-named-blocks`, base `11cd002` (merge of PR #44).

## Specs

S1. Scope, verbatim: "Detects an empty named binding list `{}` in three statement forms: a static `import` with a module
specifier, an `import type ... from` statement, and an `export ... from` statement with a specifier. One diagnostic per
statement, span on the empty block, message naming the two forms the author most likely meant."

S2. Narrowing, verbatim: "`export {};` without a specifier is not reported: that form is a legal module marker and
carries no module request. The boundary is declared in Out of scope."

S3. Targets and severity, verbatim: "Target languages: JavaScript and TypeScript, including JSX files." and "Severity
`info`. Nothing breaks at build or runtime, so the rule reports the uninformative form without failing a project that
did not opt in. Source parity: `import-x/no-empty-named-blocks`."

S4. Positive fixture `test/fixtures/no-empty-named-blocks/positive.js`, verbatim:

```js
1  import {} from "./side-effects.js";
2  export {} from "./re-export.js";
3  import defaultOnly, {} from "./mixed.js";
```

S5. Positive fixture `test/fixtures/no-empty-named-blocks/positive.ts`, verbatim, "because `import type` is not valid
JavaScript":

```ts
1  import type {} from "./types.js";
```

S6. Negative fixture `test/fixtures/no-empty-named-blocks/negative.js`, verbatim:

```js
1  import { alpha } from "./alpha.js";
2  import defaultExport from "./default.js";
3  import "./side-effect.js";
4  export {};
5  import * as namespace from "./namespace.js";
6  export * from "./star.js";
```

S7. Cases table, verbatim:

| Fixture line | Expected diagnostic | Why |
| --- | --- | --- |
| `positive.js:1` | 1 diagnostic, line 1 | empty named block on a static import; the intent is a side-effect import, written without `from` |
| `positive.js:2` | 1 diagnostic, line 2 | empty named block on a re-export with a specifier: the module is requested and no name is taken |
| `positive.js:3` | 1 diagnostic, line 3 | default binding plus an empty named block; the empty part is the defect, the default binding is fine |
| `positive.ts:1` | 1 diagnostic, line 1 | `import type {}` declares a type dependency that names nothing |
| `negative.js:1` | no diagnostic | non-empty named block |
| `negative.js:2` | no diagnostic | default import without a named block |
| `negative.js:3` | no diagnostic | the correct side-effect form this rule points to |
| `negative.js:4` | no diagnostic | `export {};` with no specifier is a module marker, not an empty module request; this row pins the declared narrowing |
| `negative.js:5`, `:6` | no diagnostic | namespace import and star re-export have no named block |

S8. Totals the suite asserts, verbatim: "`positive.js` 3 diagnostics at lines 1, 2, 3; `positive.ts` 1 diagnostic at
line 1; `negative.js` 0, including line 4."

S9. Acceptance, verbatim:

- "`node --test test/rules/no-empty-named-blocks.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five subtests
  are: `positive.js` reports exactly 3 diagnostics; those 3 land on lines 1, 2 and 3; `positive.ts` reports exactly 1
  at line 1; `negative.js` reports 0, including line 4; every reported diagnostic carries `severity` `info`."
- "`npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run."
- "`npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/positive.js`: exit 0, exactly 3 diagnostics,
  `location.span` lines 1, 2 and 3, and every `severity` field `info`."
- "`npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/positive.ts`: exit 0, exactly 1 diagnostic at
  line 1, `severity` `info`."
- "`npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/negative.js`: exit 0, exactly 0 diagnostics, in
  particular none on line 4."
- "`npx biome lint --error-on-warnings test/fixtures/no-empty-named-blocks/negative.js`: exit 0."
- "Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`."
- "`node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noEmptyNamedBlocks": "./rules/no-empty-named-blocks.grit"}` is present."
- "`npx biome inspect plugins`: the output lists `noEmptyNamedBlocks` as \"listed directly\"."

S10. False-positive budget, verbatim: "Declared before implementation, per S7. Corpus: five small OSS repositories
cloned at a pinned commit (one TypeScript ESM library, one Node CLI, one browser utility, one test-heavy project, one
CommonJS-era project) plus this package's own `rules/` and `test/` once they exist." Method: "for each corpus
repository, `npx biome lint --config-path <scratch>/biome.json --reporter=json <repo path>`, where the config enables
only this plugin key and lives in a system temp directory, never inside the corpus repository. Hits are counted per
file and per 1,000 lines from the JSON reporter output against the corpus line count. No number is quoted here before
it is measured; the measured numbers go into `docs/rules/no-empty-named-blocks.md`." Thresholds: "more than 3 hits in
one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from v1.0.0 with the measurement
attached to the issue. A rule that already ships at `info` has no lower severity to fall back to (S3, S7), so
exclusion is the only remaining lever." Ten hand-classified hits, minimum, table with repository, `file:line`,
snippet, classification (`true positive`, `false positive`, `debatable`), reason. "`plan/02-scope.md` declares no
expected false positive for this rule, so a corpus hit classified `false positive` is treated as a pattern defect and
fixed before the budget is recorded as passing. A hit on a bare `export {};` is a pattern defect by definition,
because the narrowing excludes that form."

S11. Measurements the PR body carries instead of assuming, verbatim: "`biome lint --profile-rules` on the positive
fixture with only this plugin enabled: no built-in Biome rule reports on it, in particular no unused-import family
rule." And: "`biome check --write --linter-enabled=false` on a copy of `positive.js` in a system temp directory:
whether the import assist rewrites the empty block when it runs. The observed outcome is evidence, not a scope change;
this rule reports during plain `biome lint`, and the assist only acts on an explicit `--write`."

S12. README row, verbatim:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noEmptyNamedBlocks` | `import-x/no-empty-named-blocks` | `info` | An empty `{}` named block in an `import`, an `import type` or an `export ... from` statement that has a module specifier. |

S13. Docs outline, verbatim: "what it reports; one before/after pair for each direction (`import {} from \"./m.js\";`
becomes `import \"./m.js\";`, and `import x, {} from \"./m.js\";` becomes `import x from \"./m.js\";`); why `export {};`
is exempt; why the severity is `info`; the parity row (`gap`, `none`) and the measurement behind it; the bypass list
from Out of scope; the measured false-positive table."

S14. Out of scope, verbatim:

- "`export {};` without a specifier, the module marker form."
- "An empty block in a declaration file that exists only to satisfy a type check of an ambient module."
- "Empty blocks produced by a code generator that runs after lint."
- "A missing binding that was meant to be named: the rule reports the empty block, it cannot know the intended name, and
  it ships no autofix for that reason."
- "An autofix. Deleting a specifier changes which modules load, so the change stays manual."

S15. How to use, verbatim: `{"plugins": ["biome-quality/noEmptyNamedBlocks"]}`, with "The key after the slash is the
manifest key, not the rule file name".

S16. Commit plan, verbatim: 1. `test(rules): pin noEmptyNamedBlocks cases` with the fixtures, the fixture-local
`biome.json` and a suite of "5 assertions", RED because "the listed plugin rule does not exist yet". 2.
`feat(rules): noEmptyNamedBlocks` with the rule, the manifest entry, the README row and the docs page, "Risk: high,
ships alone in its own commit: the `export {};` exemption depends on matching the statement form and not just the
block, and a pattern that ignores the form would report `negative.js:4`. The step 1 suite catches it." 3.
`docs(rules): record noEmptyNamedBlocks false-positive budget`.

## Tasks

| ID | Spec | Route | Commit |
| --- | --- | --- | --- |
| T1 | S4, S5, S6, S7, S8, S9, S16 | inline: fixtures, fixture-local `biome.json`, suite; RED first | `ddffa5f test(rules): pin noEmptyNamedBlocks cases` |
| T2 | S1, S2, S3, S9, S11, S12, S15, S16 | inline: rule, manifest entry, root `biome.json`, README row, docs page, probe evidence; GREEN | `8ea8aa4 feat(rules): noEmptyNamedBlocks` |
| T3 | S10, S13 | inline: corpus measurement, classified hits, threshold decision | `9bc3f97 docs(rules): record noEmptyNamedBlocks false-positive budget` |

S16 keeps T2 alone in its own commit: a pattern that ignores the statement form would also report `negative.js:4`, and
the T1 suite catches it.

## Log

L1. Request, verbatim: "#44 mergeada, continúa con #8". The issue body is the specification.

L2. Probe (`/tmp/b8`, biome 2.6.10, config with `"root": true`, the plugin by relative path and `preset: "none"`). The
shape this rule needs is not the one #6 and #7 used, and the reason is structural:

- A metavariable in the import clause position binds a single child node. `import $clause from $spec` matches
  `import {} from`, `import type {} from`, `import x from` and `import * as ns from`, and never matches
  `import defaultOnly, {} from`: a clause with two children (default plus named block) binds nothing. The same is true
  for `import $default, {} from $spec`, `import $default, $named from $spec`, `import $_, {} from $spec` and every
  spacing variant; a literal identifier in that position does match (`import defaultOnly, {} from $spec`), which is
  what makes the failure a dialect limit and not a shape mistake.
- The export clause does not bind either: `export $named from $spec` and `export type $named from $spec` report
  nothing, while the literal `export {} from $spec` and `export type {} from $spec` report the statement. So the export
  form has no bindable node for the braces.
- The empty block of an import is reachable through `contains`: with the clause bound, `$clause <: contains `{}` as
  $block` underlines exactly the braces, two columns wide, including `{ }` written with a space, because the match is
  structural and not textual.
- The statement itself is reachable as a bare wildcard, `$statement` with a text constraint, which is the only shape
  that reaches `import defaultOnly, {} from`. Its danger is measured: without a second constraint the wildcard also
  binds the program node, and an `or` of two anchor regexes then reports the whole file (`sample.js` 1:1 to 9:33) next
  to the correct lines. Pinning the regex to a single line (`[^\n]*`) removes that match.
- Two probe diagnostics that looked like false positives were Biome's own TypeScript-only warnings, `'import type' are
  a TypeScript only feature` and `'export type' declarations are a TypeScript only feature`, which appear because the
  probe file was `.js`. The fixtures put those forms in `positive.ts`.

L3. Chosen shape, three branches in one `or`, message literal (the dialect limitation of #6 and #7 again):

- Import statements, span on the empty block: `$statement` where the statement text full-matches
  `r"^\s*import[^\n]*\{\s*\}[^\n]*from[^\n]+$"` and `$statement <: contains `{}` as $block`.
- `export {} from $spec` and `export type {} from $spec`, span on the statement, because the empty export clause has no
  node to bind.

Measured on a probe file: `import {}`, `import type {}`, `import defaultOnly, {}`, `import { }` and
`import type { }` each report once with the braces underlined; `export {} from` and `export { } from` report once with
the statement underlined; `export {};`, `import "./side-effect.js";`, `import * as ns from`, `export * from`,
`import { alpha } from`, `const empty = {};`, `export default {};` and `import { /* none */ }` report nothing.

L4. T1 (fixtures, fixture-local `biome.json`, suite). RED observed: `node --test
test/rules/no-empty-named-blocks.test.js` exits 1 with `# pass 0` / `# fail 5`, because the plugin key named by the
fixture config does not exist yet, so the positive fixtures yield 0 diagnostics where 3 and 1 are expected; `npm test`
prints `# tests 47`, `# pass 42`, `# fail 5`. The parent commit prints 42, so GREEN owes 47.

L5. T2 (rule, manifest entry, root `biome.json`, README row, docs page, probe evidence). GREEN observed: the suite
`# pass 5` / `# fail 0`; `npm test` `# pass 47` / `# fail 0`; `node --test test/manifest.test.js` 2 of 2;
`npx biome inspect plugins` lists `noEmptyNamedBlocks (listed directly)`; `npm run lint:fixture` 14 files checked, 0
failures, with `no-empty-named-blocks/positive.js` exiting 1 under `--error-on-warnings` against the severity-promoted
copy and `negative.js` exiting 0.

Acceptance measurements, verbatim from the run:

- `positive.js`: exit 0, 3 diagnostics, `plugin` `info`, lines 1, 2 and 3, columns 8, 1 and 21.
- `positive.ts`: exit 0, 1 diagnostic, `plugin` `info`, line 1, column 13.
- `negative.js`: exit 0, 0 diagnostics.
- `--error-on-warnings` on `negative.js`: exit 0. On `positive.js`: exit 0, because `info` never fails.
- `--profile-rules` on both positive fixtures: `plugin/biome-quality/noEmptyNamedBlocks` 2 runs, 20.031ms total, plus
  `correctness/noTypeOnlyImportAttributes` 4 runs that report no diagnostic; the four infos printed are all this rule.
- `biome check --write --linter-enabled=false` on a temp copy of `positive.js`: exit 0, "Fixed 1 file", and the only
  change is a blank line inserted between statements. The import assist does not drop the empty block, so a project
  running `biome check --write` still sees the diagnostic afterwards.
- Stress probe on a temp directory: `.tsx` (default plus empty block in JSX file) 2 diagnostics with the block and the
  statement spanned; a `.ts` file with `import type {}`, `export {};` and `export type {}` 2 diagnostics and nothing on
  `export {};`; a file of object literals 0; a one-line file with two empty-block imports 2 diagnostics, no program
  span.
- Self-lint baseline unchanged: `npx biome lint .` 142 files, 5 warnings, 38 infos (the 4 new infos are this rule on
  its own fixtures).

L6. T3 (false-positive budget). Declared corpus measured at pinned commits: 5 repositories, 272 files, 50,182 lines,
0 hits, 0 hits per 1,000 lines, 0 per file. Own `rules/` and `test/`: 39 files, 1,191 lines, 4 hits, 3.36 per 1,000
lines, 3 in one file, all four the positive fixtures.

The declared corpus holds no instance of the form, so the ten-hit minimum could not be met from it. Six repositories
whose code a literal search says carries the form were added as a supplementary tier: 911 files, 68,343 lines, 18 hits,
0.26 per 1,000 lines, 7 in one file. Classification: 14 true positives, 4 debatable (`import type {} from` used to pull
in ambient declarations), 0 false positives, 22 rows in total. A text scan of all eleven repositories found 19 lines
matching the shapes; the single unreported one is a bare `export {}`, which is the declared narrowing.

`leaflet-vectorgrid/src/bundle-extra.js` trips the per-file threshold with 7 hits against a limit of 3. Per S10 that
means exclusion from v1.0.0. The maintainer was asked with the measurement in hand and chose to keep the rule at `info`
and record the cluster, because all 7 are bundling statements that are the defect the rule reports. Decision recorded
in the issue comment, in `evidence/no-empty-named-blocks/fp-corpus.md` and in the docs page. Same shape as the `qgrid`
decision for `noWebpackLoaderSyntax`.

Slice: 556 authored changed lines in two commits before this one, past the ~400-line slice. Recorded here rather than
rewritten; delivery is one pull request with three commits, the test slice first so the RED is visible.

L7. Delivery. Branch `issue/8-no-empty-named-blocks`, three commits, 687 authored changed lines across 13 files.
Pull request https://github.com/borjalofe/biome-quality/pull/45 with `Closes #8` in the body from the first version,
CI `node 22` green twice, and the decision plus the deviations written to
https://github.com/borjalofe/biome-quality/issues/8#issuecomment-7624479801. RDD assess on the committed range
`11cd002..HEAD`: risk `medium`, reason `configuration_change` on `biome-manifest.json`, `reviewDue` false
(`under_budget`), plan `writerSelfVerification` with no independent verifier, so no native review was started.

Checks observed at the delivered head, in order: suite `# pass 5` / `# fail 0`, `npm test` `# pass 47` / `# fail 0`,
`node --test test/manifest.test.js` 2 of 2, `npm run lint:fixture` 14 files checked 0 failures, `npx biome lint .` 142
files with the baseline 5 warnings and 38 infos, working tree clean. Merging remains the maintainer's decision.
