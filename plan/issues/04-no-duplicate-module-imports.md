---
key: no-duplicate-module-imports
title: [UPDATE] Add noDuplicateModuleImports rule (parity: import-x/no-duplicates)
labels: rule, parity
milestone: v1.0.0
---

# noDuplicateModuleImports

## Context

Two import statements naming the same module compile and run, so no build step complains. ESM still evaluates that
module once, so the cost is not double work; the cost is that one module's bindings are spread over two places, a
later edit updates one statement and leaves the other naming a binding the module no longer exports, and the reviewer
has to reconcile both lists by hand. The same holds for repeated `require("...")` calls on one specifier in CommonJS
code. Biome 2.6.10 reports nothing here at lint time; the import assist only acts when a human runs it with `--write`.

## Scope

Detects, within one file, a second static `import` statement or a second bare `require("...")` call whose module
specifier is textually identical to a specifier that appeared in an earlier statement. One diagnostic per later
statement, span on that statement, message quoting the specifier it duplicates.

Target languages: JavaScript and TypeScript, including JSX files.

Severity `info`. A duplicate import is a drift and readability defect, not a broken build, so it never fails a project
that did not opt in; the severity lives in the rule (S3) and the dev/prod cut stays `biome lint --error-on-warnings`.
Source parity: `import-x/no-duplicates`.

## Cases

Positive fixture `test/fixtures/no-duplicate-module-imports/positive.js`:

```js
1  import defaultA from "./alpha.js";
2  import { beta } from "./alpha.js";
3  import * as gamma from "./gamma.js";
4  import "./side-effect.js";
5  import "./side-effect.js";
6  const deltaOne = require("./delta.js");
7  const deltaTwo = require("./delta.js");
8  import first from "./first.js";
9  import third from "./gamma.js";
```

Positive fixture `test/fixtures/no-duplicate-module-imports/positive.ts`, because `import type` is not valid
JavaScript:

```ts
1  import type { Shape } from "./types.js";
2  import { implementation } from "./types.js";
```

Negative fixture `test/fixtures/no-duplicate-module-imports/negative.js`:

```js
1  import defaultA from "./Alpha.js";
2  import { beta } from "./alpha.js";
3  const lazyModule = await import("./alpha.js");
4  import { gamma } from "../alpha.js";
```

| Fixture line | Expected diagnostic | Why |
| --- | --- | --- |
| `positive.js:2` | 1 diagnostic, line 2 | second import of `"./alpha.js"`; the later statement is the redundant one |
| `positive.js:5` | 1 diagnostic, line 5 | second side-effect import of `"./side-effect.js"` |
| `positive.js:7` | 1 diagnostic, line 7 | second `require("./delta.js")`, the CommonJS form |
| `positive.js:9` | 1 diagnostic, line 9 | `"./gamma.js"` was imported on line 3 with a namespace binding; the comparison is on the specifier, not on the binding form |
| `positive.ts:2` | 1 diagnostic, line 2 | type-only import followed by a value import of one module. This is the declared false-positive surface of the source rule and the message names it, so the reader is told to write one statement with inline `type` modifiers instead of reading it as an error |
| `negative.js:1` vs `:2` | no diagnostic | `"./Alpha.js"` and `"./alpha.js"` are different specifiers; the rule compares text and never resolves paths |
| `negative.js:3` | no diagnostic | dynamic `import()` is not compared (see Out of scope) |
| `negative.js:4` | no diagnostic | `"../alpha.js"` is a different specifier from `"./alpha.js"` |

Totals the suite asserts: `positive.js` 4 diagnostics at lines 2, 5, 7, 9; `positive.ts` 1 diagnostic at line 2;
`negative.js` 0.

## Why Biome 2.6.10 does not cover it

Parity row from `plan/parity-table.tsv`, columns `verdict` and `evidence`, verbatim: `gap`, `none`. The measurement
behind that row: 1,231 ESLint rules from 11 installed families compared against the 723 JavaScript and TypeScript
Biome rule ids (L3, L4 in `odd/tasks/biome-quality.md`), with `gap` defined in `plan/parity-summary.md` as "no Biome
lint rule and no assist action covers it", so the 13 assist `source` actions were part of the comparison.
`biome migrate eslint` lists the rule among the 834 not implemented (discovery, "ESLint side").

Two things the implementation measures instead of assuming, both recorded in the PR body:

1. `biome lint --profile-rules` on the positive fixture with only this plugin enabled: no built-in Biome rule
   reports on it, so the diagnostic in the gate output is ours.
2. `biome check --write --linter-enabled=false` on a copy of `positive.js` in a system temp directory: whether the
   import assist merges the duplicate when it runs. The observed outcome is evidence, not a scope change; this rule
   reports during plain `biome lint`, and the assist only acts on an explicit `--write`.

## Commit plan

