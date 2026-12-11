# noAbsoluteImportPath

Parity: `import-x/no-absolute-path`. Severity: `info`. Manifest key: `noAbsoluteImportPath`.

## What it reports

A module specifier that is a filesystem path starting at the root, in one of four positions: a static `import`
statement, an `export ... from` statement, a dynamic `import(...)` call and a `require(...)` call. One diagnostic per
specifier.

Such a specifier names a file by its position on one machine: `"/usr/lib/helper.js"` resolves on the box that wrote it
and points at nothing inside a container, on a CI runner or in an installed package. The source still parses and lints
clean, because an absolute path is a legal string, so the failure appears only where the file is not there. The same
statement also writes a local directory layout into the repository, which is the part a reviewer can see.

Two prefixes are reported:

- A POSIX absolute path: `"/usr/lib/helper.js"`, `"/opt/pkg/index.js"`.
- A Windows drive-absolute path: `"C:/tools/helper.js"`, `"C:\\tools\\helper.js"`. Both separators count.

The specifier is compared as text. The rule never resolves it, so it cannot know whether a relative path leaves the
package or lands outside the repository.

## Before and after

```js
import h from "/usr/lib/helper.js";
```

becomes a path relative to the importing file, or a package name:

```js
import h from "./helper.js";
```

The same applies to a Windows drive prefix:

```js
import h from "C:/tools/helper.js";
```

The rule reports and never rewrites. Turning an absolute path into a relative one needs a target the rule cannot
know, and the correct target is a decision about project layout, so no fix is offered.

## Why the severity is info

The file is valid syntax and the project may still run on the machine where it was written, so this is a portability
defect rather than a broken build. `info` means the rule never fails a project that did not opt in, and the dev/prod
cut stays `biome lint --error-on-warnings`, which promotes `warn` and leaves `info` alone. A project that wants this
rule to fail its own build raises the severity in its own `biome.json`.

## Parity row and its measurement

From `plan/parity-table.tsv`, columns `verdict` and `evidence`: `gap`, `none`. The row comes from comparing 1,231
ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule ids (evidence L3, L4),
with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and no assist action covers it", so the assist
actions were part of the comparison. `biome migrate eslint` lists the rule among the 834 it does not implement.

Two things measured rather than assumed, both recorded in the pull request body:

- With the recommended preset plus this plugin enabled, `biome lint --reporter=json` on the positive fixture reports
  five `plugin` diagnostics on lines 1 to 5 and no built-in rule for any of those five specifiers. The
  `noUnusedImports` and `noUnusedVariables` diagnostics in that output are about the fixture's unused bindings, not
  about the paths.
- `style/noRestrictedImports` can ban one absolute specifier by name: configured with
  `{"paths": {"/usr/lib/helper.js": "absolute path"}}` it reports that one line. It cannot ban the class: a
  leading-slash glob, `{"paths": {"/**": "absolute path"}}`, reports nothing on the same fixture. A ban list is
  per-repository configuration a consumer writes and maintains against the paths it happens to know, which is why the
  parity row stays `gap` and this package ships the detection.

`biome explain style/noRestrictedImports` rejects the prefixed id; `biome explain noRestrictedImports` resolves it and
reports the category as `lint/style/noRestrictedImports`.

## The two prefixes

The prefixes are two constraints under one `or`, not one alternation: an alternation inside a single `r"..."` reports
line 0 in this dialect, so `r"^(\"/…|\"[A-Za-z]:…).*$"` is not usable. The measured shapes are in
`evidence/no-absolute-import-path/probe.md`.

| Form | Example | Reported |
| --- | --- | --- |
| POSIX absolute | `import h from "/usr/lib/helper.js";` | yes |
| Windows drive, forward slashes | `import h from "C:/tools/helper.js";` | yes |
| Windows drive, backslashes | `import h from "C:\\tools\\helper.js";` | yes |
| Relative | `import h from "./helper.js";` | no |
| Bare or scoped package | `import h from "@scope/pkg/sub.js";` | no |
| Builtin | `import h from "node:fs";` | no |
| URL | `import h from "file:///opt/cache.js";` | no |
| A slash inside a string that is not a specifier | `const route = "/api/users";` | no |

The last row is the pin for the whole rule: a string starting with a slash is only a module specifier when the
statement asks for one, which is why the rule patterns statement forms and call forms instead of matching strings.

## Limits of the pattern dialect

- **The regex constraint is a full match over the node's own source text, quotes included.** `r"^\"/"` matches
  nothing and `r"^\"/.*$"` matches `"/usr/lib/helper.js"`. A pattern that only checks the start of the specifier
  silently reports nothing.
- **One import branch covers every import clause.** `import $imported from $spec` matches a default, a named, a
  namespace and an `import type` clause, because the metavariable holds the whole clause. `export type { ... } from`
  and `export * as ... from` are separate statement forms and carry a branch each.
- **The message cannot quote the specifier.** `register_diagnostic` takes a literal message, and a metavariable inside
  one prints verbatim. The message names the defect; the span names the statement.
- **The two call positions span the call, not the statement.** `within` does not rebind a span, and the statement
  forms a call can sit in are unbounded, so `import("/var/data/module.js")` and `require("/srv/app/loader.js")` are
  spanned from the call expression. The reported line is the statement's line in every single-line statement, which is
  what a consumer reads.

## Known bypasses

- Paths assembled at run time, `require("/" + name)` or ``import(`/opt/${name}`)``: the argument is not one string
  literal.
- A template literal with no substitution, ``import(`/opt/x.js`)``: the node is a template, not a string literal.
- `file://` and other URL forms: a URL is not a filesystem path.
- Windows UNC paths, `"\\\\server\\share\\file.js"`: a share is not a drive letter.
- Bundler aliases that look absolute but are resolved by configuration, `"@/components/x"` or `"~/lib/x"`.
- Relative paths that climb out of the package root, `"../../../../etc/x"`: legal, portable and sometimes
  intentional.
- An autofix.

## Measured false positives

Filled by the false-positive budget commit: eleven pinned repositories plus this package's `rules/` and `test/`, hits
per file, hits per 1,000 lines, and the hand-classified hits. The full table is in
`evidence/no-absolute-import-path/fp-corpus.md`.

Thresholds declared before the measurement: more than 3 hits in one file, or more than 5 hits per 1,000 lines, excludes
the rule from v1.0.0 with the measurement attached to the issue. `info` is the lowest severity, so exclusion is the only
lever left.
