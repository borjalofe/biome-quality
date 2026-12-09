---
key: no-absolute-import-path
title: [UPDATE] Add noAbsoluteImportPath rule (parity: import-x/no-absolute-path)
labels: rule, parity
milestone: v1.0.0
---

# noAbsoluteImportPath

## Context

A specifier such as `"/usr/lib/helper.js"` or `"C:/tools/helper.js"` is resolved from the filesystem root, so it names
a different file on every machine and points at nothing inside a container, a CI runner or an installed package. The
source still parses and lints clean, because an absolute specifier is a legal string, so the failure appears only when
that exact machine runs the file. It also writes a local directory layout into the repository, which is the part a
reviewer can see and fix.

## Scope

Detects a string literal module specifier that starts with `/`, or with a Windows drive prefix matching
`^[A-Za-z]:[\\/]`, in one of four positions: a static `import` statement, an `export ... from` statement, a dynamic
`import(...)` call, and a bare `require(...)` call. One diagnostic per specifier, span on its statement, message
quoting the offending specifier.

Target languages: JavaScript and TypeScript, including JSX files.

Severity `info`. The specifier is valid syntax and the project may still run on the machine where it was written, so
the rule reports the portability defect without failing a build that did not opt in. Source parity:
`import-x/no-absolute-path`.

## Cases

Positive fixture `test/fixtures/no-absolute-import-path/positive.js`:

```js
1  import helper from "/usr/lib/helper.js";
2  import windowsStyle from "C:/tools/helper.js";
3  export { value } from "/opt/pkg/index.js";
4  const dynamicModule = await import("/var/data/module.js");
5  const requiredModule = require("/srv/app/loader.js");
```

Negative fixture `test/fixtures/no-absolute-import-path/negative.js`:

```js
1  import local from "./local.js";
2  import parent from "../parent.js";
3  import pkg from "some-package";
4  import scoped from "@scope/pkg/sub.js";
5  import builtin from "node:fs";
6  import fromUrl from "file:///opt/cache.js";
7  const relative = require("../tools/build.js");
8  const ratio = "3/4";
9  const route = "/api/users";
```

| Fixture line | Expected diagnostic | Why |
| --- | --- | --- |
| `positive.js:1` | 1 diagnostic, line 1 | static import of a POSIX absolute path |
| `positive.js:2` | 1 diagnostic, line 2 | Windows drive-absolute path, the same defect under another prefix |
| `positive.js:3` | 1 diagnostic, line 3 | re-export from an absolute path; the module is loaded by the same mechanism as an import |
| `positive.js:4` | 1 diagnostic, line 4 | dynamic `import()` of an absolute path |
| `positive.js:5` | 1 diagnostic, line 5 | `require` of an absolute path, the CommonJS form |
| `negative.js:1` | no diagnostic | `"./local.js"` is relative |
| `negative.js:2` | no diagnostic | `"../parent.js"` is relative |
| `negative.js:3`, `:4`, `:5` | no diagnostic | bare, scoped and `node:` specifiers are bare module requests |
| `negative.js:6` | no diagnostic | a `file://` URL is a URL, not a path; declared as a bypass in Out of scope |
| `negative.js:7` | no diagnostic | relative `require` |
| `negative.js:8` | no diagnostic | `"3/4"` contains a slash but does not begin with one |
| `negative.js:9` | no diagnostic | `"/api/users"` starts with a slash but sits outside a module-specifier position; this row is the false-positive pin for the whole rule |

Totals the suite asserts: `positive.js` 5 diagnostics at lines 1, 2, 3, 4, 5; `negative.js` 0.

## Why Biome 2.6.10 does not cover it

Parity row from `plan/parity-table.tsv`, columns `verdict` and `evidence`, verbatim: `gap`, `none`. The measurement
behind that row: 1,231 ESLint rules from 11 installed families against the 723 JavaScript and TypeScript Biome rule
ids (L3, L4 in `odd/tasks/biome-quality.md`), with `gap` defined in `plan/parity-summary.md` as "no Biome lint rule and
no assist action covers it". `biome migrate eslint` lists the rule among the 834 not implemented.

Two things the implementation measures instead of assuming, both recorded in the PR body:

1. `biome lint --profile-rules` on the positive fixture with only this plugin enabled: no built-in Biome rule reports
   on it. The two neighbouring rows in `plan/parity-table.tsv` do not cover it either: `import-x/no-unresolved` is
   `out-of-reach` (`module-resolution`) and `import-x/no-dynamic-require` is `native` as `noDynamicRequire`.
2. `npx biome explain style/noRestrictedImports` and, if the id resolves in 2.6.10, a probe that configures that ban
   list with a leading-slash pattern over `positive.js`. The result is recorded as evidence: a ban list is project
   configuration that must be written and maintained per repository, not a shipped detection, which is why the parity
   row stays `gap`.

## Commit plan

1. `test(rules): pin noAbsoluteImportPath cases`. Fixtures above, the fixture-local `biome.json` enabling
   `biome-quality/noAbsoluteImportPath`, and `test/rules/no-absolute-import-path.test.js` with 4 assertions. RED
   observed: the suite fails because the listed plugin rule does not exist yet, so the positive fixture yields 0
   diagnostics where 5 are expected. Risk: low.