1. `test(rules): pin noDuplicateModuleImports cases`. Fixtures above, the fixture-local `biome.json` that enables
   `biome-quality/noDuplicateModuleImports`, and `test/rules/no-duplicate-module-imports.test.js` with 5 assertions.
   RED observed before any rule file exists: the suite fails because the listed plugin rule is missing, so the
   positive fixture yields 0 diagnostics where 4 are expected. Risk: low.
2. `feat(rules): noDuplicateModuleImports`. `rules/no-duplicate-module-imports.grit`, the manifest entry
   `{"noDuplicateModuleImports": "./rules/no-duplicate-module-imports.grit"}`, the README row and
   `docs/rules/no-duplicate-module-imports.md`. GREEN: the 5 assertions pass and `biome inspect plugins` lists the
   key as "listed directly". Risk: high, ships alone in its own commit: a cross-statement specifier comparison is the
   pattern shape S4 warns about, and a pattern that silently matches nothing is the first thing the step 1 suite
   catches. Fallback if the two-statement form is rejected at parse time: a pattern over one snippet holding both
   statements, measured the same way.
3. `docs(rules): record noDuplicateModuleImports false-positive budget`. Fills the corpus table in the rule doc.
   Risk: low.

## Acceptance

- `node --test test/rules/no-duplicate-module-imports.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five
  subtests are: `positive.js` reports exactly 4 diagnostics; those 4 land on lines 2, 5, 7 and 9; `positive.ts`
  reports exactly 1 at line 2; `negative.js` reports 0; every reported diagnostic carries `severity` `info`.
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.
- `npx biome lint --reporter=json test/fixtures/no-duplicate-module-imports/positive.js`: exit 0, exactly 4
  diagnostics, `location.span` lines 2, 5, 7 and 9, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-duplicate-module-imports/positive.ts`: exit 0, exactly 1
  diagnostic at line 2, `severity` `info`.
- `npx biome lint --error-on-warnings test/fixtures/no-duplicate-module-imports/negative.js`: exit 0, 0 diagnostics.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noDuplicateModuleImports": "./rules/no-duplicate-module-imports.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noDuplicateModuleImports` as "listed directly".

## False-positive budget

Declared before implementation, per S7. Corpus: five small OSS repositories cloned at a pinned commit (one TypeScript
ESM library, one Node CLI, one browser utility, one test-heavy project, one CommonJS-era project) plus this
package's own `rules/` and `test/` once they exist.

Method: for each corpus repository, `npx biome lint --config-path <scratch>/biome.json --reporter=json <repo path>`,
where the config enables only this plugin key and lives in a system temp directory, never inside the corpus
repository. Hits are counted per file and per 1,000 lines from the JSON reporter output (`location.path`,
`location.span`) against the corpus line count. No number is quoted here before it is measured; the measured numbers
go into `docs/rules/no-duplicate-module-imports.md`.

Thresholds: more than 3 hits in one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from
v1.0.0 with the measurement attached to the issue. A rule that already ships at `info` has no lower severity to fall
back to (S3, S7), so exclusion is the only remaining lever.

Ten hand-classified hits, minimum, in a table with the columns repository, `file:line`, snippet, classification
(`true positive`, `false positive`, `debatable`), reason. The type-only case from `positive.ts` is expected among the
`debatable` rows and is classified from corpus code, not from the fixture.

## How to use

```json
{
  "plugins": ["biome-quality/noDuplicateModuleImports"]
}
```

The key after the slash is the manifest key, not the rule file name (S1, S4).

## Evidence

- `test/fixtures/no-duplicate-module-imports/`: `positive.js`, `positive.ts`, `negative.js`, `biome.json`.
- `test/rules/no-duplicate-module-imports.test.js`.
- In the PR body: the RED run and the GREEN run, the `--profile-rules` output from the Why section, and the import
  assist probe result.
- In `docs/rules/no-duplicate-module-imports.md` under `## Measured false positives`: hits per file, hits per 1,000
  lines, the corpus list with pinned commits, and the ten classified hits.

## Documentation

README row, in the rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noDuplicateModuleImports` | `import-x/no-duplicates` | `info` | A second `import` statement or `require` call for a module specifier already used in the same file. |

`docs/rules/no-duplicate-module-imports.md` outline: what it reports; one before/after pair (`import a from "./m.js";`
plus `import { b } from "./m.js";` becomes `import a, { b } from "./m.js";`); why the severity is `info`; the parity
row (`gap`, `none`) and the measurement behind it; the type-only note and the message wording that covers it; the
bypass list from Out of scope; the measured false-positive table.

## Out of scope

- Dynamic `import()` of a specifier that is already statically imported: the two request forms are not compared.
- A module that is both imported and re-exported (`export { x } from "./m.js"`).
- Different specifiers that resolve to one file (`./m.js` and `./m`), because the rule never resolves paths.
- Duplicates across files, or a duplicate left behind after one import was renamed.
- An autofix. This rule reports only; merging statements stays a human or assist decision.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-duplicate-module-imports"}
```

`<n>` is the published issue number, replaced at publication; the branch is `issue/<n>-no-duplicate-module-imports`
and the PR body carries `Closes #<n>`.
