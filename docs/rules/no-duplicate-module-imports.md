# noDuplicateModuleImports

Parity: `import-x/no-duplicates`. Severity: `info`. Manifest key: `noDuplicateModuleImports`.

## What it reports

A second `import` statement, or a second `require("...")` call, whose module specifier is textually identical to
the specifier in the statement right above it. One diagnostic per later statement, spanned on that statement.

The specifier is compared as text. The rule never resolves paths, so `./alpha.js` and `./Alpha.js` are different
modules to it, and so are `./alpha.js` and `../alpha.js`.

Biome 2.6.10 reports nothing here at lint time: the import assist only acts when a human runs `biome check --write`.
The defect is drift, not a broken build. One module's bindings spread over two statements, a later edit updates one
statement and leaves the other naming a binding the module no longer exports, and the reviewer reconciles both lists
by hand.

## Before and after

```js
import a from "./m.js";
import { b } from "./m.js";
```

One statement, one place to read:

```js
import a, { b } from "./m.js";
```

And for CommonJS:

```js
const first = require("./m.js");
const second = require("./m.js");
```

becomes

```js
const { first, second } = require("./m.js");
```

The rule reports and never rewrites. Merging statements stays a human or assist decision, so no fix is offered.

## Why the severity is info

A duplicate import is a readability and drift defect, not a behavior change: the module is evaluated once either way.
`info` means the rule never fails a project that did not opt in, and the dev/prod cut stays `biome lint
--error-on-warnings`, which promotes `warn` and leaves `info` alone. A project that wants this rule to fail its own
build enables its own severity in `biome.json`.

## Parity row and its measurement

From `plan/parity-table.tsv`, columns `verdict` and `evidence`: `gap`, `none`. The row comes from comparing 1,231
ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule ids (evidence L3, L4), with
`gap` defined in `plan/parity-summary.md` as "no Biome lint rule and no assist action covers it", so the 13 assist
`source` actions were part of the comparison. `biome migrate eslint` lists the rule among the 834 it does not
implement.

Two things measured rather than assumed, both recorded in the pull request body:

- `biome lint --profile-rules` on the positive fixture with only this plugin enabled reports no built-in Biome rule,
  so the diagnostic in the gate output is ours.
- `biome check --write --linter-enabled=false` on a copy of the positive fixture shows what the import assist does
  with the duplicate when a human asks for a write.

## The type-only case

```ts
import type { Shape } from "./types.js";
import { implementation } from "./types.js";
```

This pair is reported, and it is the declared false-positive surface of the source rule rather than an error: the two
imports are one module, and TypeScript lets a consumer merge them with an inline modifier. The message names that
route, so the reader is told to write one statement instead of reading the report as a duplicate value import:

```ts
import { type Shape, implementation } from "./types.js";
```

## Limits of the pattern dialect

The rule compares a statement with **the one right before it**. The plugin dialect has no ordered search backwards:
`after` addresses the previous sibling only, `contains ... until ...` orders statements but reports one match per file
and cannot span a node bound inside it, and a two-statement snippet does not match a statement sequence at all. The
measured shapes are in `evidence/no-duplicate-module-imports/probe.md`.

So a duplicate separated from its twin by other statements is a **known false negative**. `test/fixtures/no-duplicate-module-imports/positive.js`
keeps that case on line 9, where `"./gamma.js"` was imported on line 3 with a namespace binding, and the suite asserts
three diagnostics, not four.

The message also cannot quote the specifier: `register_diagnostic` takes a literal message, and a metavariable inside
one prints verbatim. The span carries which statement the report is about.

## Known bypasses

- A dynamic `import()` of a specifier that is already statically imported: the two request forms are not compared.
- A module that is both imported and re-exported, `export { x } from "./m.js"`.
- Different specifiers that resolve to one file, `./m.js` and `./m`, because paths are never resolved.
- Duplicates across files, and a duplicate left behind after one import was renamed.
- An autofix. This rule reports only.

## Measured false positives

Eleven repositories pinned by commit (781,447 lines) plus this package's own `rules/` and `test/`, with the rule enabled
alone and the numbers taken from the JSON reporter. The full table, the split by scope and twelve hand-classified hits
are in `evidence/no-duplicate-module-imports/fp-corpus.md`.

| Scope | Lines | Hits | Hits / 1k lines | Max in one file |
| --- | --- | --- | --- | --- |
| Source code, outside a top-level `tests/` | 260,149 | 4 | 0.015 | 2 |
| Fixture trees | 521,298 | 94 | 0.180 | 21 |

Nine of the twelve classified hits are true positives; both false positives come from one mechanism, a `require` whose
argument is a variable declared in the statement directly above:

```js
const docsPackagePath = path.join(__dirname, "docs", "package.json");
const docsPackage = require(docsPackagePath);
```

The loose earlier-side predicate reads the declaration as a repeat of the specifier. It is the cost of the only
earlier-side predicate the dialect accepts, measured in `evidence/no-duplicate-module-imports/probe.md`: a precise list
of statement forms on that side stops matching as soon as a `require($spec)` branch joins it. A caller that computes a
path into a variable is the case to expect this rule to over-report.

No source-code file in the corpus reaches three hits. The files that exceed that are formatter fixtures that repeat one
import on purpose, such as `prettier`'s `tests/format/js/import/empty-import.js` with 21 side-effect imports of `'a'`.
