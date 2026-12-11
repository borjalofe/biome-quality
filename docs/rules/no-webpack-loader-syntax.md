# noWebpackLoaderSyntax

Parity: `import-x/no-webpack-loader-syntax`. Severity: `info`. Manifest key: `noWebpackLoaderSyntax`.

## What it reports

A string literal module specifier that contains `!`, in one of four positions: a static `import` statement, an
`export ... from` statement, a dynamic `import(...)` call and a `require(...)` call. One diagnostic per specifier.

Webpack reads `!` as a loader boundary: the segment before it names a loader, the segment after it names the resource.
No other module system knows that, so the string is looked up as a module name and found nowhere. The file still parses
and lints clean, because the request is a legal string, which is why the defect only appears when a second tool touches
the file: a Node script, a test runner, a different bundler, an ESM-aware resolver. The loading chain also lives outside
`webpack.config.js`, where the rest of the build is described, so a reviewer reads half the build in the source files.

Three inline forms are reported:

- `loader!resource`: `require("style-loader!./styles.css")`.
- `loader?query!resource`: `require("css-loader?modules!./theme.css")`.
- A leading `!resource`, which skips the loaders configured for that file: `await import("!raw-loader!./template.html")`.

The rule reads the specifier as text. It never resolves it and never reads `webpack.config.js`, so it cannot know
whether a loader is also configured for that file, or whether the file is only ever consumed by webpack.

## Before and after

```js
const style = require("style-loader!./styles.css");
```

becomes a loader rule in `webpack.config.js` plus a plain specifier in the source:

```js
const style = require("./styles.css");
```

The same applies to the other positions:

```js
import handler from "babel-loader!./handler.js";   // import
await import("!raw-loader!./template.html");        // dynamic import
export { config } from "json-loader!./config.json"; // re-export
```

The rule reports and never rewrites. Moving the loader out of the specifier changes the build configuration, and which
loaders apply to which files is a project decision, so no fix is offered.

## Why the severity is info

Inline loader syntax is deliberate in a webpack-only codebase, and the project may have no other consumer of those
files. What the rule reports is the portability cost, not a broken build, and `warn` would need a correctness argument
that a bundler-specific build does not satisfy. `info` means the rule never fails a project that did not opt in, and the
dev/prod cut stays `biome lint --error-on-warnings`, which promotes `warn` and leaves `info` alone. A project that wants
this rule to fail its own build raises the severity in its own `biome.json`.

## Parity row and its measurement

From `plan/parity-table.tsv`, columns `verdict` and `evidence`: `gap`, `none`. The row comes from comparing 1,231
ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule ids (evidence L3, L4),
with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and no assist action covers it", so the assist
actions were part of the comparison. `biome migrate eslint` lists the rule among the 834 it does not implement.

The implementation confirms it with one measurement, recorded in the pull request body: `biome lint --profile-rules` on
the positive fixture with only this plugin enabled reports no built-in Biome rule, so every diagnostic in the gate
output belongs to this rule.

## The three inline forms

The predicate is one constraint on the specifier node, `r"^\".*!.*\"$"`, so the three forms need no separate branches:
every one of them contains a `!` inside the quotes. The forms differ in what a human reads, not in what the rule tests.

| Form | Example | Reported |
| --- | --- | --- |
| Loader and resource | `require("style-loader!./styles.css")` | yes |
| Two chained loaders | `require("style-loader!css-loader!./deep.css")` | yes, one diagnostic |
| Loader with a query | `require("css-loader?modules!./theme.css")` | yes |
| Leading `!`, skips configured loaders | `await import("!raw-loader!./template.html")` | yes |
| Loader with no resource | `require("style-loader!")` | yes; webpack rejects the request, the string still carries the marker |
| `!` inside a string that is not a specifier | `const shout = "no! inline loader syntax here";` | no |
| Specifier without `!` | `import plain from "./plain.js";` | no |
| Scoped package, whose name cannot contain `!` | `import scoped from "@scope/pkg";` | no |

