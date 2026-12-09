---
key: no-webpack-loader-syntax
title: [UPDATE] Add noWebpackLoaderSyntax rule (parity: import-x/no-webpack-loader-syntax)
labels: rule, parity
milestone: v1.0.0
---

# noWebpackLoaderSyntax

## Context

An inline loader request such as `"style-loader!./styles.css"` puts the bundler into the module specifier, so the
source states a fact only webpack understands. Any other consumer of that file, a plain Node script, a test runner, a
different bundler, an ESM-aware tool, reports an unresolved module, and the loading chain lives outside
`webpack.config.js` where the rest of the build is described. Nothing fails at lint or type level, because the request
is a legal string, so the defect surfaces when a second tool touches the file.

## Scope

Detects a string literal module specifier that contains `!` in one of four positions: a static `import` statement, an
`export ... from` statement, a dynamic `import(...)` call, and a bare `require(...)` call. The `!` covers the three
inline forms: `loader!resource`, `loader?query!resource` and the leading `!resource` that skips configured loaders.
One diagnostic per specifier, span on its statement, message quoting the request.

Target languages: JavaScript and TypeScript, including JSX files.

Severity `info`. Inline loader syntax is deliberate in webpack-only codebases, so the rule reports the portability
cost without failing a build that did not opt in; `warn` would need a correctness argument that a bundler-specific
build does not satisfy. Source parity: `import-x/no-webpack-loader-syntax`.

## Cases

Positive fixture `test/fixtures/no-webpack-loader-syntax/positive.js`:

```js
1  const style = require("style-loader!./styles.css");
2  import handler from "babel-loader!./handler.js";
3  const template = await import("!raw-loader!./template.html");
4  const themed = require("css-loader?modules!./theme.css");
5  export { config } from "json-loader!./config.json";
```

Negative fixture `test/fixtures/no-webpack-loader-syntax/negative.js`:

```js
1  import plain from "./plain.js";
2  import scoped from "@scope/pkg";
3  const shout = "no! inline loader syntax here";
4  const compare = require("./compare.js");
5  import named from "named-package";
```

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

Totals the suite asserts: `positive.js` 5 diagnostics at lines 1, 2, 3, 4, 5; `negative.js` 0.

## Why Biome 2.6.10 does not cover it

Parity row from `plan/parity-table.tsv`, columns `verdict` and `evidence`, verbatim: `gap`, `none`. The measurement
behind that row: 1,231 ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule
ids (L3, L4 in `odd/tasks/biome-quality.md`), with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and
no assist action covers it". `biome migrate eslint` lists the rule among the 834 not implemented.

The implementation confirms it with one measurement, recorded in the PR body: `biome lint --profile-rules` on the
positive fixture with only this plugin enabled reports no built-in Biome rule, so every diagnostic in the gate output
belongs to this rule.

## Commit plan

1. `test(rules): pin noWebpackLoaderSyntax cases`. Fixtures above, the fixture-local `biome.json` enabling
   `biome-quality/noWebpackLoaderSyntax`, and `test/rules/no-webpack-loader-syntax.test.js` with 4 assertions. RED
   observed: the suite fails because the listed plugin rule does not exist yet, so the positive fixture yields 0
   diagnostics where 5 are expected. Risk: low.
2. `feat(rules): noWebpackLoaderSyntax`. `rules/no-webpack-loader-syntax.grit`, the manifest entry
   `{"noWebpackLoaderSyntax": "./rules/no-webpack-loader-syntax.grit"}`, the README row and
   `docs/rules/no-webpack-loader-syntax.md`. GREEN: the 4 assertions pass and `biome inspect plugins` lists the key as
   "listed directly". Risk: high, ships alone in its own commit: a `contains "!"` test on any string would also hit
   `negative.js:3`, so the pattern must be anchored to the specifier argument of the four statement forms; the step 1
   suite catches the loose version.
3. `docs(rules): record noWebpackLoaderSyntax false-positive budget`. Fills the corpus table in the rule doc.
   Risk: low.

