# validParams: false-positive corpus

Issue #27 asks for the measurement the package applies to every rule: hits per file and hits per 1,000 lines over a real
corpus, a classified sample of the hits, and a severity decision. The thresholds are "more than 3 hits per file or more
than 5 hits per 1,000 lines"; the shipped severity is already `info`, the floor of this package, so the only outcome the
numbers can force here is exclusion.

Config used for every run: `{"root": true, "plugins": ["<repo>/rules/valid-params.grit"], "linter": {"rules":
{"preset": "none"}}}`, so no other biome-quality rule runs and no built-in rule interferes. Extensions counted: `.js`,
`.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx`. Skipped directories: `node_modules`, `.git`, `dist`, `build`,
`coverage`, `.next`, `vendor`, `out`.

## Totals

| Part | Repos | Files | Lines | Hits | Worst file | Hits per 1k |
| --- | --- | --- | --- | --- | --- | --- |
| Base corpus | 21 | 1,822 | 376,380 | 6 | 2 | 0.016 |
| Supplement one | 10 | 489 | 46,217 | 2 | 1 | 0.043 |
| Supplement two | 8 | 933 | 80,557 | 5 | 3 | 0.062 |
| Total | 39 | 3,244 | 503,154 | 13 | 3 | 0.026 |

Both thresholds hold with room: the worst file carries 3 hits against a limit of 3, and the density is 0.026 per 1,000
lines against a limit of 5, roughly two orders of magnitude below it. The base corpus is the same 21 packages the
previous rules used, so the comparison across rules stays meaningful; both supplements are the repositories the previous
rule's measurement left on disk, selected by a code search for a different shape, so they are not targeted at this rule
and the low density is not an artifact of the selection.

## Per repository, for the ones that report

| Repository | Files | Lines | Hits | Worst file | Hits per 1k |
| --- | --- | --- | --- | --- | --- |
| `silexlabs/unifile` | 18 | 7,865 | 5 | 3 | 0.64 |
| `jail` | 13 | 12,093 | 2 | 1 | 0.17 |
| `taskjs` | 21 | 22,152 | 2 | 2 | 0.09 |
| `LucyBot-Inc/api-spec-converter` | 47 | 2,615 | 2 | 1 | 0.76 |
| `cash` | 155 | 7,436 | 1 | 1 | 0.13 |
| `supertest` | 11 | 4,570 | 1 | 1 | 0.22 |

Thirty-three of the thirty-nine repositories report nothing.

## Parse diagnostics

Files the pinned Biome cannot parse are counted separately and are not part of any hit total. Base corpus: `madge` 18,
`supertest` 5, `jasmine-node` 4, `snap.svg` 3, `http-server` 1. Supplement one: `coding/WebIDE-Frontend` 116, `amfe/ml` 2,
`api-spec-converter` 1, plus one unrelated lint diagnostic. Supplement two: `snaptest-io/snaptest-extension` 187,
`Gottwik/Enduro` 59, `Gottwik/enduro2` 52. The second supplement is mostly older ES5 code, which is where the parse
failures concentrate.

## Classified hits

Seven of the thirteen hits are false positives and six are the defect the rule names. The split follows one question: is
the receiver a promise whose second argument is silently dropped.

| # | `path:line` | Branch | Verdict |
| --- | --- | --- | --- |
| 1 | `cash/src/windows.js:11` | `.catch($a, $b)` | false positive: Vorpal's `catch(command, description)` registers a CLI command |
| 2 | `jail/lib/jquery.js:3757` | `.then()` | false positive: `return primary.then()` adopts a jQuery Deferred on purpose |
| 3 | `jail/lib/jquery.min.js:2` | `.then()` | false positive: the same pattern in a minified vendored copy |
| 4 | `supertest/test/issue-fixes.js:285` | `.then()` | false positive: `return test.then()` adopts a SuperAgent request, which is a thenable |
| 5 | `taskjs/spec/client/.index.bundle.js:3271` | `.then()` | false positive: a Task.js bundle, where `then` is the library's own method |
| 6 | `taskjs/spec/client/.index.bundle.js:6401` | `.then()` | false positive: the same bundle |
| 7 | `api-spec-converter/web/docs/scripts.da6de8bbb6199d9ca04b.bundle.js:2` | `.then()` | false positive: a minified documentation bundle |
| 8 | `api-spec-converter/lib/base_format.js:122` | `.catch($a, $b)` | true positive: `Promise.any(...).catch(Promise.AggregateError, handler)` drops the handler, so the CompositeError is never built |
| 9 | `unifile/lib/unifile-dropbox.js:573` | `.catch($a, $b)` | true positive: the predicate-and-handler pair loses the handler that throws the `BatchError` |
| 10 | `unifile/lib/unifile-github.js:605` | `.catch($a, $b)` | true positive: same pattern |
| 11 | `unifile/lib/unifile-github.js:618` | `.catch($a, $b)` | true positive: same pattern |
| 12 | `unifile/lib/unifile-github.js:641` | `.catch($a, $b)` | true positive: same pattern, 120 lines of body between the call and its second argument |
| 13 | `unifile/test/unifile-github.js:762` | `.finally($a, $b)` | true positive: `.finally(cleanup, (err) => {})` drops the second handler |

## Why the seven false positives are false positives

`$(...).catch(name, description)` in Vorpal, `.then()` on a jQuery Deferred, `.then()` on a SuperAgent request and
`.then()` inside a Task.js bundle all share one property: the receiver is not an ECMAScript promise. The rule reads
syntax, has no binding resolution and cannot tell `vorpal.catch` from `promise.catch`, which is the limitation its
documentation states first. Three of the seven are minified or bundled vendored copies, which no consumer lints.

Two of the six true positives are worth reading, because they are the case the rule exists for: an author who wrote a
two-argument `.catch` on purpose, believing the pair selects and handles, and a `.finally` with a second handler that
was probably a leftover from a `.catch`.

## Decision

**Ship `validParams` at `info`, unchanged.** The corpus does not come close to either threshold, so the S7 path, exclusion
or a severity drop, is not triggered, and `info` is already the floor, so no lower severity exists to fall back to. The
declared `info` stands on its own argument: the promise settles correctly, and the seven false positives show that a
`warn` would fail builds over Vorpal CLI code and jQuery `Deferred` adoption, which run as written.

The measurement does settle one thing the issue left open. The five call shapes are not equally noisy: five of the six
true positives are the two-argument `.catch`, and all seven false positives are `.catch` on a non-promise receiver or a
`.then()` that adopts a thenable. A future revision that wanted a `warn` would need to constrain the receiver to a
resolved promise binding, which this dialect cannot do, so the rule stays `info` for as long as it is syntactic.
