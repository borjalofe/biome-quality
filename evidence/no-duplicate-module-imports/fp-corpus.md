# noDuplicateModuleImports: false-positive budget

Measured before the pull request, with the rule enabled alone (`root: true`, that one `.grit` file,
`linter.rules.preset: "none"`), config in a system temp directory, JSON reporter, and each repository cloned at a pinned
tag. The `plugin` category of the JSON report is what counts; every other category belongs to other rules or to the
parser and is excluded.

## Corpus

| Repository | Tag | Commit | Files | Lines | Rule hits | Hits / 1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ofetch` | `v1.5.1` | `d61b2fc` | 19 | 1,480 | 0 | 0 | 0 |
| `http-server` | `v14.1.1` | `af0ac3e` | 52 | 3,988 | 0 | 0 | 0 |
| `DOMPurify` | `3.5.1` | `64db587` | 38 | 26,507 | 1 | 0.038 | 1 |
| `supertest` | `v7.3.2` | `aff97e7` | 11 | 4,581 | 1 | 0.218 | 1 |
| `debug` | `4.4.3` | `6b2c5fb` | 7 | 1,081 | 0 | 0 | 0 |
| `chalk` | `v5.6.2` | `5155778` | 13 | 1,156 | 0 | 0 | 0 |
| `express` | `4.21.2` | `1faf228` | 152 | 23,626 | 0 | 0 | 0 |
| `js-yaml` | `4.1.0` | `2cef47b` | 154 | 8,502 | 0 | 0 | 0 |
| `eslint` | `v9.34.0` | `b8875f6` | 1,488 | 551,594 | 5 | 0.009 | 2 |
| `prettier` | `3.6.2` | `7a8b05f` | 5,083 | 141,162 | 91 | 0.645 | 21 |
| `axios` | `v1.8.4` | `9f6f97b` | 165 | 17,770 | 0 | 0 | 0 |
| **Total** | | | **7,182** | **781,447** | **98** | **0.125** | |
| This package, `rules/` + `test/` | | | 28 | 958 | 4 | 4.18 | 3 |

The eleven repositories are the five the issue names plus six added when the five produced too few hits to classify ten
by hand. Lines count `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx` outside `node_modules`, `.git`,
`dist`, `build`, `coverage`, `.next`, `vendor` and `out`.

## Split by scope

The corpus has to be split, because a fixture tree is not consumer code.

| Scope | Lines | Hits | Hits / 1k lines | Max hits in one file |
| --- | --- | --- | --- | --- |
| Source code (everything outside a top-level `tests/`) | 260,149 | 4 | 0.015 | 2 (`eslint/Makefile.js`) |
| Fixture trees (`tests/`, mostly `prettier/tests/format`) | 521,298 | 94 | 0.180 | 21 (`prettier/tests/format/js/import/empty-import.js`) |

Both scopes stay under 5 hits per 1,000 lines. The per-file threshold of 3 is exceeded only by formatter fixtures that
repeat one import on purpose: `prettier/tests/format/js/import/empty-import.js` holds 21 side-effect imports of `'a'`
with different comment placement, which is exactly what that file tests the formatter with. No source-code file in the
corpus exceeds 2.

## Twelve hand-classified hits

| # | Repository | Location | Snippet | Classification | Reason |
| --- | --- | --- | --- | --- | --- |
| 1 | `supertest` | `lib/test.js:9` | `const { STATUS_CODES } = require('http');` after `const http = require('http');` | true positive | Two `require` calls for `http`; one statement destructures `STATUS_CODES`, the other binds the whole module. |
| 2 | `DOMPurify` | `typescript/commonjs-typescript-4.4/index.ts:5` | `import type { Config } from 'dompurify';` after `import * as dompurify from 'dompurify';` | true positive | The type-only case, classified from corpus code. The two statements are one module; `import { type Config }` in the first merges them. |
| 3 | `eslint` | `tests/fixtures/ts-config-files/ts/const-enums/eslint.config.ts:2` | `import { Severity } from "../../helper";` after `import type { FlatConfig } from "../../helper";` | true positive | The same type-only shape as #2, in a config file that is meant to look like consumer code. |
| 4 | `eslint` | `tests/fixtures/ts-config-files/ts/exports-promise/some-external-config.mts:2` | `import { ESLintNameSpace } from "../../helper";` after `import type { FlatConfig } from "../../helper";` | true positive | Same pair as #3. |
| 5 | `eslint` | `tests/fixtures/ts-config-files/ts/local-namespace/eslint.config.ts:2` | `import { ESLintNameSpace } from "../../helper";` after `import type { FlatConfig } from "../../helper";` | true positive | Same pair as #3. |
| 6 | `eslint` | `Makefile.js:291` | `const data = require(filePath);` after the `const filePath = path.join(...)` declaration | false positive | The specifier is a variable, and the statement above it declares that variable. The loose earlier-side predicate reads the declaration as a match. |
| 7 | `eslint` | `Makefile.js:384` | `const docsPackage = require(docsPackagePath);` after the `const docsPackagePath = path.join(...)` declaration | false positive | Same mechanism as #6. Precisely the shape a consumer writes when a path is computed. |
| 8 | `prettier` | `tests/format/flow-repo/config_module_name_mapper_filetype/test.js:4` | `import {doesntExist} from "./SomeCSSFile.css";` after `import {className} from "./SomeCSSFile.css";` | true positive | Two imports of one file in a Flow resolution fixture; the file exists to be parsed, and the duplicate is real. |
| 9 | `prettier` | `tests/format/flow-repo/config_module_name_rewrite_haste/A.js:4` | `import {numVal as numVal1} from '1DoesntExist';` after `var m1 = require('1DoesntExist');` | true positive | Mixed forms, one module: a `require` then an `import`. Exactly what the rule is for, even though the module is fake. |
| 10 | `prettier` | `tests/format/flow-repo/import_type/import_type.js:10` | `import {foo1Inst} from "./ExportDefault_Class";` after `import type ClassFoo1 from "./ExportDefault_Class";` | true positive | Type-only pair again, in Flow syntax. |
| 11 | `prettier` | `tests/format/js/import/empty-import.js:3` | `import /* comment */ 'a';` after `import 'a';` | true positive, fixture input | Textually the same side-effect import twice; the file tests comment placement in an empty import. |
| 12 | this package | `test/fixtures/no-duplicate-module-imports/positive.js:7` | `const deltaTwo = require("./delta.js");` after `const deltaOne = require("./delta.js");` | true positive by design | The fixture the suite asserts on. |

Classification totals: nine true positives, two false positives, zero debatable. Both false positives come from one
mechanism, a `require` whose argument is a variable declared directly above; that is the cost of the only earlier-side
predicate the dialect accepts, recorded in `docs/rules/no-duplicate-module-imports.md` and in
`evidence/no-duplicate-module-imports/probe.md`.

## What the measurement changed

Nothing in the rule. It confirmed the budget and named the false-positive mechanism, which the rule's documentation now
carries instead of leaving it to a reader to discover. Two entries of the scoreboard were decided by it: no source-code
file in 260,149 lines reaches 3 hits, and the files that do are formatter fixtures, so the pre-declared exclusion rule
does not fire for consumer code. The evidence for that split is this table, not a judgement call.
