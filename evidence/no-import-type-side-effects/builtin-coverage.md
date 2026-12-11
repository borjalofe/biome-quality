# noImportTypeSideEffects: built-in coverage measurement

Issue [#10](https://github.com/borjalofe/biome-quality/issues/10) planned a GritQL rule for
`@typescript-eslint/no-import-type-side-effects` and asked its first work unit to settle one question: does the built-in
`useImportType` already rewrite the three spans the issue specifies? The answer is yes, in the strongest form. The rule
does not ship and issue #10 closes as a measurement, which is the outcome the issue names itself: "If all three are
rewritten, the rule does not ship and this issue closes as a measurement."

This is the same criterion as [ADR 0002](../../docs/adr/0002-built-in-coverage-wins.md), applied to a built-in that is
an exact concept match rather than a generic neighbouring rule.

## Correction to the issue's premise

The issue's `## Why Biome 2.6.10 does not cover it` describes `useImportType` as an assist action, one of the 13 assist
`source` actions counted in `plan/00-discovery.md`. In 2.6.10 it is a lint rule. `configuration_schema.json` declares it
at `$defs/Style.useImportType`, in the linter rule set, with the description "Promotes the use of import type for types"
and the documentation link `https://biomejs.dev/linter/rules/use-import-type`. It is part of the recommended set, so it
is enabled by a configuration that selects no rules at all.

An assist-only run confirms it is not an assist in this version, and therefore that the rule file the issue planned
would not be duplicating an assist action:

```console
$ node node_modules/@biomejs/biome/bin/biome check --write \
    --linter-enabled=false --formatter-enabled=false after.ts
Checked 1 file in 4ms. No fixes applied.
$ diff orig.ts after.ts && echo ASSIST-NO-CHANGE
ASSIST-NO-CHANGE
```

## Method

The fixture is the one issue #10 specifies in its `## Cases` section, copied to a scratch directory with a
configuration that carries no rule selection:

```console
$ cat biome.json
{ "root": true }
```

The pinned binary is `@biomejs/biome` 2.6.10, run as `node node_modules/@biomejs/biome/bin/biome`.

## The positive fixture, as specified

```ts
1  // test/fixtures/no-import-type-side-effects/positive.ts
2  type Local = string;
3
4  import { type User } from "./types";
5  import {
6    type Account,
7    type Role,
8  } from "./types-account";
9
10 import { type Id, type Name } from "./types-id";
11
12 export function label(account: Account, role: Role, id: Id, name: Name): string {
13   const local: Local = `${id.value}${name.value}${role.value}${account.owner}`;
14   return local;
15 }
```

`biome lint --reporter=json positive.ts`, unfiltered diagnostics:

| Line | Span | Category | Severity |
| --- | --- | --- | --- |
| 4 | 4:8 to 4:36 | `lint/style/useImportType` | warning |
| 5 | 5:8 to 8:25 | `lint/style/useImportType` | warning |
| 10 | 10:8 to 10:48 | `lint/style/useImportType` | warning |
| 4 | 4:8 to 4:21 | `lint/correctness/noUnusedImports` | warning |

The three lines the issue asks a plugin to report are the three lines this rule already reports. The fourth diagnostic is
noise from the fixture itself: `User` is imported and never referenced, so `noUnusedImports` is right about it and the
issue's own fixture has that defect independently of this rule. Span width differs by one detail: the built-in
underlines the import clause, starting at column 8, where the issue asked for a span starting at the `import` keyword.

## The same file after `--write`

```console
$ node node_modules/@biomejs/biome/bin/biome check --write \
    --formatter-enabled=false fixme.ts
Checked 1 file in 5ms. Fixed 1 file.
Found 1 warning.
```

Resulting diff, reformatted to show the three changed statements:

```diff
-import { type User } from "./types";
-import {
-  type Account,
-  type Role,
-} from "./types-account";
+import type { User } from "./types";
+import type {
+  Account,
+  Role,
+} from "./types-account";

-import { type Id, type Name } from "./types-id";
+import type { Id, Name } from "./types-id";
```

All three spans are rewritten, the multi-line layout survives, and the rewrite is exactly the conversion the issue's
rule would flag. The built-in applies it; it does not merely suggest it.

The conversion the issue targets is produced by the tool on its own, so a plugin diagnostic could only duplicate it.

## The negative shapes

```ts
1  import type { User } from "./types";
2  import { type Account, loadAccount } from "./types-account";
3  import defaultExport, { type Id } from "./types-mixed";
4  import "./side-effects";
5
6  export function use(a: Account, b: Id, d: User) {
7    return [loadAccount(), defaultExport, a, b, d];
8  }
```

`useImportType` reports nothing here, and `check --write` leaves the file byte-identical. The four rows issue #10 lists
as "not reported" stay unreported: the top-level qualifier, the mixed value list, the default specifier with a value
use, and the bare side-effect import.

One shape behaves differently from the issue's specifier-list rule, in the built-in's favour. Take the default specifier
whose binding is only used in type positions:

```ts
import defaultExport, { type Id } from "./types-mixed";
export function use(b: Id) {
  return [null as unknown as typeof defaultExport, b];
}
```

`useImportType` reports it at the whole clause with "All these imports are only used as types", because it decides from
how the binding is used rather than from the specifier list. Issue #10's `## Out of scope` keeps that shape silent by
construction. The built-in is therefore broader on this row and never narrower, so no gap is left for a plugin: the
plugin would cover a subset of what the tool already covers.

## Verdict

`plan/parity-table.tsv` row `@typescript-eslint/no-import-type-side-effects` read verdict `gap` with evidence
`none (closest: useImportType)`. It now reads `covered`, naming `lint/style/useImportType`. The rule does not ship: no
rule file, no manifest entry, no `docs/rules/` page, no README row, and no fixtures or tests for a rule that will not
exist. This issue's own `## Cases`, `## Acceptance`, `## False-positive budget` and commit plan are void with it.
