# noDuplicateModuleImports (issue #5)

Specification: issue #5 body, `[UPDATE] Add noDuplicateModuleImports rule (parity: import-x/no-duplicates)`. This
document records the session trace; the issue body is the specification and wins on any disagreement.

## Specs

S1. Detects, within one file, a second static `import` statement or a second bare `require("...")` call whose module
specifier is textually identical to a specifier that appeared in an earlier statement. One diagnostic per later
statement, span on that statement, message quoting the specifier it duplicates.

S2. Target languages: JavaScript and TypeScript, including JSX. Severity `info`.

S3. `test/fixtures/no-duplicate-module-imports/positive.js` totals: 4 diagnostics at lines 2, 5, 7 and 9. Line 2
duplicates `"./alpha.js"` from line 1; line 5 duplicates `"./side-effect.js"` from line 4; line 7 duplicates
`require("./delta.js")` from line 6; line 9 duplicates `"./gamma.js"` from line 3 across binding forms.

S4. `test/fixtures/no-duplicate-module-imports/positive.ts` totals: 1 diagnostic at line 2, the type-only case
(`import type { Shape }` then `import { implementation }`). The message names that surface.

S5. `test/fixtures/no-duplicate-module-imports/negative.js` totals: 0. `"./Alpha.js"` vs `"./alpha.js"`,
`"./alpha.js"` vs `"../alpha.js"`, and dynamic `import()` are all no diagnostic: the rule compares text and never
resolves paths.

S6. `node --test test/rules/no-duplicate-module-imports.test.js`: exit 0, `# pass 5`, `# fail 0`. The five subtests
are: `positive.js` exactly 4 diagnostics; those 4 on lines 2, 5, 7 and 9; `positive.ts` exactly 1 at line 2;
`negative.js` 0; every diagnostic `severity` `info`.

S7. `npm test`: exit 0, `# fail 0`, and `# pass` equal to the parent commit count plus 5. The parent-commit count is
quoted from the RED run.

S8. `npx biome lint --error-on-warnings test/fixtures/no-duplicate-module-imports/negative.js`: exit 0, 0 diagnostics.
The positive fixture exits 1 under that flag when linted against a severity-promoted copy of the rule built in a temp
directory; the shipped file keeps `info`.

S9. `node --test test/manifest.test.js`: exit 0 with the entry
`{"noDuplicateModuleImports": "./rules/no-duplicate-module-imports.grit"}` present, and `npx biome inspect plugins`
lists `noDuplicateModuleImports` as "listed directly".

S10. Two measurements recorded in the PR body, not assumed: `biome lint --profile-rules` on the positive fixture with
only this plugin enabled shows no built-in Biome rule reporting there; `biome check --write --linter-enabled=false` on
a copy of `positive.js` in a temp directory records whether the import assist merges the duplicate. The observed
outcome is evidence, not a scope change.

S11. False-positive budget, declared before implementation: five pinned OSS repositories plus this package's own
`rules/` and `test/`; config in a temp directory, never inside the corpus repo; hits per file and per 1,000 lines from
the JSON reporter. More than 3 hits in one file or more than 5 hits per 1,000 lines means exclusion from v1.0.0 with
the measurement attached. Ten hand-classified hits minimum: repository, `file:line`, snippet, classification
(`true positive`, `false positive`, `debatable`), reason, with the type-only case classified from corpus code.

S12. README row in the rule table:
`| noDuplicateModuleImports | import-x/no-duplicates | info | A second import statement or require call for a module specifier already used in the same file. |`

S13. `docs/rules/no-duplicate-module-imports.md` outline: what it reports; one before/after pair (`import a from
"./m.js";` plus `import { b } from "./m.js";` becomes `import a, { b } from "./m.js";`); why the severity is `info`;
the parity row (`gap`, `none`) and its measurement; the type-only note and the message wording that covers it; the
bypass list from Out of scope; the measured false-positive table under `## Measured false positives`.

S14. Out of scope, no diagnostic: dynamic `import()` of an already statically imported specifier; a module both
imported and re-exported (`export { x } from "./m.js"`); different specifiers that resolve to one file (`./m.js` vs
`./m`); duplicates across files; and any autofix. The rule reports only.

S15. Commit plan: T1 `test(rules): pin noDuplicateModuleImports cases` (fixtures, fixture-local `biome.json`,
5 assertions, RED before the rule exists, risk low); T2 `feat(rules): noDuplicateModuleImports` (rule + manifest +
README + docs, GREEN, risk high, ships alone); T3 `docs(rules): record noDuplicateModuleImports false-positive
budget` (corpus table, risk low).

## Tasks

| ID | Specs | Route | State |
| --- | --- | --- | --- |
| T1 | S3-S8, S15 | inline | pending |
| T2 | S1, S2, S9-S10, S12-S13, S15 | inline | pending |
| T3 | S11, S13 | inline + corpus measurement | pending |

## Log

L1 (user, verbatim): "#41 mergeada, con qué continuamos?" then the choice of issue #5 over #6, #7 and #8.
L2 (agent, decision): the specification is the issue body, so this document points at it instead of copying it, and
records only the session-level trace.
