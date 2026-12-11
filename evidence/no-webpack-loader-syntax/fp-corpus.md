# False-positive budget: noWebpackLoaderSyntax

Biome 2.6.10 with `rules/no-webpack-loader-syntax.grit` enabled alone: a `biome.json` in a system temp directory
(`/tmp/b7cfg/biome.json`) with `"root": true`, the rule file by absolute path and `"linter": {"rules": {"preset": "none"}}`,
linted as

```sh
node node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b7cfg/biome.json .
```

from inside each repository. Hits are the diagnostics with `category == "plugin"`; `location.start.line` gives the line
and `location.path` the file. Line counts come from `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx`
files, skipping `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`. The config never lives
inside a corpus repository. Script: `/tmp/b7/corpus.py`, raw output `/tmp/b7/corpus.json`.

## Corpus

Eleven modern repositories pinned by tag, plus two webpack-era applications added for this rule. The eleven configure
their loaders in `webpack.config.js` and are expected to report nothing; the two applications carry inline requests in
source, which is where the true positives of this rule live. They were found by searching the request syntax, then
pinned by the commit that was cloned.

| Repository | Ref | Commit | Files | Lines | Hits | Hits / 1k | Max in one file | Unparsed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `unjs/ofetch` | `v1.5.1` | `d61b2fcf7` | 19 | 1,480 | 0 | 0.000 | 0 | 0 |
| `http-party/http-server` | `v14.1.1` | `af0ac3e4b` | 52 | 3,988 | 0 | 0.000 | 0 | 1 |
| `cure53/DOMPurify` | `3.5.1` | `64db58714` | 38 | 26,507 | 0 | 0.000 | 0 | 0 |
| `ladjs/supertest` | `v7.3.2` | `aff97e7c8` | 11 | 4,581 | 0 | 0.000 | 0 | 1 |
| `debug-js/debug` | `4.4.3` | `6b2c5fbdb` | 7 | 1,081 | 0 | 0.000 | 0 | 0 |
| `chalk/chalk` | `v5.6.2` | `51557784b` | 13 | 1,156 | 0 | 0.000 | 0 | 0 |
| `expressjs/express` | `4.21.2` | `1faf22893` | 152 | 23,626 | 0 | 0.000 | 0 | 3 |
| `nodeca/js-yaml` | `4.1.0` | `2cef47beb` | 154 | 8,502 | 0 | 0.000 | 0 | 32 |
| `eslint/eslint` | `v9.34.0` | `b8875f67a` | 1,488 | 551,594 | 0 | 0.000 | 0 | 37 |
| `prettier/prettier` | `3.6.2` | `7a8b05f41` | 5,083 | 141,162 | 0 | 0.000 | 0 | 1,510 |
| `axios/axios` | `v1.8.4` | `9f6f97bcf` | 165 | 17,770 | 0 | 0.000 | 0 | 1 |
| `Etheremon/cubego.io` | `HEAD` | `67f9e3ff7` | 184 | 49,763 | 25 | 0.502 | 1 | 5 |
| `quantopian/qgrid` | `HEAD` | `877b420d3` | 12 | 2,107 | 4 | 1.898 | 4 | 0 |
| **Corpus** | | | **7,378** | **833,317** | **29** | **0.035** | **4** | **1,590** |
| This package (`rules/`, `test/`) | working tree | `342ada418` | 35 | 1,111 | 7 | 6.301 | 5 | 0 |
| **Total measured** | | | **7,413** | **834,428** | **36** | **0.043** | **5** | **1,590** |

The 1,590 unparsed files are overwhelmingly `prettier`'s fixture corpus (1,510), which holds deliberately invalid
JavaScript; Biome reports them as `parse` diagnostics and they carry no hits.

## Every hit, classified

