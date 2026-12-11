# noEmptyNamedBlocks

Parity: `import-x/no-empty-named-blocks`. Severity: `info`. Manifest key: `noEmptyNamedBlocks`.

## What it reports

An empty named binding list `{}` in one of three statement forms: a static `import` with a module specifier, an
`import type ... from` statement, and an `export ... from` statement with a specifier. One diagnostic per statement.

An empty list states a binding that is not there. Either the author meant to load the module for its side effects and
wrote the named form out of habit, or a refactor removed the last binding and left the braces behind. Both compile and
run, and both survive review because the empty list reads as intentional while a side-effect import reads as a
statement of intent. In TypeScript the type-only form is worse: `import type {} from "./types.js"` claims a type
dependency, so the module is loaded for a name that nobody uses.

| Form                                           | Reported                          |
| ---------------------------------------------- | --------------------------------- |
| `import {} from "./side-effects.js";`          | yes                               |
| `import defaultOnly, {} from "./mixed.js";`    | yes, the empty part is the defect |
| `import type {} from "./types.js";`            | yes                               |
| `export {} from "./re-export.js";`             | yes                               |
| `export type {} from "./re-export.js";`        | yes                               |
| `export {};`                                   | no, see below                     |
| `export { alpha } from "./alpha.js";`          | no                                |
| `export * from "./star.js";`                   | no, there is no named block       |
| `import * as namespace from "./namespace.js";` | no                                |

The rule reads the statement, never the module graph. It cannot know which binding was meant, or whether the module is
worth loading at all.

## Before and after

Both directions have a direct replacement, and neither needs a new import:

```js
import {} from "./side-effects.js";
```

becomes the side-effect form, which says what it does:

```js
import "./side-effects.js";
```

```js
import x, {} from "./m.js";
```

becomes a plain default import, which is what the statement effectively was:

```js
import x from "./m.js";
```

The same holds for `import type {} from "./types.js"`, which becomes `import "./types.js";` when the dependency is
real, and disappears when it is not. The rule reports and never rewrites: deleting or keeping a specifier changes which
modules load, and that is a project decision. There is no autofix for that reason.

## Why `export {};` is exempt

`export {};` with no specifier makes a file a module in the eyes of the parser without exporting or requesting
anything. It is the documented way to mark a script file as ESM, and it loads no module, so there is nothing
uninformative to report. Every branch of the rule requires `from`, which is what keeps that form out. The fixture
`test/fixtures/no-empty-named-blocks/negative.js` pins line 4 for exactly this reason.

## Why the severity is info

Nothing breaks at build time or at run time: the module loads, the empty binding is legal, and a bundler drops it. What
the rule reports is a statement that says less than it appears to say. `info` means it never fails a project that did
not opt in, and the dev/prod cut stays `biome lint --error-on-warnings`, which promotes `warn` and leaves `info` alone.
A project that wants this rule to fail its own build raises the severity in its own `biome.json`.

## Parity row and its measurement

From `plan/parity-table.tsv`, columns `verdict` and `evidence`: `gap`, `none`. The row comes from comparing 1,231
ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule ids (evidence L3, L4),
with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and no assist action covers it", so the 13 assist
`source` actions were part of the comparison. `biome migrate eslint` lists the rule among the 834 it does not
implement.

The implementation confirms it with two measurements, recorded in the pull request body:

- `biome lint --profile-rules` on the positive fixture with only this plugin enabled reports no built-in Biome rule, in
  particular no unused-import family rule.
- `biome check --write --linter-enabled=false` on a copy of the positive fixture in a system temp directory shows
  whether the import assist rewrites the empty block when it runs. This rule reports during plain `biome lint`, and the
  assist only acts on an explicit `--write`.

## Limits of the pattern dialect

- **The import clause holds one node.** `import $clause from $spec` binds a single child, so it covers `import {} from`,
  `import type {} from` and an ordinary default import, and never `import defaultOnly, {} from`: a clause with a default
  binding plus a named block binds no metavariable. No other spelling fixes that, measured with named, anonymous and
  variadic metavariables; only a statement-level anchor reaches the form. That is why the import branch is a bare
  statement metavariable with a text constraint, and the two export forms are literal patterns.
- **The text constraint must stay on one line.** A bare metavariable also matches the program node, and an anchor
  written with `[\s\S]` then reports the whole file next to the correct lines. `[^\n]` removes that match, and the
  descendant empty block required by `contains` removes it again.
- **The export clause binds no node.** `export $named from $spec` reports nothing while `export {} from $spec` reports
  the statement, so the export forms underline the statement. The import forms underline the empty block, two columns
  wide, including `{ }` written with a space, because `contains` matches the node rather than its text.
- **The message is literal.** `register_diagnostic` takes a literal message and prints a metavariable inside one
  verbatim, so the message names the two intended forms and the span carries the position.

## Measured hits

Over eleven repositories and 119,716 lines the rule produced 22 diagnostics, all hand-classified in
`evidence/no-empty-named-blocks/fp-corpus.md`: 14 true positives, 4 debatable and 0 false positives. The five pinned
repositories the issue declares report nothing at all, so the density budget is unused where it counts, and a text scan
found no missed line: the only unreported empty block in the corpora is a bare `export {}`, which is the declared
narrowing working.

The 4 debatable hits are the same idiom three times: `import type {} from` a module written to pull in its ambient
declarations, once with a comment that says so. The rule reports the statement accurately, but the replacement it
suggests is a value import, which is not what those files need.

One file trips the per-file budget: `Leaflet.VectorGrid/src/bundle-extra.js`, 7 hits against a limit of 3. It is a
bundling file whose seven statements are the defect the rule exists to report, so the maintainer kept the rule in
v1.0.0 at `info` and recorded the cluster instead of excluding it.

## Known bypasses

- `export {};` without a specifier, the module marker form.
- An empty block in a declaration file that exists only to satisfy a type check of an ambient module.
- Empty blocks produced by a code generator that runs after lint.
- A missing binding that was meant to be named: the rule reports the empty block, it cannot know the intended name.
- An empty block written across lines (`import {\n} from "./x.js";`) or carrying a comment (`import { /* none */ }`):
  the first is out of reach of a single-line text constraint, the second has no empty block node left to match.
- A specifier built at run time (`await import(name)`) or a template literal: neither is a static statement form.
- An autofix.
