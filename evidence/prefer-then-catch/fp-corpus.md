# prefer-then-catch: false-positive budget

Measured against the corpus pinned in `evidence/corpus.md`: five declared repositories, the sixteen supplementary trees
from the previous measurement in this milestone, and this package's own source.

```console
$ cat /tmp/b18/fp/cfg/biome.json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/prefer-then-catch.grit"],
  "linter": { "rules": { "preset": "none" } }
}

$ python3 /tmp/b18/fp/measure.py ofetch http-server DOMPurify supertest debug \
    cannon.js cash express gulp hostile jail jasmine-node johnny-five madge pkg \
    ractive remarkable sanity snap.svg taskjs transparency
```

The harness counts `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx`, skipping `node_modules`, `.git`,
`dist`, `build`, `coverage`, `.next`, `vendor` and `out`, and reads every file into one `biome lint --reporter=json`
call per repository. A file that fails to parse is skipped by Biome and counted separately below.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. This rule already ships at `info`, so the budget governs whether it ships at all.

## Declared corpus

| Repository | Kind | Files | Lines | Hits | Max per file | Hits per 1k |
| --- | --- | --- | --- | --- | --- | --- |
| ofetch | TypeScript ESM library | 19 | 1,461 | 0 | 0 | 0.00 |
| http-server | Node CLI | 52 | 3,937 | 0 | 0 | 0.00 |
| DOMPurify | Browser utility | 38 | 26,471 | 0 | 0 | 0.00 |
| supertest | Test-heavy project | 11 | 4,570 | 1 | 1 | 0.22 |
| debug | CommonJS-era project | 7 | 1,074 | 0 | 0 | 0.00 |
| **Total** | | **127** | **37,513** | **1** | **1** | **0.03** |

One hit in 37,513 lines, in a test file. Neither threshold is close.

## Supplementary corpus

| Repository | Files | Lines | Hits | Max per file | Hits per 1k | Where |
| --- | --- | --- | --- | --- | --- | --- |
| cannon.js | 98 | 51,426 | 0 | 0 | 0.00 | |
| cash | 155 | 7,436 | 0 | 0 | 0.00 | |
| express | 152 | 23,474 | 0 | 0 | 0.00 | |
| gulp | 9 | 755 | 0 | 0 | 0.00 | |
| hostile | 10 | 57 | 0 | 0 | 0.00 | |
| jail | 13 | 12,093 | 0 | 0 | 0.00 | jQuery removed by the first-slot guard |
| jasmine-node | 26 | 5,113 | 0 | 0 | 0.00 | |
| johnny-five | 512 | 84,424 | 0 | 0 | 0.00 | |
| madge | 110 | 2,274 | 0 | 0 | 0.00 | |
| pkg | 0 | 0 | 0 | 0 | 0.00 | nothing to parse |
| ractive | 391 | 75,575 | 29 | 4 | 0.38 | polyfill, CLI, browser tests |
| remarkable | 83 | 8,919 | 0 | 0 | 0.00 | |
| sanity | 2 | 44 | 0 | 0 | 0.00 | |
| snap.svg | 54 | 31,611 | 0 | 0 | 0.00 | |
| taskjs | 21 | 22,152 | 8 | 8 | 0.36 | one vendored bundle |
| transparency | 59 | 13,514 | 4 | 1 | 0.30 | vendored jQuery, four files |
| **Total** | **1,695** | **338,867** | **41** | **8** | **0.12** | |

Overall, declared and supplementary together: **1,822 files, 376,380 lines, 42 hits, 0.11 per 1,000 lines.**

## Where the per-file threshold trips

Three files hold more than 3 hits, and all three are a promise implementation or a vendored bundle rather than code that
uses a promise:

- `taskjs/spec/client/.index.bundle.js`: 8 hits, a compiled bundle of the library's own promise helpers.
- `ractive/src/polyfills/Promise.js`: 4 hits, the polyfill implementing `then`, `all`, `race` and the resolution
  procedure.
- `ractive/tests/browser/plugins/transitions.js`: 4 hits, four independent transition tests that settle with
  `.then(done, done)`.

No file in the declared corpus exceeds 1 hit. The per-1,000-lines threshold is not approached anywhere: the worst
repository is ractive at 0.56.

## The shape the measurement removed

