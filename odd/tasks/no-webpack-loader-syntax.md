# noWebpackLoaderSyntax — session trace

Issue [borjalofe/biome-quality#7](https://github.com/borjalofe/biome-quality/issues/7) is the specification and wins on
disagreement. Branch `issue/7-no-webpack-loader-syntax`, base `e29ccba` (merge of PR #43).

## Specs

S1. Scope, verbatim: "Detects a string literal module specifier that contains `!` in one of four positions: a static
`import` statement, an `export ... from` statement, a dynamic `import(...)` call, and a bare `require(...)` call. The
`!` covers the three inline forms: `loader!resource`, `loader?query!resource` and the leading `!resource` that skips
configured loaders. One diagnostic per specifier, span on its statement, message quoting the request."
Target languages: "JavaScript and TypeScript, including JSX files."

S2. Severity, verbatim: "Severity `info`. Inline loader syntax is deliberate in webpack-only codebases, so the rule
reports the portability cost without failing a build that did not opt in; `warn` would need a correctness argument that
a bundler-specific build does not satisfy. Source parity: `import-x/no-webpack-loader-syntax`."

S3. Positive fixture `test/fixtures/no-webpack-loader-syntax/positive.js`, verbatim:

```js
1  const style = require("style-loader!./styles.css");
2  import handler from "babel-loader!./handler.js";
3  const template = await import("!raw-loader!./template.html");
4  const themed = require("css-loader?modules!./theme.css");
5  export { config } from "json-loader!./config.json";
```

S4. Negative fixture `test/fixtures/no-webpack-loader-syntax/negative.js`, verbatim:

```js
1  import plain from "./plain.js";
2  import scoped from "@scope/pkg";
3  const shout = "no! inline loader syntax here";
4  const compare = require("./compare.js");
5  import named from "named-package";
```

S5. Cases table, verbatim:

| Fixture line | Expected diagnostic | Why |
| --- | --- | --- |
| `positive.js:1` | 1 diagnostic, line 1 | `require` with a `loader!resource` request |
| `positive.js:2` | 1 diagnostic, line 2 | static `import` with the same request form; the mechanism is identical |
| `positive.js:3` | 1 diagnostic, line 3 | dynamic `import()` with a leading `!`, the form that skips configured loaders |
| `positive.js:4` | 1 diagnostic, line 4 | `loader?query!resource`; the query does not change the verdict |
| `positive.js:5` | 1 diagnostic, line 5 | re-export through a loader, which loads the module the same way |
| `negative.js:1`, `:2` | no diagnostic | ordinary relative and scoped specifiers |
| `negative.js:3` | no diagnostic | a string literal containing `!` outside a module-specifier position; this row is the false-positive pin: the rule matches specifier arguments only, never arbitrary strings |
| `negative.js:4` | no diagnostic | plain `require` without `!` |
| `negative.js:5` | no diagnostic | bare specifier; npm package names cannot contain `!` |

S6. Totals the suite asserts, verbatim: "`positive.js` 5 diagnostics at lines 1, 2, 3, 4, 5; `negative.js` 0."

S7. Acceptance, verbatim:

- "`node --test test/rules/no-webpack-loader-syntax.test.js`: exit 0, prints `# pass 4` and `# fail 0`. The four
  subtests are: `positive.js` reports exactly 5 diagnostics; those 5 land on lines 1, 2, 3, 4 and 5; `negative.js`
  reports 0; every reported diagnostic carries `severity` `info`."
- "`npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent
  commit plus 4, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the
  RED run."
- "`npx biome lint --reporter=json test/fixtures/no-webpack-loader-syntax/positive.js`: exit 0, exactly 5 diagnostics,
  `location.span` lines 1, 2, 3, 4 and 5, and every `severity` field `info`."
- "`npx biome lint --reporter=json test/fixtures/no-webpack-loader-syntax/negative.js`: exit 0, exactly 0 diagnostics,
  in particular none on line 3."
- "`npx biome lint --error-on-warnings test/fixtures/no-webpack-loader-syntax/negative.js`: exit 0."
- "Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`."
- "`node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noWebpackLoaderSyntax": "./rules/no-webpack-loader-syntax.grit"}` is present."
- "`npx biome inspect plugins`: the output lists `noWebpackLoaderSyntax` as "listed directly"."

S8. False-positive budget, verbatim: "Corpus: five small OSS repositories cloned at a pinned commit (one TypeScript
ESM library, one Node CLI, one browser utility, one test-heavy project, one CommonJS-era project) plus this package's
own `rules/` and `test/` once they exist." Method: "for each corpus repository, `npx biome lint --config-path
<scratch>/biome.json --reporter=json <repo path>`, where the config enables only this plugin key and lives in a system
temp directory, never inside the corpus repository. Hits are counted per file and per 1,000 lines from the JSON reporter
output against the corpus line count. No number is quoted here before it is measured". Thresholds: "more than 3 hits
in one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from v1.0.0 with the measurement
attached to the issue." Ten hand-classified hits, minimum, table with repository, `file:line`, snippet,
classification, reason.

S9. README row, verbatim:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noWebpackLoaderSyntax` | `import-x/no-webpack-loader-syntax` | `info` | A module specifier that carries webpack inline loader syntax, in `import`, `export ... from`, `import()` or `require()`. |

S10. Docs outline, verbatim: "what it reports; one before/after pair (`require("style-loader!./styles.css")` becomes a
configured loader rule plus `require("./styles.css")`); why the severity is `info`; the parity row (`gap`, `none`) and
the measurement behind it; the three inline forms with an example of each; the bypass list from Out of scope; the
measured false-positive table."

