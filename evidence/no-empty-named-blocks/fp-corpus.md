# False-positive corpus: `noEmptyNamedBlocks`

Rule: `rules/no-empty-named-blocks.grit`. Config: a system temp directory (`/tmp/b8cfg/biome.json`) with `"root":
true`, `"plugins": ["<absolute path to the rule>"]` and `"linter": {"rules": {"preset": "none"}}`, never inside a
corpus repository. Invocation: `node node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=<config>
.` from each repository root, then hits counted per file and per 1,000 lines from the JSON reporter output. Biome
2.6.10. Driver: `/tmp/b8/corpus.py` and `/tmp/b8/corpus2.py`.

## Declared corpus: five pinned repositories

One per category the issue names.

| Repository | Tag | Commit | Files | Lines | Hits | Hits/1k | Max/file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| unjs/ofetch | v1.5.1 | `d61b2fcf` | 19 | 1,480 | 0 | 0 | 0 |
| http-party/http-server | v14.1.1 | `af0ac3e4` | 52 | 3,988 | 0 | 0 | 0 |
| cure53/DOMPurify | 3.5.1 | `64db5871` | 38 | 26,507 | 0 | 0 | 0 |
| ladjs/supertest | v7.3.2 | `aff97e7c` | 11 | 4,581 | 0 | 0 | 0 |
| expressjs/express | 4.21.2 | `1faf2289` | 152 | 23,626 | 0 | 0 | 0 |
| **Total** | | | **272** | **50,182** | **0** | **0** | **0** |

Zero hits, zero false positives, and both thresholds satisfied with room: the busiest file reports nothing and the
density is zero against a limit of five per 1,000 lines.

## Supplementary tier: repositories that carry the form

The declared corpus holds no empty named block at all, and the budget asks for ten classified hits. Six repositories
were selected with `gh search code` for a literal `import {} from`, `import type {} from` or `export {} from`, cloned at
their default branch, and measured with the same config.

| Repository | Commit | Files | Lines | Hits | Hits/1k | Max/file |
| --- | --- | --- | --- | --- | --- | --- |
| unplugin/unplugin-auto-import | `853fcf7a` | 103 | 2,780 | 1 | 0.36 | 1 |
| visgl/react-google-maps | `71a5e4bc` | 310 | 24,675 | 2 | 0.08 | 1 |
| denoland/docs | `3ded386c` | 406 | 30,560 | 1 | 0.03 | 1 |
| remarkjs/remark-gfm | `109972e8` | 4 | 151 | 0 | 0 | 0 |
| Leaflet/Leaflet.VectorGrid | `2ac9a8b7` | 15 | 1,273 | 13 | 10.21 | **7** |
| iddan/react-spreadsheet | `bb80b60b` | 73 | 8,904 | 1 | 0.11 | 1 |
| **Total** | | **911** | **68,343** | **18** | **0.26** | **7** |

