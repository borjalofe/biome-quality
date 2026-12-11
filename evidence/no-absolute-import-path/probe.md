# noAbsoluteImportPath: what the dialect does with a specifier

Every claim in `rules/no-absolute-import-path.grit` and `docs/rules/no-absolute-import-path.md` that depends on how
Biome 2.6.10's GritQL dialect behaves was measured here first. The rule is one file, so the failures below are the
reason its shape is what it is.

## How a probe runs

A probe rule needs its own config, because the repository root config names the package keys and not the file:

```sh
mkdir -p /tmp/b6/probe && cd /tmp/b6/probe
cat > biome.json <<'JSON'
{
  "$schema": "<repo>/node_modules/@biomejs/biome/configuration_schema.json",
  "root": true,
  "plugins": ["/abs/path/to/rules/no-absolute-import-path.grit"],
  "linter": { "rules": { "preset": "none" } }
}
JSON
node <repo>/node_modules/@biomejs/biome/bin/biome lint --reporter=json sample.js
```

A relative plugin path has to resolve from the config's directory, and a bare package key (`biome-quality/...`) only
resolves next to the installed package. `node` runs the binary; a Python interpreter cannot execute it.

## Q1. What does `$spec` bind, and is the constraint a full match?

Sample: three imports, `"/usr/lib/helper.js"`, `"C:/tools/helper.js"` and `"./local.js"`, with one branch
`import $imported from $spec` and one constraint at a time.

| Constraint | Matches | Lines |
| --- | --- | --- |
| none | 3 | 1, 2, 3 |
| `r"^.*"` | 3 | 1, 2, 3 |
| `r"^/usr/lib/helper.js"` | 0 | — |
| `r"^\"/usr/lib/helper.js\""` | 1 | 1 |
| `r"helper"` | 0 | — |
| `r"^.*helper.*"` | 2 | 1, 2 |
| `r"^/"` | 0 | — |
| `r"^\"/"` | 0 | — |
| `r"^\"/.*$"` | 1 | 1 |

Two conclusions. `$spec` binds the string literal node and the constraint reads that node's **own source text, quotes
included**. And the constraint is a **full match**: `r"helper"` and `r"^\"/"` match nothing while `r"^.*helper.*"` and
`r"^\"/.*$"` do, so a pattern that only anchors the start reports zero diagnostics and looks like a broken plugin.

## Q2. Alternation inside one regex

`r"^(\"\/|\"[A-Za-z]:[\\/]).*$"` on a file whose line 1 is an absolute POSIX import reports one diagnostic **on line
0**, a location that does not exist. Two constraints under one `or` behave correctly:

```grit
$spec <: or { r"^\"/.*$", r"^\"[A-Za-z]:[\\/].*$" }
```

The shipped rule therefore has an `or` of constraints, not an alternation.

## Q3. One branch covers every import clause

With `import $imported from $spec` and the two constraints above, on a TypeScript sample:

| Line | Statement | Reported by that one branch |
| --- | --- | --- |
| 1 | `import type { Shape } from "/abs/types.js";` | yes |
| 2 | `import helper from "/abs/helper.js";` | yes |
| 3 | `import { value } from "/abs/named.js";` | yes |
| 4 | `import * as ns from "/abs/ns.js";` | yes |

The metavariable holds the whole clause, so a default, named, namespace and `import type` clause need no separate
branch. A bare side-effect import, `import "/abs/side.js";`, is a different statement form and carries its own.

## Q4. Export forms that are not the same form

| Line | Statement | Branch that matches |
| --- | --- | --- |
| 5 | `export type { Shape } from "/abs/types.js";` | `export type { $name } from $spec` |
| 6 | `export { value } from "/abs/named.js";` | `export { $name } from $spec` |
| 7 | `export * as all from "/abs/all.js";` | `export * as $name from $spec` |

`export { $name } from $spec` matches neither the `type` form nor the `* as` form, so each is a branch of its own. The
fixture only exercises the plain named form; the other two are covered here and by the branches, not by a test.

## Q5. Span on the statement, for a call

`within` with a metavariable does not rebind a span: with `import($spec)` bound as `$call` and
`$call <: within $statement`, the reported span still starts at the call, column 29 of
`const dynamicModule = await import("/var/data/module.js");`. Matching a statement that `contains` the call does not
compile:

```
× Error(s) during loading of plugins:
    Failed to compile the Grit plugin
```

So the two call positions span the call expression, and the two statement groups span the statement. In a
single-line statement both land on the statement's line, which is what the assertions read.

## Q6. The message

`register_diagnostic` takes a literal. A probe with `message = "absolute specifier: $spec"` reports the text
`absolute specifier: $spec` on every hit, metavariable and all, so the shipped message names the defect and the span
names the statement. Measured three times across #5 and #6; the deviation is recorded on issue #6.

## Q7. The fixtures, read back

The shipped rule, enabled alone, on the two fixtures from the issue:

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `positive.js` | 5 | 1, 2, 3, 4, 5 |
| `negative.js` | 0 | — |

The third case in the probe sample file, `import windowsBack from "C:\\tools\\helper.js";`, is reported too: the drive
branch accepts both separators. It is not in the fixture, which the issue fixes byte for byte.

## Q8. What Biome covers instead

- With the recommended preset plus this plugin, `biome lint --reporter=json test/fixtures/no-absolute-import-path/positive.js`
  reports five `plugin` diagnostics on lines 1 to 5. The other diagnostics in that output are
  `lint/correctness/noUnusedImports` and `lint/correctness/noUnusedVariables`, about the fixture's unused bindings.
- `style/noRestrictedImports` with `{"paths": {"/usr/lib/helper.js": "absolute path"}}` reports line 1 and nothing
  else: a ban list catches the exact specifier a consumer lists.
- The same rule with `{"paths": {"/**": "absolute path"}}` reports nothing on the same file, so the ban list cannot
  express "any absolute path" as a class.
- `biome explain style/noRestrictedImports` prints `Unrecognized option`; `biome explain noRestrictedImports`
  resolves and names the category `lint/style/noRestrictedImports`.