| # | Repository | `file:line` | Snippet | Classification | Why |
| --- | --- | --- | --- | --- | --- |
| 1 | cubego.io | `src/games/react_views/Battle/Battle.jsx:14` | `require('style-loader!./Battle.scss');` | true positive | the component imports its stylesheet through an inline `style-loader` request |
| 2 | cubego.io | `src/games/react_views/Layer2D/Layer2D.jsx:8` | `require('style-loader!./Layer2D.scss');` | true positive | same form |
| 3 | cubego.io | `src/games/react_views/Model3D/Model3D.jsx:9` | `require('style-loader!./Model3D.scss');` | true positive | same form |
| 4 | cubego.io | `src/views/components/Icon/Icon.jsx:3` | `require('style-loader!./Icon.scss');` | true positive | same form |
| 5 | cubego.io | `src/views/components/Image/Image.jsx:3` | `require('style-loader!./Image.scss');` | true positive | same form |
| 6 | cubego.io | `src/views/components/Loading/Loading.jsx:7` | `require('style-loader!./Loading.scss');` | true positive | same form |
| 7 | cubego.io | `src/views/components/bars/Footer/Footer.jsx:9` | `require('style-loader!./Footer.scss');` | true positive | same form |
| 8 | cubego.io | `src/views/components/bars/HeaderBar/HeaderBar.jsx:9` | `require('style-loader!./HeaderBar.scss');` | true positive | same form |
| 9 | cubego.io | `src/views/components/bars/Navbar/Navbar.jsx:19` | `require('style-loader!./Navbar.scss');` | true positive | same form |
| 10 | cubego.io | `src/views/containers/App/App.jsx:13` | `require('style-loader!./App.scss');` | true positive | same form |
| 11 | cubego.io | `src/views/containers/BattlePage/BattlePage.jsx:16` | `require('style-loader!./BattlePage.scss');` | true positive | same form |
| 12 | cubego.io | `src/views/containers/EmptyView/EmptyView.jsx:6` | `require('style-loader!./EmptyView.scss');` | true positive | same form |
| 13 | cubego.io | `src/views/containers/ModelEditor/ColorTool/ColorTool.jsx:9` | `require('style-loader!./ColorTool.scss');` | true positive | same form |
| 14 | cubego.io | `src/views/containers/ModelEditor/ModelEditor.jsx:40` | `require('style-loader!./ModelEditor.scss');` | true positive | same form |
| 15 | cubego.io | `src/views/containers/ModelEditor/ToggleTool/ToggleTool.jsx:3` | `require('style-loader!./ToggleTool.scss');` | true positive | same form |
| 16 | cubego.io | `src/views/widgets/Button/Button.jsx:5` | `require('style-loader!./Button.scss');` | true positive | same form |
| 17 | cubego.io | `src/views/widgets/Container/Container.jsx:5` | `require('style-loader!./Container.scss');` | true positive | same form |
| 18 | cubego.io | `src/views/widgets/Dropdown/Dropdown.jsx:6` | `require('style-loader!./Dropdown.scss');` | true positive | same form |
| 19 | cubego.io | `src/views/widgets/FileInput/FileInput.jsx:4` | `require('style-loader!./FileInput.scss');` | true positive | same form |
| 20 | cubego.io | `src/views/widgets/PageWrapper/PageWrapper.jsx:5` | `require('style-loader!./PageWrapper.scss');` | true positive | same form |
| 21 | cubego.io | `src/views/widgets/PickerBar/PickerBar.jsx:6` | `require('style-loader!./PickerBar.scss');` | true positive | same form |
| 22 | cubego.io | `src/views/widgets/Popup/Popup.jsx:6` | `require('style-loader!./Popup.scss');` | true positive | same form |
| 23 | cubego.io | `src/views/widgets/SVGManager/SVGManager.jsx:5` | `require('style-loader!./SVGManager.scss');` | true positive | same form |
| 24 | cubego.io | `src/views/widgets/SpriteSheet/SpriteSheet.jsx:5` | `require('style-loader!./SpriteSheet.scss');` | true positive | same form |
| 25 | cubego.io | `src/views/widgets/Text/Text.jsx:3` | `require('style-loader!./Text.scss');` | true positive | same form |
| 26 | qgrid | `js/src/qgrid.widget.js:26` | `require('style-loader!slickgrid-qgrid/slick.grid.css');` | true positive | an inline loader in front of a package stylesheet |
| 27 | qgrid | `js/src/qgrid.widget.js:27` | `require('style-loader!slickgrid-qgrid/slick-default-theme.css');` | true positive | same form |
| 28 | qgrid | `js/src/qgrid.widget.js:28` | `require('style-loader!jquery-ui-dist/jquery-ui.min.css');` | true positive | same form |
| 29 | qgrid | `js/src/qgrid.widget.js:29` | `require('style-loader!./qgrid.css');` | true positive | relative resource, same form |
| 30 | biome-quality | `test/fixtures/no-webpack-loader-syntax/positive.js:1` | `require("style-loader!./styles.css");` | true positive | the fixture that exists to report |
| 31 | biome-quality | `test/fixtures/no-webpack-loader-syntax/positive.js:2` | `import handler from "babel-loader!./handler.js";` | true positive | same |
| 32 | biome-quality | `test/fixtures/no-webpack-loader-syntax/positive.js:3` | `await import("!raw-loader!./template.html");` | true positive | same |
| 33 | biome-quality | `test/fixtures/no-webpack-loader-syntax/positive.js:4` | `require("css-loader?modules!./theme.css");` | true positive | same |
| 34 | biome-quality | `test/fixtures/no-webpack-loader-syntax/positive.js:5` | `export { config } from "json-loader!./config.json";` | true positive | same |
| 35 | biome-quality | `test/fixtures/no-webpack-loader-syntax/quotes.js:1` | `require('style-loader!./styles.css');` | true positive | the single-quote regression fixture |
| 36 | biome-quality | `test/fixtures/no-webpack-loader-syntax/quotes.js:2` | `import other from 'babel-loader!./handler.js';` | true positive | same |

