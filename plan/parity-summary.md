# Parity table summary: 1,231 ESLint rules vs Biome 2.6.10

Source table: `parity-table.tsv` (one row per rule). Corpus: `eslint-plugin-*` and `@typescript-eslint` rules
installed from npm, measured against the Biome 2.6.10 rule inventory and its own `biome migrate eslint` mapping.

## Verdicts

| Verdict | Rules | Share |
| --- | --- | --- |
| `native` | 13 | 1.1% |
| `native-other-name` | 338 | 27.5% |
| `gap` | 293 | 23.8% |
| `out-of-reach` | 241 | 19.6% |
| `excluded` | 346 | 28.1% |
| **total** | **1231** | 100% |

Native coverage (a Biome lint rule covers the concept): **351 of 1,231 = 28.5%**.

## Verdict definitions

- `native`: Biome has the same rule under the same id.
- `native-other-name`: Biome has the concept under a different id; the evidence column names it.
- `gap`: no Biome lint rule and no assist action covers it, and a syntax-only GritQL pattern can express it.
- `out-of-reach`: needs types, module resolution, filesystem, file path, comments, ordering, regex AST or dataflow; a GritQL plugin does not receive it.
- `excluded`: out of scope by policy or by measurement (formatter owns it, upstream-deprecated, dead plugin family, layout rule).

## Gaps by family

| Family | Gaps |
| --- | --- |
| unicorn | 165 |
| sonarjs | 65 |
| n | 20 |
| import-x | 16 |
| promise | 15 |
| @typescript-eslint | 6 |
| regexp | 6 |
| **total** | **293** |

Full list: `gap-inventory.tsv`.
