# noDuplicateModuleImports: measurements

Everything here was run against Biome 2.6.10 with a scratch rule file and its own `biome.json` (`root: true`,
`plugins: ["./probe.grit"]`, `linter.rules.preset: "none"`) in a system temp directory, so no repository fixture was
touched while probing.

## 1. What the dialect can and cannot express

The rule needs three things at once: compare two specifiers as text, know which statement comes later, and span that
later statement.

| Shape | Result |
| --- | --- |
| `$later <: after (`$earlier` where { $earlier <: contains $spec })` | Works, but the duplicate must be **adjacent**: with `import a from "./m.js"; import b from "./other.js"; import c from "./m.js";` it reports nothing. |
| Nested `after (after (...))` | Reports exactly the statement two positions back, so distance is nesting depth, not a search. |
| `$later <: before (...)` | The same limitation, mirrored. |
| `$program <: contains `import $a from $spec` as $earlier until `import $b from $spec` as $later` | Ordering works, but the matched node is the program: **one diagnostic per file**, and `span=$later` on a node bound inside `contains` reports line 0. |
| Two `contains` predicates sharing `$spec` in one `where` | One diagnostic per file, so a file with four duplicate pairs reports one. |
| A two-statement snippet under `contains`, semicolon- or newline-separated | Zero matches: a statement sequence is not a matchable pattern. |
| A `$...rest` sequence metavariable, or an ellipsis form | Zero matches. |
| `$program <: contains $spec ...` with no identity guard | Flags every statement, including the ones that carry their own specifier. |
| The same with `not $earlier <: $later` | The identity guard does not remove the self-match: 9 of 9 statements reported. |
| `message = "duplicates $spec"` | Printed literally, specifier included as the text `$spec`. `register_diagnostic` takes a literal. |
| `precedes` / `follows` predicates | Not part of the dialect: the plugin fails to compile. |
| `$earlier <: contains $spec` (what ships) | Reports every later statement, for all five statement forms, and also reports a later statement whose previous statement merely mentions the same specifier in a string. |

Measured on the fixture content, the two shapes that run at all report:

- Adjacent only, precise earlier forms: 3 diagnostics at lines 2, 5 and 7.
- Every statement carrying a duplicated specifier: 9 of 9 statements, because nothing can tell a duplicate from the
  statement that owns the specifier.

The shipped rule takes the first shape with the loose earlier predicate, because a precise `or` list of earlier forms
stops matching as soon as a `require($spec)` branch joins it, and because the loose predicate covers all five later
forms. Its false-positive surface is measured in `docs/rules/no-duplicate-module-imports.md`.

## 2. No built-in Biome rule reports here

`biome lint --profile-rules` on the positive fixture, with a temp config that enables only this rule file and
`preset: "none"`:

```
Found 3 infos.
Rule execution time (does not include any preprocessing)
  total       avg         min         max         count rule
    11.324ms    11.324ms    11.324ms    11.324ms      1  plugin/no-duplicate-module-imports
     5.862µs   651.000ns   321.000ns     3.096µs      9  correctness/noTypeOnlyImportAttributes
```

The only reporting rule is the plugin's. `correctness/noTypeOnlyImportAttributes` ran and reported nothing on these
files.

## 3. What the import assist does with the duplicate

A copy of the positive fixture in a temp directory, `biome check --write` with `linter.enabled: false` and
`assist.actions.source.organizeImports: "on"`:

```
Checked 1 file in 40ms. Fixed 1 file.
```

After the write:

```js
import defaultA, { beta } from "./alpha.js";
import * as gamma from "./gamma.js";
import "./side-effect.js";
import "./side-effect.js";

const deltaOne = require("./delta.js");
const deltaTwo = require("./delta.js");

import first from "./first.js";
import third from "./gamma.js";
```

The assist merged one pair and left three: the repeated side-effect import, the repeated `require` call and the
`"./gamma.js"` namespace/default pair are untouched. It also reordered statements and inserted blank lines, which is
why the file after `--write` is not the file the rule reports on. The rule reports during plain `biome lint`; the
assist only acts on an explicit `--write`.
