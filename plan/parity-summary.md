# Parity table summary: 1,231 ESLint rules vs Biome 2.6.10

Source table: `parity-table.tsv` (one row per rule). Corpus: `eslint-plugin-*` and `@typescript-eslint` rules
installed from npm, measured against the Biome 2.6.10 rule inventory and its own `biome migrate eslint` mapping.

## Verdicts

| Verdict | Rules | Share |
| --- | --- | --- |
| `native` | 13 | 1.1% |
| `native-other-name` | 338 | 27.5% |
| `gap` | 289 | 23.5% |
| `not-expressible` | 2 | 0.2% |
| `out-of-reach` | 241 | 19.6% |
| `excluded` | 346 | 28.1% |
| **total** | **1231** | 100% |

Native coverage (a Biome lint rule covers the concept): **351 of 1,231 = 28.5%**.

## Verdict definitions

- `native`: Biome has the same rule under the same id.
- `native-other-name`: Biome has the concept under a different id; the evidence column names it.
- `gap`: no Biome lint rule and no assist action covers it, and a syntax-only GritQL pattern can express it.
- `not-expressible`: no Biome lint rule covers it and no GritQL pattern can express it either because deciding the concept needs two syntactic positions to hold the same text (ADR 0003) or because the pattern cannot name the position the concept applies to, such as a `case` label (ADR 0004).
- `out-of-reach`: needs types, module resolution, filesystem, file path, comments, ordering, regex AST or dataflow; a GritQL plugin does not receive it.
- `excluded`: out of scope by policy or by measurement (formatter owns it, upstream-deprecated, dead plugin family, layout rule).

## Gaps by family

| Family | Gaps |
| --- | --- |
| unicorn | 165 |
| sonarjs | 63 |
| n | 19 |
| import-x | 16 |
| promise | 15 |
| @typescript-eslint | 5 |
| regexp | 6 |
| **total** | **289** |

Full list: `gap-inventory.tsv`.

Counts are recomputed from `parity-table.tsv` on every change. Before the `not-expressible` verdict existed this
summary printed 293 `gap` rows while the table held 291, and the inventory carried two entries whose verdict had
already moved to `covered`; `plan/gap-inventory.tsv` now matches the table exactly (289 rows).
