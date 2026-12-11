# noAbsoluteImportPath: false-positive budget

The rule ships with `info` severity, so the only lever a bad measurement can pull is exclusion from v1.0.0. This is
the measurement that decides it, taken before the delivery decision and with the thresholds declared in the task file.

## Method

Eleven repositories pinned by tag, cloned shallow, plus this package's own `rules/` and `test/` in place. Each target
was linted with the rule enabled alone:

```sh
node <repo>/node_modules/@biomejs/biome/bin/biome lint \
  --reporter=json --config-path=/tmp/b6cfg/biome.json .
```

The config is `{"root": true, "plugins": ["/abs/path/rules/no-absolute-import-path.grit"], "linter": {"rules":
{"preset": "none"}}}`, so a hit in the JSON output is this rule and nothing else. Lines count every `.js`, `.mjs`,
`.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx` file outside `node_modules`, `.git`, `dist`, `build`, `coverage`,
`.next`, `vendor` and `out`, newline-terminated or not. The harness is `/tmp/b6/corpus.py`, the same one #5 used, with
the rule path swapped, so the two budgets are comparable line for line.

## Result

| Repository | Tag | Files | Lines | Hits | Hits / 1k lines | Max in one file | Unparsed files |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ofetch | `v1.5.1` | 19 | 1,480 | 0 | 0.000 | 0 | 0 |
| http-server | `v14.1.1` | 52 | 3,988 | 0 | 0.000 | 0 | 1 |
| DOMPurify | `3.5.1` | 38 | 26,507 | 0 | 0.000 | 0 | 0 |
| supertest | `v7.3.2` | 11 | 4,581 | 0 | 0.000 | 0 | 1 |
| debug | `4.4.3` | 7 | 1,081 | 0 | 0.000 | 0 | 0 |
| chalk | `v5.6.2` | 13 | 1,156 | 0 | 0.000 | 0 | 0 |
| express | `4.21.2` | 152 | 23,626 | 0 | 0.000 | 0 | 3 |
| js-yaml | `4.1.0` | 154 | 8,502 | 0 | 0.000 | 0 | 32 |
| eslint | `v9.34.0` | 1,488 | 551,594 | 0 | 0.000 | 0 | 37 |
| prettier | `3.6.2` | 5,083 | 141,162 | 0 | 0.000 | 0 | 1,510 |
| axios | `v1.8.4` | 165 | 17,770 | 0 | 0.000 | 0 | 1 |
| **Corpus** | | **7,182** | **781,447** | **0** | **0.000** | **0** | **1,585** |
| This package (`rules/`, `test/`) | working tree | 31 | 1,028 | 5 | 4.864 | 5 | 0 |

Pinned commits: ofetch `d61b2fc`, http-server `af0ac3e`, DOMPurify `64db587`, supertest `aff97e7`, debug `6b2c5fb`,
chalk `5155778`, express `1faf228`, js-yaml `2cef47b`, eslint `b8875f6`, prettier `7a8b05f`, axios `9f6f97b`.

## The five hits are the fixture

All five are lines 1 to 5 of `test/fixtures/no-absolute-import-path/positive.js`, the fixture the issue fixes byte for
byte:

```js
import helper from "/usr/lib/helper.js";
import windowsStyle from "C:/tools/helper.js";
export { value } from "/opt/pkg/index.js";
const dynamicModule = await import("/var/data/module.js");
const requiredModule = require("/srv/app/loader.js");
```

Five true positives by construction, one per position the issue lists. They are the only hits the whole measurement
produced, so the hand-classified table has five rows instead of the ten the issue asks for: there were not ten hits to
classify. Finding ten would mean importing other projects' paths into the corpus on purpose, and a crafted hit proves
nothing the fixture does not already prove.

## Why zero is the expected number

The rule matches a string literal in a module-specifier position whose text starts with `/` or a drive letter. Both
halves are syntactic: the position is a fixed set of statement and call forms, and the prefix is a property of the
literal. Nothing is resolved and nothing is guessed, so there is no loose predicate to over-report through, which is
exactly the mechanism that produced #5's two false positives.

The pattern cannot confuse a path with a URL (`"file:///..."` starts with `f`), a package (`"@scope/x"`), a builtin
(`"node:fs"`), a relative path (`"./x"`), a bundler alias (`"@/x"`, `"~/x"`) or an ordinary string (`"/api/users"` is
not in a specifier position). Whatever it does report is an import or a `require` of an absolute path, so the failure
mode this budget is designed to catch would need a project that imports absolute paths and considers them correct.
Such a project exists: a single-machine script that imports from a fixed mount. It reports, and the report is the
rule doing its job, not a false positive.

## Limits of the measurement

1,585 files did not parse and could not be linted, 1,510 of them in `prettier`, whose `tests/format` tree holds source
fragments rather than whole files. A path in an unparsed file is not in this budget. #5's run over the same corpus
reported the same unparsed files, so the two measurements cover the same 781,447 lintable lines and no more.

## Threshold decision

Declared before the measurement, in `odd/tasks/no-absolute-import-path.md`: more than 3 hits in one file, or more than
5 hits per 1,000 lines, excludes the rule from v1.0.0.

- Hits per 1,000 lines across the corpus: **0.000**, against a threshold of 5.
- Max hits in one file: **5**, against a threshold of 3, in the positive fixture. This is the fixture the rule exists
  for, never linted as part of a project's source. No source file in the corpus reaches even one hit.

The rule stays in v1.0.0.