S11. Out of scope, verbatim: "Loaders declared in `webpack.config.js`, which is the form this rule recommends. Loader
requests inside `require.resolve(...)` or inside a bundler-specific API that is not an import position. A specifier
assembled at run time (`require(name + "!./x.css")`). Non-webpack plugin request syntax that uses a different marker
character. An autofix."

S12. How to use, verbatim: `{"plugins": ["biome-quality/noWebpackLoaderSyntax"]}`, with "The key after the slash is the
manifest key, not the rule file name".

## Tasks

| ID | Spec | Route | Commit |
| --- | --- | --- | --- |
| T1 | S3, S4, S5, S6, S7 | inline: fixtures, fixture-local `biome.json`, suite; RED first | `test(rules): pin noWebpackLoaderSyntax cases` |
| T2 | S1, S2, S7, S9, S12 | inline: rule, manifest entry, root `biome.json`, README row, docs page, probe evidence; GREEN | `feat(rules): noWebpackLoaderSyntax` |
| T3 | S8, S10 | inline: corpus measurement, classified hits, threshold decision | `docs(rules): record noWebpackLoaderSyntax false-positive budget` |

The issue's risk note keeps T2 alone in its own commit: a loose `!` test would also report `negative.js:3`.

## Log

L1. Request, verbatim: "#7 [UPDATE] Add noWebpackLoaderSyntax rule (parity: import-x/no-webpack-loader-syntax)". The
issue body is the specification; the human authorized it with "sigue con #7".

L2. Probe (`/tmp/b7/probe`, probes recorded in `evidence/no-webpack-loader-syntax/probe.md`):

- The #6 specifier constraint transfers verbatim: `$spec` binds the string literal node, the regex reads its source
  text with quotes and must match in full. `r"^\".*!.*\"$"` reported 8 of the 13 sample lines.
- The 8: the five fixture positives, plus `import type { Kind } from "kind-loader!./kind.js"` (the import branch covers
  the type clause), `require("style-loader!css-loader!./deep.css")` (a chain is one diagnostic) and
  `require("style-loader!")` (a trailing `!` with no resource still reports).
- Silent: `"./plain.js"`, `"@scope/pkg"`, `require("./compare.js")`, `"named-package"` and
  `const shout = "no! inline loader syntax here"`, which is the pin of S5.
- The loose shape is not usable: a `contains` over any string literal produced 51 diagnostics on the same file,
  several per statement, and it reports the pin line. Anchoring the constraint to the specifier node is what keeps the
  pin silent.