Line counts use the same definition as the declared tier: every `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and
`.tsx` file outside `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`.

## This package's own `rules/` and `test/`

| Path | Commit | Files | Lines | Hits | Hits/1k | Max/file |
| --- | --- | --- | --- | --- | --- | --- |
| `rules/`, `test/` | `8ea8aa4f` | 39 | 1,191 | 4 | 3.36 | 3 |

All four are the positive fixtures, which is a true positive by construction.

## Every hit, classified

| Repository | `file:line` | Snippet | Classification | Reason |
| --- | --- | --- | --- | --- |
| Leaflet.VectorGrid | `src/bundle.js:4` | `import {} from './Leaflet.VectorGrid.js';` | true positive | A bundling file whose whole job is to load five modules for their side effects; the side-effect form says that in one token less. |
| Leaflet.VectorGrid | `src/bundle.js:5` | `import {} from './Leaflet.VectorGrid.Protobuf.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle.js:6` | `import {} from './Leaflet.VectorGrid.Slicer.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle.js:7` | `import {} from './Leaflet.Renderer.Canvas.Tile.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle.js:8` | `import {} from './Leaflet.Renderer.SVG.Tile.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle-extra.js:5` | `import {} from 'whatwg-fetch'` | true positive | The polyfill is loaded for its effect on the global scope and the statement claims otherwise. |
| Leaflet.VectorGrid | `src/bundle-extra.js:7` | `import {} from 'pbf';` | true positive | Same bundling file, no binding intended. |
| Leaflet.VectorGrid | `src/bundle-extra.js:10` | `import {} from './Leaflet.VectorGrid.js';` | true positive | Same file, same intent as `bundle.js`. |
| Leaflet.VectorGrid | `src/bundle-extra.js:11` | `import {} from './Leaflet.VectorGrid.Protobuf.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle-extra.js:12` | `import {} from './Leaflet.VectorGrid.Slicer.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle-extra.js:13` | `import {} from './Leaflet.Renderer.Canvas.Tile.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/bundle-extra.js:14` | `import {} from './Leaflet.Renderer.SVG.Tile.js';` | true positive | Same file, same intent. |
| Leaflet.VectorGrid | `src/Leaflet.VectorGrid.js:1` | `import {} from './Leaflet.Renderer.SVG.Tile.js';` | true positive | A module loaded for the renderer it registers; the empty list names nothing. |
| react-spreadsheet | `src/areModelsEqual.ts:1` | `import {} from "jest";` | true positive | Pulls in the `jest` globals; the empty list adds nothing and the side-effect form states the intent. |
| unplugin-auto-import | `src/nuxt.ts:3` | `import type {} from '@nuxt/schema'` | debatable | A declared workaround for TS2742, with a comment above it. The rule reports the uninformative statement correctly, but the suggested replacement is a value import, which is not what the author asked for: the file needs the module's types and nothing else. A project wanting silence here disables the rule for the file or waits for `import type "./schema"`. |
| react-google-maps | `src/index.ts:2` | `import type {} from '../types/react-custom-element-bridge/index';` | debatable | Loads the module's global JSX declarations, right above `export type * from` the same module. The report is accurate, the fix is not obvious, and the statement is one `export type *` line away from being unnecessary. |
| react-google-maps | `src/3d/index.ts:2` | `import type {} from '../../types/react-custom-element-bridge/index';` | debatable | The same idiom in the 3D entry point. |
| denoland/docs | `types.ts:5` | `import type {} from "lume/jsx-runtime";` | debatable | Documented in place: the import declares the global `JSX` namespace and must stay type-only, because a value import fails to resolve in the build that has no root import map. The rule cannot see that comment. |
| biome-quality | `test/fixtures/no-empty-named-blocks/positive.js:1` | `import {} from "./side-effects.js";` | true positive | Fixture pinning the primary form. |
| biome-quality | `test/fixtures/no-empty-named-blocks/positive.js:2` | `export {} from "./re-export.js";` | true positive | Fixture pinning the re-export form. |
| biome-quality | `test/fixtures/no-empty-named-blocks/positive.js:3` | `import defaultOnly, {} from "./mixed.js";` | true positive | Fixture pinning the default-plus-empty form, the one the dialect cannot reach structurally. |
| biome-quality | `test/fixtures/no-empty-named-blocks/positive.ts:1` | `import type {} from "./types.js";` | true positive | Fixture pinning the type-only form. |

Fourteen true positives, four debatable, zero false positives. 22 classified hits against a minimum of ten.

## False negatives

None in these corpora. A text scan for the reported shapes across all eleven repositories found 19 lines: the 18 hits
above plus `unplugin-auto-import/test/tmp/dts.increase.d.ts:8`, a bare `export {}`. That is the statement the narrowing
excludes on purpose, and the rule stayed silent on it, so the in-vivo scan and the rule agree on every line.

## Thresholds and the decision they produced

The declared corpus passes both thresholds with zero hits. The supplementary tier passes the density threshold as a
whole (0.26 hits per 1,000 lines against a limit of five) and trips the per-file one: `leaflet-vectorgrid/src/bundle-extra.js`
carries 7 hits against a limit of 3.

The issue says a hit over the per-file limit means exclusion from v1.0.0. The cluster that trips it is a bundling file
whose 7 statements are exactly what the rule exists to report, so the maintainer was asked and chose to keep the rule in
v1.0.0 at `info` and record the cluster, as was done for `qgrid` and `noWebpackLoaderSyntax` in v1.0.0. Decision
recorded in the issue comment and in `docs/rules/no-empty-named-blocks.md`.