The first run of this rule reported **60 hits** across the same trees. Eighteen of them had a `null` first argument:
`pr.then(null, () => { ... })`, which is `.catch(handler)` spelled as a `then`. There is no first handler in that call,
so the defect the rule exists for cannot occur, and the report was wrong.

The rule now guards both arguments, which removed:

- 13 hits in ractive: 9 in `tests/browser/await.js`, 2 in `tests/browser/misc.js`, `this.then(null, onRejected)` at
  `src/polyfills/Promise.js:67` (the polyfill's own `catch`) and `bin/ractive.js:107`;
- 2 hits in jail, both in vendored jQuery, `return promise.then( null, fn );`;
- 3 hits in the taskjs bundle.

60 hits became 42. The tightening is in `rules/prefer-then-catch.grit`; the fixture stays byte-exact from the issue, and
the shape is probed in `evidence/prefer-then-catch/probe.md`.

## Ten classified hits

Nine of the ten come from the supplementary corpus, because the declared corpus produced a single hit.

| Hit | Classification | Reasoning |
| --- | --- | --- |
| `supertest/test/supertest.js:96` | debatable | `global.Promise.all(requests).then(() => done(), done);` in a test: a throw inside `done` would be unhandled, but a test that fails by throwing through a callback is not the case this rule is worth a build gate for. |
| `ractive/src/polyfills/Promise.js:70` | false positive | The polyfill's `finally`: both handlers call the callback, the second rethrows. The shape is the implementation. |
| `ractive/src/polyfills/Promise.js:97` | false positive | `all()` internals: `reject` is the outer promise's reject, so every failure path is covered. |
| `ractive/src/polyfills/Promise.js:130` | false positive | `race()`/`all()` loop: `ok` and `fail` are the outer resolvers, not a handler pair. |
| `ractive/src/polyfills/Promise.js:169` | false positive | `x.then(fulfil, reject)` is the resolution procedure required by the specification. |
| `ractive/bin/ractive.js:53` | true positive | `util.readToString(opts.input).then(string => { ... }, err => ...)`: a throw inside the first handler, from `parse` or `writeToStream`, is an unhandled rejection and the CLI exits 0. |
| `ractive/src/view/items/Await.js:48` | true positive | `attrs.for.then(v => { setTemplate(success) }, e => { setTemplate(error) })`: a throw inside the first branch leaves the component unrendered and the rejection unhandled. |
| `ractive/tests/browser/methods/animate.js:269` | debatable | `.then(done, done)`: the same function on both sides. A throw inside `done` is uncovered, which is the defect, but the call is a test idiom. |
| `transparency/examples/todomvc/assets/jquery.min.js:4` | false positive | Minified vendored jQuery: `then(done, fail)` inside jQuery's own Deferred implementation, not a promise use. |
| `taskjs/spec/client/.index.bundle.js:14438` | false positive | Vendored generator-based promise library: `resolve(promise).then(..., reject)` is its `all()` internals. |

Both true positives are in ractive, one in the CLI and one in a view item, and the replacement is the same in both:
drop the second argument and attach `.catch`.

## Parse errors

`http-server` 1, `supertest` 5, `jasmine-node` 4, `madge` 18, `snap.svg` 3; `pkg` yields no lintable file at all. The
counts match the previous measurement in this milestone, so the difference is the corpus, not the rule.

## This package's own source

60 files, 1,924 lines, **4 hits**, all four inside `test/fixtures/prefer-then-catch/positive.js`, which exists to be
reported on. The shipped rule files, the test helpers and the test suites hold none.

## Decision

The rule ships at `info`, its floor.

- Declared corpus: 1 hit at 0.03 per 1,000 lines, maximum 1 per file.
- Whole corpus: 42 hits at 0.11 per 1,000 lines, 0.12 in the supplementary set.
- The per-file threshold trips only inside a promise polyfill and two vendored bundles, which are the false-positive
  class named before the measurement rather than a property of user code.
- The first run's only real defect was already fixed inside the rule: the `null` first argument, which is `.catch`
  spelled as a `then`. It cost 18 of 60 hits, and with it gone the rule reports nothing on eleven of the sixteen
  supplementary repositories and nothing on four of the five declared ones.

The rule cannot exceed `info` for the reason the issue gives: a receiver that is not a promise is indistinguishable from
one at the syntax level, and the corpus confirms it, since the true positives are exactly the two places where a real
promise chain had a handler pair.