2. `feat(rules): noAbsoluteImportPath`. `rules/no-absolute-import-path.grit`, the manifest entry
   `{"noAbsoluteImportPath": "./rules/no-absolute-import-path.grit"}`, the README row and
   `docs/rules/no-absolute-import-path.md`. GREEN: the 4 assertions pass and `biome inspect plugins` lists the key as
   "listed directly". Risk: high, ships alone in its own commit: the drive-prefix branch of the pattern is the part
   most likely to match nothing, and a specifier pattern that ignores the statement position would also hit
   `negative.js:9`. Both are caught by the step 1 suite.
3. `docs(rules): record noAbsoluteImportPath false-positive budget`. Fills the corpus table in the rule doc.
   Risk: low.

## Acceptance

- `node --test test/rules/no-absolute-import-path.test.js`: exit 0, prints `# pass 4` and `# fail 0`. The four
  subtests are: `positive.js` reports exactly 5 diagnostics; those 5 land on lines 1, 2, 3, 4 and 5; `negative.js`
  reports 0; every reported diagnostic carries `severity` `info`.
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 4, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.
- `npx biome lint --reporter=json test/fixtures/no-absolute-import-path/positive.js`: exit 0, exactly 5 diagnostics,
  `location.span` lines 1, 2, 3, 4 and 5, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-absolute-import-path/negative.js`: exit 0, exactly 0 diagnostics,
  in particular none on line 9.
- `npx biome lint --error-on-warnings test/fixtures/no-absolute-import-path/negative.js`: exit 0.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. Because the shipped rule registers `info` and `info` exits 0 with that flag (S3
  severity matrix), the gate lints against a severity-promoted copy of the rule file built in a system temp
  directory; the shipped file keeps `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noAbsoluteImportPath": "./rules/no-absolute-import-path.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noAbsoluteImportPath` as "listed directly".

## False-positive budget

Declared before implementation, per S7. Corpus: five small OSS repositories cloned at a pinned commit (one TypeScript
ESM library, one Node CLI, one browser utility, one test-heavy project, one CommonJS-era project) plus this package's
own `rules/` and `test/` once they exist.

Method: for each corpus repository, `npx biome lint --config-path <scratch>/biome.json --reporter=json <repo path>`,
where the config enables only this plugin key and lives in a system temp directory, never inside the corpus
repository. Hits are counted per file and per 1,000 lines from the JSON reporter output against the corpus line count.
No number is quoted here before it is measured; the measured numbers go into
`docs/rules/no-absolute-import-path.md`.

Thresholds: more than 3 hits in one file, or more than 5 hits per 1,000 lines across the corpus, means exclusion from
v1.0.0 with the measurement attached to the issue. A rule that already ships at `info` has no lower severity to fall
back to (S3, S7), so exclusion is the only remaining lever.

Ten hand-classified hits, minimum, in a table with the columns repository, `file:line`, snippet, classification
(`true positive`, `false positive`, `debatable`), reason. `plan/02-scope.md` declares no expected false positive for
this rule, so a corpus hit classified `false positive` is treated as a pattern defect and fixed before the budget is
recorded as passing.

## How to use

```json
{
  "plugins": ["biome-quality/noAbsoluteImportPath"]
}
```

The key after the slash is the manifest key, not the rule file name (S1, S4).

## Evidence

- `test/fixtures/no-absolute-import-path/`: `positive.js`, `negative.js`, `biome.json`.
- `test/rules/no-absolute-import-path.test.js`.
- In the PR body: the RED run and the GREEN run, the `--profile-rules` output, and the `style/noRestrictedImports`
  probe outcome from the Why section.
- In `docs/rules/no-absolute-import-path.md` under `## Measured false positives`: hits per file, hits per 1,000 lines,
  the corpus list with pinned commits, and the ten classified hits.

## Documentation

README row, in the rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noAbsoluteImportPath` | `import-x/no-absolute-path` | `info` | A module specifier that is an absolute filesystem path, in `import`, `export ... from`, `import()` or `require()`. |

`docs/rules/no-absolute-import-path.md` outline: what it reports; one before/after pair
(`import h from "/usr/lib/helper.js";` becomes `import h from "./helper.js";`); why the severity is `info`; the parity
row (`gap`, `none`) and the measurement behind it; the posix and drive-prefix forms with an example of each; the
bypass list from Out of scope; the measured false-positive table.

## Out of scope

- Paths assembled at run time (`require("/" + name)`, `import(`/opt/${name}`)`): the specifier is not a single literal.
- `file://` and other URL forms, which are URLs and not filesystem paths.
- Windows UNC paths (`\\\\server\\share\\file.js`).
- Bundler aliases that look absolute but are resolved by configuration (`@/components/x`).
- Relative paths that climb out of the package root (`../../../../etc/x`): legal, portable and sometimes intentional.
- An autofix. Rewriting the specifier needs a target the rule cannot know.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-absolute-import-path"}
```

`<n>` is the published issue number, replaced at publication; the branch is `issue/<n>-no-absolute-import-path` and
the PR body carries `Closes #<n>`.
