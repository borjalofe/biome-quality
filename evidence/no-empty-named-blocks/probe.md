# Probe: what the dialect accepts for an empty named block

Biome 2.6.10, GritQL plugin rules. Every probe ran in its own directory (`/tmp/b8/v/<variant>`, driven by
`/tmp/b8/run.py`) with a `biome.json` of `"root": true`, `"plugins": ["./probe.grit"]` and
`"linter": {"rules": {"preset": "none"}}`, invoked as
`node node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=<variant>/biome.json sample.js sample.ts`.
The bin is a shell wrapper, so it runs under `node`.

Question: which shape reports an empty `{}` named block in `import {} from`, `import type {} from`,
`import defaultOnly, {} from`, `export {} from` and `export type {} from`, underlines the block, and stays silent on
`export {};` plus every ordinary statement?

Samples. `sample.js` (9 lines): the three positive fixture lines, then `export {};`, `import { alpha } from`,
`import defaultExport from`, `import * as namespace from` and `export * from`; `sample.ts` (4 lines) holds
`import type {} from`, `import { Kind } from`, `export type {} from` and `export {} from`. Probes that needed a
single-line file used `oneline.js`: `import {} from "./only.js";` on one line.

## Q1. Does a metavariable bind the clause of a two-child import?

No. `import $clause from $spec` matches a one-child clause only.

| Variant | Shape | Diagnostics on `sample.js`/`sample.ts` |
| --- | --- | --- |
| Q1 | `import $clause from $spec` | 7: every import except `import defaultOnly, {} from` |
| W1 | `import $default, {} from $spec` | 0 |
| W2 | `import defaultOnly, {} from $spec` (literal identifier) | 1: the `defaultOnly` line |
| W3 | `import $_a, {} from $spec` (anonymous metavariable) | 0 |
| C1 | `import $_, {} from $spec` | 0 |
| D2 | `` `import ..., {} from $spec` `` (variadic `...`) | 0 |
| C3 | `import $default, $block from $spec` with `$block <: r"^\{\}$"` | 0 |

A literal identifier in the default position matches and a metavariable does not, so the failure is a dialect limit and
not a shape mistake: the clause with two children binds nothing, whatever the metavariable is called and whatever the
spacing.

## Q2. Is the empty block reachable through `contains`?

Yes, and it is the precise span.

| Variant | Shape | Result |
| --- | --- | --- |
| B3 | `import $clause from $spec` + `$clause <: contains `{}` as $block`, span `$block` | 3: `import {}` (col 8-10), `import type {}` (col 13-15), `export {} from` in `.ts` (col 8-10) |
| Y1 | statement metavariable + `contains` | includes `import defaultOnly, {}` with the block underlined at col 21-23 |

`contains` matches the node, not the text: `import { } from "./spaced.js"` reports the braces as a three-column span,
so a space between the braces does not escape the rule.

## Q3. Is the bare statement metavariable safe?

Not on its own, and the danger is measurable.

| Variant | Shape | Result |
| --- | --- | --- |
| B2 | statement metavariable + anchor regexes `[\s\S]` | 8, including `1:1 -> 9:33`: the program node, reported next to the correct lines |
| B1 | the same plus `contains` | 4, exactly the empty-block imports |
| Z4 | anchor regex + `contains`, fallback branch with statement span | 6: the four imports with the block underlined, two export statements with the statement underlined |

Two guards remove the program match, and the shipped rule carries both: the anchor regex uses `[^\n]` instead of
`[\s\S]`, and the branch requires a descendant empty block. Measured again on `oneline.js`, where the program text and
the statement text are identical: 1 diagnostic, the block, no program span.

## Q4. Do the export forms bind anything?

No. `export $named from $spec` and `export type $named from $spec` report 0; the literal `export {} from $spec` and
`export type {} from $spec` report the statement, so the export forms underline the statement. `export { $names } from
$spec` with an empty list reports a zero-width span at column 9, which is worse than the statement.

`export {};` reports nothing under every shape tried, which is the declared narrowing.

## Q5. Which diagnostics in the probe output are not this rule?

Two, and both are Biome's own TypeScript-only warnings on a `.js` file: `'import type' are a TypeScript only feature`
(`edge.js` 5:8-5:30) and `'export type' declarations are a TypeScript only feature` (`edge.js` 7:8-7:31). They appear
only when the probe file is `.js`, which is why `positive.ts` carries the type-only form.

## Q6. What does the shipped rule report?

`rules/no-empty-named-blocks.grit` over `edge.js` (nine lines: the five reported forms plus `{ }` spacing, `export
type {}` and `import { /* none */ }`):

- `import {}`, `import defaultOnly, {}`, `import { }`, `import type { }`: the braces, two or three columns wide.
- `export {} from`, `export { } from`: the statement.
- `import { /* none */ }`: nothing, because the node that survives the comment is not an empty block.
- Silent: `export {};`, `import "./x.js";`, `import * as ns from`, `export * from`, `import { alpha } from`,
  `const empty = {};`, `export default {};`.
