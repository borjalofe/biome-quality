# Probe: what the dialect accepts for a `!` in a module specifier

Biome 2.6.10, GritQL plugin rules. Every probe ran in its own directory (`/tmp/b7/probe`) with a `biome.json` of
`"root": true`, `"plugins": ["./probe-<variant>.grit"]` and `"linter": {"rules": {"preset": "none"}}`, invoked as
`node node_modules/@biomejs/biome/bin/biome lint --reporter=json sample.ts`. The bin is a shell wrapper, so it runs
under `node`, not under a Python interpreter.

Question: can one constraint on the specifier node separate a webpack inline loader request from every other string,
with the six statement forms and two call forms already measured for `noAbsoluteImportPath`?

Sample (`sample.ts`, 13 lines): the five lines of the fixture, the five lines of the negative fixture, then
`import type { Kind } from "kind-loader!./kind.js";`, `require("style-loader!css-loader!./deep.css")` and
`require("style-loader!")`.

## Q1. Does `$spec` bind the literal, and does `r"^\".*!.*\"$"` match it?

Anchored probe:

```grit
or {
  or {
    `import $imported from $spec` as $statement,
    `import $spec` as $statement,
    `export { $name } from $spec` as $statement,
    `export type { $name } from $spec` as $statement,
    `export * from $spec` as $statement,
    `export * as $name from $spec` as $statement
  } where {
    $spec <: r"^\".*!.*\"$",
    register_diagnostic(span = $statement, message = "statement form", severity = "info")
  },
  or { `import($spec)` as $call, `require($spec)` as $call } where {
    $spec <: r"^\".*!.*\"$",
    register_diagnostic(span = $call, message = "call form", severity = "info")
  }
}
```

Observed: exit 0, **8 diagnostics**, message `statement form` on lines 2, 5, 11 and `call form` on lines 1, 3, 4, 12,
13. The constraint reads the node's own source text with the quotes included and matches it in full, which is the same
behaviour measured for `noAbsoluteImportPath`: a pattern anchored only at the opening quote would report nothing.

## Q2. Are the ordinary specifiers silent?

Observed: lines 6 to 10 (`"./plain.js"`, `"@scope/pkg"`, `const shout = "no! inline loader syntax here"`,
`require("./compare.js")`, `"named-package"`) produced no diagnostic. The pin holds: the `!` inside an ordinary string
literal is not a module request.

## Q3. Is the loose shape usable?

Loose probe, testing every string literal in the tree rather than the specifier of a module request:

```grit
`$anything` as $statement where {
  $anything <: contains r"\"[^\"]*![^\"]*\"",
  register_diagnostic(span = $statement, message = "loose any string", severity = "info")
}
```

Observed: exit 0, **51 diagnostics** on the same 13 lines, several per statement, including
`const shout = "no! inline loader syntax here";`. The loose shape is what the fixture's line 3 exists to reject, so the
shipped rule keeps the constraint on the specifier node.

## Q4. Does the import branch cover `import type`?

Observed: line 11, `import type { Kind } from "kind-loader!./kind.js";`, reported once by the `statement form` branch.
The metavariable holds the whole clause, so a default, named, namespace or `import type` clause needs no separate
branch, exactly as measured for `noAbsoluteImportPath`.

## Q5. Do chained loaders report once?

Observed: line 12, `require("style-loader!css-loader!./deep.css")`, one diagnostic. The constraint tests the whole
specifier text, not each segment, so `a!b!c` is one request and one report.

## Q6. What about a trailing `!` with no resource?

Observed: line 13, `require("style-loader!")`, one diagnostic. Webpack rejects a request with no resource, but the
string still carries the marker, and a rule that special-cased it would need to parse webpack's request grammar. It is
reported and documented as a known row of the form table.

## Q7. Which node is spanned?

| Position | Span observed | Text |
| --- | --- | --- |
| statement form | lines 2, 5, 11: column 1 to the end of the statement | whole statement, terminator included |
| call form | line 1: columns 15 to 51; line 3: columns 24 to 61 | the call expression |

Consistent with `noAbsoluteImportPath`: `within` does not rebind a span, so the call position spans the call, and the
reported line equals the statement's line in every single-line statement.
