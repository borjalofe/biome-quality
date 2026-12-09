---
key: no-empty-named-blocks
title: [UPDATE] Add noEmptyNamedBlocks rule (parity: import-x/no-empty-named-blocks)
labels: rule, parity
milestone: v1.0.0
---

# noEmptyNamedBlocks

## Context

`import {} from "./side-effects.js"` and `import first, {} from "./mixed.js"` state an empty binding list where the
author either meant a side-effect import or lost a binding during a refactor. A reviewer cannot tell which from the
code, and the empty list survives review because it reads as intentional. In TypeScript the type-only variant
`import type {} from "./types.js"` is worse: it claims a type dependency while importing no name, so the module is
loaded for nothing. Biome 2.6.10 reports nothing here at lint time.

## Scope

Detects an empty named binding list `{}` in three statement forms: a static `import` with a module specifier, an
`import type ... from` statement, and an `export ... from` statement with a specifier. One diagnostic per statement,
span on the empty block, message naming the two forms the author most likely meant.

`export {};` without a specifier is not reported: that form is a legal module marker and carries no module request.
The boundary is declared in Out of scope.

Target languages: JavaScript and TypeScript, including JSX files.

Severity `info`. Nothing breaks at build or runtime, so the rule reports the uninformative form without failing a
project that did not opt in. Source parity: `import-x/no-empty-named-blocks`.

## Cases

Positive fixture `test/fixtures/no-empty-named-blocks/positive.js`:

```js
1  import {} from "./side-effects.js";
2  export {} from "./re-export.js";
3  import defaultOnly, {} from "./mixed.js";
```

Positive fixture `test/fixtures/no-empty-named-blocks/positive.ts`, because `import type` is not valid JavaScript:

```ts
1  import type {} from "./types.js";
```

Negative fixture `test/fixtures/no-empty-named-blocks/negative.js`:

```js
1  import { alpha } from "./alpha.js";
2  import defaultExport from "./default.js";
3  import "./side-effect.js";
4  export {};
5  import * as namespace from "./namespace.js";
6  export * from "./star.js";
```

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

Totals the suite asserts: `positive.js` 3 diagnostics at lines 1, 2, 3; `positive.ts` 1 diagnostic at line 1;
`negative.js` 0, including line 4.

## Why Biome 2.6.10 does not cover it

Parity row from `plan/parity-table.tsv`, columns `verdict` and `evidence`, verbatim: `gap`, `none`. The measurement
behind that row: 1,231 ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule
ids (L3, L4 in `odd/tasks/biome-quality.md`), with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and
no assist action covers it", so the 13 assist `source` actions were part of the comparison. `biome migrate eslint`
lists the rule among the 834 not implemented.

Two things the implementation measures instead of assuming, both recorded in the PR body:

1. `biome lint --profile-rules` on the positive fixture with only this plugin enabled: no built-in Biome rule reports
   on it, in particular no unused-import family rule.
2. `biome check --write --linter-enabled=false` on a copy of `positive.js` in a system temp directory: whether the
   import assist rewrites the empty block when it runs. The observed outcome is evidence, not a scope change; this
   rule reports during plain `biome lint`, and the assist only acts on an explicit `--write`.

## Commit plan

1. `test(rules): pin noEmptyNamedBlocks cases`. Fixtures above, the fixture-local `biome.json` enabling
   `biome-quality/noEmptyNamedBlocks`, and `test/rules/no-empty-named-blocks.test.js` with 5 assertions. RED observed:
   the suite fails because the listed plugin rule does not exist yet, so the positive fixtures yield 0 diagnostics
   where 3 and 1 are expected. Risk: low.
2. `feat(rules): noEmptyNamedBlocks`. `rules/no-empty-named-blocks.grit`, the manifest entry
   `{"noEmptyNamedBlocks": "./rules/no-empty-named-blocks.grit"}`, the README row and
   `docs/rules/no-empty-named-blocks.md`. GREEN: the 5 assertions pass and `biome inspect plugins` lists the key as
   "listed directly". Risk: high, ships alone in its own commit: the `export {};` exemption depends on matching the
   statement form and not just the block, and a pattern that ignores the form would report `negative.js:4`. The step 1
   suite catches it.