## Acceptance

- `node --test test/rules/no-webpack-loader-syntax.test.js`: exit 0, prints `# pass 4` and `# fail 0`. The four
  subtests are: `positive.js` reports exactly 5 diagnostics; those 5 land on lines 1, 2, 3, 4 and 5; `negative.js`
  reports 0; every reported diagnostic carries `severity` `info`.
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 4, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.
- `npx biome lint --reporter=json test/fixtures/no-webpack-loader-syntax/positive.js`: exit 0, exactly 5 diagnostics,
  `location.span` lines 1, 2, 3, 4 and 5, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-webpack-loader-syntax/negative.js`: exit 0, exactly 0 diagnostics,
  in particular none on line 3.
- `npx biome lint --error-on-warnings test/fixtures/no-webpack-loader-syntax/negative.js`: exit 0.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noWebpackLoaderSyntax": "./rules/no-webpack-loader-syntax.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noWebpackLoaderSyntax` as "listed directly".

## False-positive budget

Declared before implementation, per S7. Corpus: five small OSS repositories cloned at a pinned commit (one TypeScript
ESM library, one Node CLI, one browser utility, one test-heavy project, one CommonJS-era project) plus this package's
own `rules/` and `test/` once they exist.

Method: for each corpus repository, `npx biome lint --config-path <scratch>/biome.json --reporter=json <repo path>`,
where the config enables only this plugin key and lives in a system temp directory, never inside the corpus
repository. Hits are counted per file and per 1,000 lines from the JSON reporter output against the corpus line count.
No number is quoted here before it is measured; the measured numbers go into
`docs/rules/no-webpack-loader-syntax.md`.

Thresholds: more than 3 hits in one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from
v1.0.0 with the measurement attached to the issue. A rule that already ships at `info` has no lower severity to fall
back to (S3, S7), so exclusion is the only remaining lever.

Ten hand-classified hits, minimum, in a table with the columns repository, `file:line`, snippet, classification
(`true positive`, `false positive`, `debatable`), reason. A webpack-era repository is expected to provide most of the
`true positive` rows and is not disqualified for that: the rule is meant to flag exactly that code.

## How to use

```json
{
  "plugins": ["biome-quality/noWebpackLoaderSyntax"]
}
```

The key after the slash is the manifest key, not the rule file name (S1, S4).

## Evidence

- `test/fixtures/no-webpack-loader-syntax/`: `positive.js`, `negative.js`, `biome.json`.
- `test/rules/no-webpack-loader-syntax.test.js`.
- In the PR body: the RED run, the GREEN run, and the `--profile-rules` output from the Why section.
- In `docs/rules/no-webpack-loader-syntax.md` under `## Measured false positives`: hits per file, hits per 1,000 lines,
  the corpus list with pinned commits, and the ten classified hits.

## Documentation

README row, in the rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noWebpackLoaderSyntax` | `import-x/no-webpack-loader-syntax` | `info` | A module specifier that carries webpack inline loader syntax, in `import`, `export ... from`, `import()` or `require()`. |

`docs/rules/no-webpack-loader-syntax.md` outline: what it reports; one before/after pair
(`require("style-loader!./styles.css")` becomes a configured loader rule plus `require("./styles.css")`); why the
severity is `info`; the parity row (`gap`, `none`) and the measurement behind it; the three inline forms with an
example of each; the bypass list from Out of scope; the measured false-positive table.

## Out of scope

- Loaders declared in `webpack.config.js`, which is the form this rule recommends.
- Loader requests inside `require.resolve(...)` or inside a bundler-specific API that is not an import position.
- A specifier assembled at run time (`require(name + "!./x.css")`).
- Non-webpack plugin request syntax that uses a different marker character.
- An autofix. Moving the loader into the build config is a project decision.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-webpack-loader-syntax"}
```

`<n>` is the published issue number, replaced at publication; the branch is `issue/<n>-no-webpack-loader-syntax` and
the PR body carries `Closes #<n>`.
