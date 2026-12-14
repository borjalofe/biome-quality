# noNewStatics: false-positive corpus

Issue #26, epic v1.1.0 T24. Budget declared before implementation in `plan/02-scope.md`: above 3 hits per file or above 5
hits per 1,000 lines the rule is excluded or kept at `info`; it never ships at `warn`.

## Corpus

| Part | Repositories | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| Base corpus `/tmp/b12/fp/corpus` | 21 | 1,822 | 376,380 | 0 | 0 | 0.000 |
| Supplement one: source paths from a token search | 10 | 489 | 46,217 | 0 | 0 | 0.000 |
| Supplement two: quoted-phrase search hits | 8 | 933 | 80,557 | 78 | 23 | 0.968 |
| Total | 39 | 3,244 | 503,154 | 78 | 23 | 0.155 |

Per repository for the part that reports:

| Repository | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- |
| `Gottwik/Enduro` | 264 | 12,102 | 8 | 1 | 0.66 |
| `Gottwik/enduro2` | 253 | 11,462 | 9 | 1 | 0.79 |
| `arjunkomath/Feline-for-Product-Hunt` | 23 | 2,405 | 5 | 2 | 2.08 |
| `croma-app/huehive-mobile-app` | 74 | 8,244 | 1 | 1 | 0.12 |
| `fahad19/firenze` | 56 | 5,568 | 28 | 11 (`src/Schema.js`) | 5.03 |
| `silexlabs/unifile` | 18 | 7,865 | 26 | 23 (`test/index.js`) | 3.31 |
| `simonwalz/node-prolock` | 6 | 654 | 0 | 0 | 0.00 |
| `snaptest-io/snaptest-extension` | 239 | 32,257 | 1 | 1 | 0.03 |

Parse diagnostics in the parts that report, so they are not mistaken for hits: `snaptest-extension` 187, `Enduro` 59,
`enduro2` 52. In the base corpus: `madge` 18, `supertest` 5, `jasmine-node` 4, `snap.svg` 3, `http-server` 1. In
supplement one: `WebIDE-Frontend` 116, `amfe/ml` 2, `api-spec-converter` 1 parse and 1 unrelated lint diagnostic.

How supplement two was found: a token search for `new Promise.resolve(` returns 2,486,272 hits and is not evidence of
frequency. Twelve files it returned under `path:src`, fetched raw, contain zero exact occurrences of any of the seven
statics. Quoting the phrase (`"new Promise.resolve(" in:file language:JavaScript`) returns 702 items, and those files do
carry the form: eight repositories cloned from that list supply all 78 hits.

## Ten classified hits

| # | Location | Line | Class | Why |
| --- | --- | --- | --- | --- |
| 1 | `arjunkomath/Feline-for-Product-Hunt` `app/stores/topic.js:47` | `return new Promise.resolve();` | true positive | global `Promise`, no shadowing import; the call throws as soon as the store method runs |
| 2 | `croma-app/huehive-mobile-app` `hooks/useChatSession.js:56` | `return new Promise.resolve();` | true positive | global `Promise` in a hook that returns the expression |
| 3 | `snaptest-io/snaptest-extension` `src/actions/OrgActions.js:54` | `... : new Promise.resolve(true)` | true positive | one arm of a ternary over the global `Promise` |
| 4 | `arjunkomath/Feline-for-Product-Hunt` `app/stores/category.js:169` | `return new Promise.resolve();` | true positive | same store family, one more site |
| 5 | `arjunkomath/Feline-for-Product-Hunt` `app/stores/category.js:193` | `return new Promise.resolve();` | true positive | second site in the same file, which is why the file holds 2 hits |
| 6 | `Gottwik/Enduro` `libs/actions/silent.js:14` | `return new Promise.resolve()` | false positive | `const Promise = require('bluebird')` at line 9; the receiver is the library, whose statics are plain functions returning a promise object, so `new` on them yields that object instead of throwing |
| 7 | `Gottwik/enduro2` `libs/events/events.js:16` | `return new Promise.resolve()` | false positive | the same bluebird binding as #6, in the successor project |
| 8 | `fahad19/firenze` `src/Schema.js:55` | `return new Promise.resolve(true);` | false positive | `import Promise from './Promise'` at line 4; the receiver is a project module, not the global constructor |
| 9 | `silexlabs/unifile` `lib/unifile-fs.js:84` | `return new Promise.resolve();` | false positive | `const Promise = require('bluebird')` at line 3, next to `Promise.promisifyAll(...)` |
| 10 | `silexlabs/unifile` `test/index.js:164` | `... getAuthorizeURL: function() {return new Promise.resolve();}};` | false positive | the same bluebird binding in the test file, which alone holds 23 of the 26 hits |

Counts: 7 true positives, 71 false positives. The split follows the import: every repository that reports more than two
hits (`Enduro`, `enduro2`, `firenze`, `unifile`) binds another promise library to the name `Promise`, and the four files
that exceed the per-file limit all sit in those four repositories.

## Decision

The budget is exceeded on the declared thresholds: `fahad19/firenze` reaches 5.03 hits per 1,000 lines and 11 in one
file, `silexlabs/unifile` 23 in one file, and both are false-positive dominated. The issue's S7 path applies, so the rule
ships at `info` instead of `warn`. The exit code is 0 with and without `--error-on-warnings`; `noNewStatics` never fails
a build.

The rule is kept rather than excluded because the 7 true positives are the defect the rule names, and a shadowed
receiver is a suppression a consumer can add. The change from the issue body's `warn` is posted as a comment on issue
#26, not as a rewrite of the body.

What would move it back to `warn`: a receiver decision the dialect cannot make today. Binding resolution is out of reach
for a syntax-only pattern, so the shadowing class stays and the severity stays `info`.