The sixth row is the pin for the whole rule: the constraint is applied to the specifier node of a module request, never
to arbitrary strings.

## Limits of the pattern dialect

- **The regex constraint is a full match over the node's own source text, quotes included.** `r"^\".*!.*\"$"` matches
  `"style-loader!./styles.css"`. A pattern that only tests the opening quote reports nothing.
- **Constraining the specifier node is the false-positive control.** The same predicate written as a `contains` over any
  string literal reported 51 diagnostics on the probe file and reported the pin line. The measured comparison is in
  `evidence/no-webpack-loader-syntax/probe.md`.
- **One import branch covers every import clause.** `import $imported from $spec` matches a default, a named, a
  namespace and an `import type` clause. `export type { ... } from` and `export * as ... from` are separate statement
  forms and carry a branch each.
- **The message cannot quote the request.** `register_diagnostic` takes a literal message, and a metavariable inside one
  prints verbatim. The message names the defect; the span names the statement.
- **The two call positions span the call, not the statement.** `within` does not rebind a span, so
  `require("style-loader!./styles.css")` and `await import("!raw-loader!./template.html")` are spanned from the call
  expression. The reported line is the statement's line in every single-line statement, which is what a consumer reads.

## Known bypasses

- Loaders declared in `webpack.config.js`, which is the form this rule recommends.
- Loader requests inside `require.resolve(...)` or inside a bundler-specific API that is not an import position.
- A specifier assembled at run time, `require(name + "!./x.css")` or ``require(`style-loader!${path}`)``: the argument
  is not one string literal.
- A template literal with no substitution, ``require(`style-loader!./x.css`)``: the node is a template, not a string
  literal.
- A different marker character used by another bundler's plugin request syntax.
- Loader strings kept as data, for example a list of loader names passed to a configuration builder.
- An autofix.

## Measured false positives

Eleven modern repositories pinned by tag plus two webpack-era applications, 833,317 lintable lines, and this
package's own `rules/` and `test/` once the fixtures exist, with the rule enabled alone. The full table, the pinned
commits, every hit classified and the threshold decision are in
`evidence/no-webpack-loader-syntax/fp-corpus.md`.

| Scope | Lines | Hits | Hits / 1k lines | Max in one file |
| --- | --- | --- | --- | --- |
| Thirteen repositories | 833,317 | 29 | 0.035 | 4 |
| This package (`rules/`, `test/`) | 1,111 | 7 | 6.301 | 5 |
| Total measured | 834,428 | 36 | 0.043 | 5 |

The eleven modern repositories report nothing: inline requests are a webpack-only convention. The 29 hits come from the
two applications that still use it, `Etheremon/cubego.io` (25, one stylesheet per component) and `quantopian/qgrid`
(4, in one file that imports four stylesheets), and every one is the defect the rule exists to report. The seven in this
package are lines of the fixtures that exist to produce them. There is no false positive anywhere in the measurement: no
ordinary string, no ordinary specifier, and no `webpack.config.js` loader string.

Two things come from the measurement rather than from reasoning:

- **The corpus found a coverage defect.** The first run reported 0 hits in `cubego.io`, which a code search said holds
  the syntax. It holds it with single quotes, `require('style-loader!./Battle.scss')`, and the constraint only matched
  the double-quoted form. The rule now carries two full-match constraints under one `or`, `r"^\".*!.*\"$"` and
  `r"^'.*!.*'$"`, and `test/fixtures/no-webpack-loader-syntax/quotes.js` pins it.
- **The per-file threshold trips on true positives.** `qgrid/js/src/qgrid.widget.js` holds four inline requests, and the
  declared budget excluded a rule with more than 3 hits in one file. All four are the defect. The maintainer kept the
  rule in v1.0.0 at `info` after the measurement; the tripped clause is recorded in the evidence file, and a future
  corpus that trips it on classified false positives is a separate decision.