Zero false positives: no ordinary string, no configured-loader file, no `webpack.config.js` string, no ordinary
specifier reported anywhere in 834,428 lines. The eleven modern repositories report nothing at all, which is the same
result the parity measurement predicts: inline requests are a webpack-only convention, and modern libraries stopped
using them.

## What the corpus changed

The first measurement, with the constraint matching double quotes only, reported 0 hits in cubego.io while a code
search said the repository contains the syntax. That was a coverage defect, not a corpus artifact: cubego.io writes
`require('style-loader!./Battle.scss')` with single quotes. A four-line probe measured the difference (shipped
constraint 1 diagnostic, an `or` of `r"^\".*!.*\"$"` and `r"^'.*!.*'$"` 4), the rule carries both constraints now, and
`test/fixtures/no-webpack-loader-syntax/quotes.js` pins it.

## Threshold decision

Declared before the measurement: more than 3 hits in one file, or more than 5 hits per 1,000 lines across the corpus,
excludes the rule from v1.0.0 with the measurement attached to the issue.

| Threshold | Value | Verdict |
| --- | --- | --- |
| Hits per 1,000 lines, corpus | 0.035 | under 5 |
| Hits per 1,000 lines, whole measurement | 0.043 | under 5 |
| Hits in one file | 4 (`qgrid/js/src/qgrid.widget.js`) | over 3 |
| False positives anywhere | 0 | none |

The global threshold passes with two orders of magnitude of margin. The per-file threshold trips: the single file
imports four stylesheets, four distinct inline requests, and every one of them is the defect the rule exists to report.

The per-file clause was written as a proxy for over-reporting, and it fires here on a file that is correct evidence of
the opposite. The decision on record, taken by the maintainer after the measurement: keep the rule in v1.0.0, keep
`info` as its severity, and record the tripped per-file threshold in this file instead of treating a true-positive
concentration as a false-positive signal. A future corpus that trips it on classified false positives is a different
decision and this note is not authority for it.
