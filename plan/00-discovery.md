# Phase 0: measured environment and Biome 2.6.10 surface

Every number here comes from a command run in this session against the real artifacts. Nothing is recalled.

## Toolchain

| Item | Measured |
| --- | --- |
| node | v22.23.2 |
| npm | 10.9.8 |
| Python | 3.14.4 |
| `gh` auth | `borjalofe`, scopes admin:public_key, gist, read:org, repo |
| `@biomejs/biome` latest on npm | 2.6.10 (matches the target version) |

## Biome rule inventory

| Measurement | Value |
| --- | --- |
| Rule ids in `configuration_schema.json` | 882 |
| JavaScript/TypeScript rule ids in the docs | 723 (all unique, zero missing from the schema, zero group mismatches) |
| Recommended rules (docs, JS only) | 228 |
| Non-JS-only schema ids (JSON, CSS, GraphQL, GritQL, HTML, assist) | 159 |
| Assist `source` actions | 13 |

Assist `source` actions in 2.6.10: `noDuplicateClasses`, `organizeImports`, `useGraphqlSortedArguments`,
`useGraphqlSortedDefinitions`, `useGraphqlSortedVariables`, `useSortedAttributes`, `useSortedEnumMembers`,
`useSortedInterfaceMembers`, `useSortedKeys`, `useSortedPackageJson`, `useSortedProperties`,
`useSortedSelectionSet`, `useSortedTypeFields`. For JavaScript and TypeScript only `organizeImports`, `useSortedKeys`,
`useSortedProperties`, `useSortedInterfaceMembers`, `useSortedEnumMembers`, `useSortedAttributes` and
`noDuplicateClasses` are relevant. `useSortedClasses` does not exist in this version.

JS rule ids by group: nursery 312, suspicious 116, style 104, correctness 77, complexity 55, a11y 37,
performance 15, security 7. Of the 228 recommended: suspicious 75, correctness 59, a11y 36, complexity 34,
style 13, performance 6, security 5.

## The rename trap is real

`biome explain noUselessElse` reports category `lint/style/noUselessElse`, safe fix, default severity `info`.
The ESLint rule is `no-else-return`. A name search misses it; a concept search finds it. The same holds for
`prefer-template` to `useTemplate`, `no-useless-concat` to `noUselessStringConcat`, `default-case` to
`useDefaultSwitchClause`, `no-extra-boolean-cast` to `noExtraBooleanCast`.

## Manifest form proven end to end

Scratch layout: package `biome-quality-probe` with `biome-manifest.json`
`{"version": 1, "plugins": {"rules": [{"noElseAfterReturn": "./rules/no-else-after-return.grit"}]}}` plus
`"exports": {"biome": "./biome-manifest.json"}` in `package.json`; consumer `biome.json` with
`{"plugins": ["biome-quality-probe/noElseAfterReturn"], "linter": {"rules": {"preset": "none"}}}`.

Result: `biome inspect plugins` reports "1 plugin rule ... noElseAfterReturn (listed directly)" and `biome lint`
reports the diagnostic. The key name after the slash is the manifest key, not the file name.

Schema shape of `manifest_schema.json` (2,057 bytes): `version` const 1 required; `plugins` with `rules` (array of
string or single-key map entries) and `presets`; `configs`; `additionalProperties: false`.

## GritQL shape proven

Working pattern (braced block plus statement semicolons):

```
language js;
`if ($cond) { $then } else { $else }` as $if where {
  $then <: contains `return $_;`,
  register_diagnostic(span = $if, message = "...", severity = "info")
}
```

Probe results: braced block with `return $_;` reports 1 hit; unbraced `if` reports 0; braced block with `return $x`
reports 1; a bare `return $x;` baseline reports 5. The unbraced variants silently match nothing, which is the failure
mode to guard against in every rule.

## Severity and exit codes

| Severity in `register_diagnostic` | `biome lint` | with `--error-on-warnings` |
| --- | --- | --- |
| `info` | 0 | 0 |
| `warn` | 0 | 1 |
| `error` | 1 | 1 |

`biome inspect config <key>` exists but rejects dotted lint rule paths and prints the source line instead of resolved
values; it is not a usable measurement tool. `biome lint --profile-rules` lists the rules actually executed.

## ESLint side

Families installed and dumped (rule counts): unicorn 399 (20 deprecated), sonarjs 296 (13), @typescript-eslint 137 (9),
@stylistic 96 (8), regexp 82, jsdoc 78, import-x 52 (1), n 46 (2), perfectionist 24, promise 17, unused-imports 2,
compat 1, redundant-undefined 1. Total 1,231.

Dead families, declared rather than silently dropped: `eslint-plugin-deprecation` (archived 2024-10-16 and it cannot
even load: "Class extends value undefined is not a constructor or null") and `eslint-plugin-redundant-undefined`
(one rule, last release 2023, 11 stars).

`biome migrate eslint` over the whole set reports 227 rules migrated, 29 incompatible with the formatter, 49 made
obsolete by it, 17 covered by formatter options, 834 not implemented, 69 from unknown sources, 1 not applicable and
5 deprecated upstream.
