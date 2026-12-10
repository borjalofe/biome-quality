# False-positive budget for `noUselessPromiseResolveReject`

Measured on the corpus pinned in `evidence/corpus.md`: same five repositories, same commit shas, same
definition of the lintable set. The pins were fixed before this rule existed, so a measurement here cannot pick
a friendlier corpus after the fact.

Thresholds, from issue #4: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`.

## How it was measured

For each repository: a `biome.json` with `{"plugins": ["biome-quality/noUselessPromiseResolveReject"],
"linter": {"rules": {"preset": "none"}}}`, a `node_modules/biome-quality` symlink to this checkout, then
`biome lint --reporter=json` over the tracked `.js`, `.mjs`, `.cjs` and `.ts` files that
`evidence/corpus-lines.py` classifies as `source` or `test`. Generated, vendored and minified directories keep
their existing exclusion. Only `plugin`-category diagnostics are counted.

The measurement ran from `/tmp/measure-nuprr.py` against the clones in `/tmp/fp-budget-3UcMTY/`, the same
directory `evidence/corpus.md` recorded. Any `mktemp -d` clone of the same five tags reproduces the numbers.

## Result on the pinned corpus

| Repository | Pinned commit | Files | Lines | Hits | `Promise.resolve` / `Promise.reject` occurrences |
| --- | --- | --- | --- | --- | --- |
| ofetch `v1.5.1` | `d61b2fcf` | 19 | 1,461 | 0 | 1 |
| http-server `v14.1.1` | `af0ac3e4` | 52 | 3,937 | 0 | 0 |
| DOMPurify `3.5.1` | `64db5871` | 37 | 18,025 | 0 | 0 |
| supertest `v7.3.2` | `aff97e7c` | 11 | 4,570 | 0 | 1 |
| debug `4.4.3` | `6b2c5fbd` | 7 | 1,074 | 0 | 0 |
| **Total** | | **126** | **29,067** | **0** | **2** |

0 hits per file and 0 hits per 1,000 lines, against thresholds of 3 and 5. The rule ships at `info` for the
reason the issue gives, not because of this budget: the delivered result does not change, so there is nothing
`warn` would protect.

A zero is only evidence if the plugin actually loaded. It did, in every clone: a probe file with one async
wrapper (`export async function probe() { return Promise.resolve(1); }`) was linted in each of the five clones
and produced exactly one diagnostic per clone before being deleted.

## The occurrence inventory, which is what the zero means

Two calls exist in the pinned corpus and neither is in an adopted position:

| Position | Enclosing form | Class |
| --- | --- | --- |
| `ofetch/src/index.ts:11` | `: () => Promise.reject(new Error(...))`, a non-async arrow | not reported, correct |
| `supertest/test/issue-fixes.js:132` | `function close(server) { if (!server) return global.Promise.resolve(); }`, a non-async nested function, and `global.Promise` is a longer member expression | not reported, correct |

The zero is therefore about the corpus, not about the pattern: on the delivered five, the idiom this rule
reports is simply not present. That is the same finding issue #2 and issue #3 recorded for their own rules.

The sixth row the issue asks for is this package itself: 12 files and 650 lines, with 14 plugin diagnostics, of
which 5 are this rule's and come from its own positive fixture. The other 9 belong to the two rules that
already shipped, because the fixtures of each rule carry a nested `biome.json` that enables its own plugin, and
this package's tracked files include all three fixture pairs.

## A supplementary corpus, because zero hits cannot be classified ten ways

Issue #4 asks for ten classified hits. The pinned corpus produces none, so this rule was also measured against
four more published packages, chosen for commit behaviour rather than for async style, and recorded as a
supplementary measurement that is not part of the pinned budget:

| Repository | Ref | Commit | Files | Lines | Hits |
| --- | --- | --- | --- | --- | --- |
| axios | `v1.7.7` | `5b8a826` | 164 | 17,516 | 0 |
| node-fetch | `v3.3.2` | `8b3320d` | 25 | 7,249 | 0 |
| p-limit | `v5.0.0` | `f53bdb5` | 5 | 323 | 0 |
| p-retry | `v6.2.0` | `21a22dd` | 4 | 560 | 0 |
| **Total** | | | **198** | **25,648** | **0** |