3. `docs(rules): record noEmptyNamedBlocks false-positive budget`. Fills the corpus table in the rule doc.
   Risk: low.

## Acceptance

- `node --test test/rules/no-empty-named-blocks.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five subtests
  are: `positive.js` reports exactly 3 diagnostics; those 3 land on lines 1, 2 and 3; `positive.ts` reports exactly 1
  at line 1; `negative.js` reports 0, including line 4; every reported diagnostic carries `severity` `info`.
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.
- `npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/positive.js`: exit 0, exactly 3 diagnostics,
  `location.span` lines 1, 2 and 3, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/positive.ts`: exit 0, exactly 1 diagnostic at
  line 1, `severity` `info`.
- `npx biome lint --reporter=json test/fixtures/no-empty-named-blocks/negative.js`: exit 0, exactly 0 diagnostics, in
  particular none on line 4.
- `npx biome lint --error-on-warnings test/fixtures/no-empty-named-blocks/negative.js`: exit 0.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noEmptyNamedBlocks": "./rules/no-empty-named-blocks.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noEmptyNamedBlocks` as "listed directly".

## False-positive budget

Declared before implementation, per S7. Corpus: five small OSS repositories cloned at a pinned commit (one TypeScript
ESM library, one Node CLI, one browser utility, one test-heavy project, one CommonJS-era project) plus this package's
own `rules/` and `test/` once they exist.

Method: for each corpus repository, `npx biome lint --config-path <scratch>/biome.json --reporter=json <repo path>`,
where the config enables only this plugin key and lives in a system temp directory, never inside the corpus
repository. Hits are counted per file and per 1,000 lines from the JSON reporter output against the corpus line count.
No number is quoted here before it is measured; the measured numbers go into `docs/rules/no-empty-named-blocks.md`.

Thresholds: more than 3 hits in one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from
v1.0.0 with the measurement attached to the issue. A rule that already ships at `info` has no lower severity to fall
back to (S3, S7), so exclusion is the only remaining lever.

Ten hand-classified hits, minimum, in a table with the columns repository, `file:line`, snippet, classification
(`true positive`, `false positive`, `debatable`), reason. `plan/02-scope.md` declares no expected false positive for
this rule, so a corpus hit classified `false positive` is treated as a pattern defect and fixed before the budget is
recorded as passing. A hit on a bare `export {};` is a pattern defect by definition, because the narrowing excludes
that form.

## How to use

```json
{
  "plugins": ["biome-quality/noEmptyNamedBlocks"]
}
```

The key after the slash is the manifest key, not the rule file name (S1, S4).

## Evidence

- `test/fixtures/no-empty-named-blocks/`: `positive.js`, `positive.ts`, `negative.js`, `biome.json`.
- `test/rules/no-empty-named-blocks.test.js`.
- In the PR body: the RED run and the GREEN run, the `--profile-rules` output, and the import assist probe result from
  the Why section.
- In `docs/rules/no-empty-named-blocks.md` under `## Measured false positives`: hits per file, hits per 1,000 lines,
  the corpus list with pinned commits, and the ten classified hits.

## Documentation

README row, in the rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noEmptyNamedBlocks` | `import-x/no-empty-named-blocks` | `info` | An empty `{}` named block in an `import`, an `import type` or an `export ... from` statement that has a module specifier. |

`docs/rules/no-empty-named-blocks.md` outline: what it reports; one before/after pair for each direction
(`import {} from "./m.js";` becomes `import "./m.js";`, and `import x, {} from "./m.js";` becomes
`import x from "./m.js";`); why `export {};` is exempt; why the severity is `info`; the parity row (`gap`, `none`) and
the measurement behind it; the bypass list from Out of scope; the measured false-positive table.

## Out of scope

- `export {};` without a specifier, the module marker form.
- An empty block in a declaration file that exists only to satisfy a type check of an ambient module.
- Empty blocks produced by a code generator that runs after lint.
- A missing binding that was meant to be named: the rule reports the empty block, it cannot know the intended name, and
  it ships no autofix for that reason.
- An autofix. Deleting a specifier changes which modules load, so the change stays manual.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-empty-named-blocks"}
```

`<n>` is the published issue number, replaced at publication; the branch is `issue/<n>-no-empty-named-blocks` and the
PR body carries `Closes #<n>`.