Again 0 per file and 0 per 1,000 lines, and again with the probe sentinel firing in each clone. The three
`Promise.resolve` / `Promise.reject` calls in axios sit in non-async code: `dispatchRequest.js:79` inside
`function onAdapterRejection(reason)`, and `Axios.js:146` and `Axios.js:175` inside
`Axios.prototype.request`, which assigns a promise in one branch and rejects in a `catch`. The pattern leaves
all three alone.

## Classified rows

Fifteen rows: the five deliberate hits of the positive fixture, five probed shapes, and five measured
occurrences that the rule correctly ignored or reported.

| # | Shape | Class | Reasoning |
| --- | --- | --- | --- |
| 1 | `return Promise.resolve(cache.get(key))` in an async function (`positive.js:3`) | hit, deliberate | The async function and the wrapper both adopt the value; the fixture exists to pin this report. |
| 2 | `return Promise.reject(new Error(...))` in an `if` guard (`positive.js:9`) | hit, deliberate | Same adoption, on the rejection side; the guard form is the common real shape. |
| 3 | `async () => Promise.resolve(count())` (`positive.js:15`) | hit, deliberate | Concise async arrow: the arrow itself adopts the body, so the wrapper is dead weight. |
| 4 | `return Promise.resolve(this.buffer)` in an async method (`positive.js:20`) | hit, deliberate | The method form needs its own branch, and this line proves the branch fires. |
| 5 | `return Promise.resolve(probe())` inside `try` (`positive.js:27`) | hit, deliberate | A `return` inside `try` is still adopted by the enclosing async function. |
| 6 | `async (a, b) => Promise.resolve(a + b)` | hit, true positive | Outside the subset issue #4 declared, inside the concept: still one useless wrapper. |
| 7 | `async ({ a }) => Promise.reject(a)` | hit, true positive | Destructured parameter, same single-expression body. |
| 8 | `async (a = 1) => Promise.resolve(a)` | hit, true positive | Defaulted parameter, same body. |
| 9 | `return Promise.resolve()` in an async function | hit, true positive | No value to hand back, so the wrapper is pure overhead; the caller still gets a promise. |
| 10 | `async () => { return Promise.resolve(1); }` | not reported, false negative | The arrow branch binds a concise body only; a block body is a different shape. |
| 11 | `return Promise.resolve(value)` in a plain function nested in an async one | reported, false positive | `within` finds any enclosing async function and cannot tell that the nearest function is not async. |
| 12 | `return Promise.resolve(value)` in an async function that returns the result of a helper | not reported, correct | The helper call is not a `Promise.resolve` or `Promise.reject` member expression. |
| 13 | `promise = Promise.resolve(config)` in `Axios.prototype.request` | not reported, correct | An assignment in a non-async function: no adoption, and the promise is real state. |
| 14 | `: () => Promise.reject(new Error(...))` in `ofetch/src/index.ts` | not reported, correct | The arrow is not `async`, so the rejection is the value, not a wrapper. |
| 15 | `return global.Promise.resolve()` in a nested non-async function | not reported, correct | Not async, and `global.Promise.resolve` is a longer member expression than the pattern's. |

Classes 1–9 are hits, and 6–9 are the deviation documented in the issue comment: issue #4 declared several
arrow parameters, destructured and defaulted parameters, and `Promise.resolve()` out of scope, and the rule
reports them anyway, because none of them is a false positive. Class 10 is the known false negative and class 11
the known false positive, both stated in the rule header, the rule page and the issue comment.

## What this measurement does not cover

- Tenants of the concept this rule keeps out of scope: `yield` in async generators and wrappers inside a
  non-async `.then`, `.catch` and `.finally` callback. An `async` callback handed to those methods is reported.
- Any dataflow question: the rule matches names and structure, not whether a given `Promise` is the global one.
- The corpus is JavaScript and TypeScript from 2015–2025 libraries and CLIs. A codebase written before `async`
  existed has no adopted positions, and a codebase written after it rarely wraps, so the concept is thin on both
  ends of that window: this is exactly where the zeroes come from.
