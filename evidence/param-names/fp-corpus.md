# False positives: `paramNames`

The rule `rules/param-names.grit` reports 0 hits over the five declared repositories, 272 counted files and 59,913
counted lines, so the declared false-positive count is 0 and both volume budgets hold with the whole margin: 0 hits in a
single file against a limit of 3, and 0 hits per 1,000 lines against a limit of 5.

The eleven supplementary repositories report 7 hits, all of them in one repository, 4 of them in a single file, and 0.09
per 1,000 lines over that repository's 75,575 lines. Four hits in one file is above the 3-per-file preference, and the
remedy the budget names for that is exactly what this rule already does: it stays at `info` and never ships at `warn`.

Every measured hit is the known false-positive class: a codebase with its own naming convention for the executor pair,
where the code is consistent and none of the pairs is swapped. The rule exists for the swapped pair and the accidental
rename, and a corpus of working libraries contains neither.

- Rule: `rules/param-names.grit`
- Config: `/tmp/b13/fp/cfg/biome.json`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b13/fp/cfg/biome.json <counted files>`, run from each repository root
- Biome version: 2.6.10
- Driver: `/tmp/b13/fp/measure.py`, raw records `/tmp/b13/fp/rows.json`

The config is the only Biome config in play. It sets `root: true`, loads the rule by absolute path, and turns every
non-plugin rule off, so a diagnostic with `category: "plugin"` is a hit and nothing else is:

```json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/param-names.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

## Method

Each repository was cloned into `/tmp/b12/fp/corpus/<name>` and linted from its own root with the invocation above.
Counted files carry the extensions `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx` and sit outside
`node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`. The counted file list is passed to
Biome as arguments, so the exclusion applies to the hits and to the denominator at once. Lines are `bytes.splitlines()`
per file, so a trailing newline does not add an empty line to the denominator. Hits per 1,000 lines divide the hit count
by the counted lines of the same scope.

The harness was checked before it was trusted: the same config over the package's own source reports 3 hits, all of them
in the positive fixture of this rule and all of them on the intended lines, so a zero on a repository is a zero the rule
produced, not a plugin that failed to load. Biome resolves diagnostic paths against the directory of the config file, so
the raw records carry a `../../` prefix; the tables below drop it. Parse errors and `fs/io` diagnostics were recorded
separately and are not hits.

## Declared corpus: five pinned repositories

| Repository | Tag | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `unjs/ofetch` | `v1.5.1` | `d61b2fc` | 19 | 1,461 | 0 | 0 | 0 |
| `http-party/node-http-server` | `v14.1.1` | `af0ac3e` | 52 | 3,937 | 0 | 0 | 0 |
| `cure53/DOMPurify` | `3.5.1` | `64db587` | 38 | 26,471 | 0 | 0 | 0 |
| `ladjs/supertest` | `v7.3.2` | `aff97e7` | 11 | 4,570 | 0 | 0 | 0 |
| `expressjs/express` | `4.21.2` | `1faf228` | 152 | 23,474 | 0 | 0 | 0 |
| **Total** | | | **272** | **59,913** | **0** | **0** | **0** |

The TypeScript ESM library, the Node CLI and the browser utility were mandatory slots for this rule, because hand-rolled
promise wrappers are most likely where a project already writes its own async plumbing. All three report nothing.

DOMPurify builds a bundle, and the bundle carries a `new Promise` from a vendored regenerator helper with minified
`(o, u)` parameters. Linting the whole tree instead of the counted file list reports 4 hits in `dist/purify.cjs.js`,
`dist/purify.es.mjs`, `dist/purify.js` and `dist/purify.min.js`. They are one helper compiled four times, they are
generated output, and they are outside the counted scope; the declaration above excludes them explicitly.

## Supplementary corpus: eleven repositories

Eleven further repositories were measured to find the class this rule reports on, since the declared five report nothing:

| Repository | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- |
| `ractivejs/ractive` | `ea195e1` | 391 | 75,575 | 7 | 0.09 | 4 |
| `gulpjs/gulp`, `johnny-five`, `snap.svg`, `madge`, `cash`, `cannon.js`, `jail`, `taskjs`, `transparency`, `jasmine-node` | pinned in `/tmp/b13/fp/rows.json` | 1,057 | 230,798 | 0 | 0 | 0 |
| **Total** | | **1,448** | **306,373** | **7** | **0.02** | **4** |

## Ten classified hits

The seven measured hits and the three positive-fixture hits are hand-classified below. None of the seven is a defect: the
pairs are consistent with the surrounding code and every one of them settles and rejects in the right order.

| Hit | Pair | Classification |
| --- | --- | --- |
| `ractive/lib/util.js:46` | `(ok, fail)` | false positive: the file's own naming convention for a stream-reading helper; `ok` settles, `fail` rejects |
| `ractive/lib/util.js:59` | `(done, fail)` | false positive: same convention in the series helper next door; `done` settles |
| `ractive/sandbox/playground/index.js:2284` | `function (done, fail)` | false positive, and a copy of the hit above: the playground bundles the same helper, so one convention is reported twice |
| `ractive/src/polyfills/Promise.js:42` | `(fulfill, reject)` | false positive: a Promises/A+ polyfill using the specification's own vocabulary for the settling callback |
| `ractive/src/polyfills/Promise.js:85` | `(fulfill, reject)` | false positive: `Promise.all` in the same polyfill, same vocabulary |
| `ractive/src/polyfills/Promise.js:116` | `(fulfill, reject)` | false positive: `Promise.race` in the same polyfill, same vocabulary |
| `ractive/src/polyfills/Promise.js:145` | `(fulfill, reject)` | false positive: `Promise.reject` in the same polyfill, same vocabulary |
| `test/fixtures/param-names/positive.js:2` | `(ok, fail)` | true positive: the positive control of this rule |
| `test/fixtures/param-names/positive.js:6` | `(res, rej)` | true positive: the positive control of this rule |
| `test/fixtures/param-names/positive.js:10` | `(reject, resolve)` | true positive: the swapped pair, which inverts the outcome while reading correctly |

The three true positives are the shapes the issue names, and the swapped pair is the one the rule exists for. The seven
false positives share one cause, a project that names its executors after its own vocabulary instead of the ecosystem's,
which is why the rule is `info`: a project that never wants these diagnostics can leave the rule out of its manifest, and
a project that enables it never fails a build on one.

## What the rule stays silent on

The out-of-scope shapes were measured in the probe matrix and are pinned as negative fixtures, so a zero on the corpus is
not a zero on the interesting shapes:

| Shape | Hits on the probe files |
| --- | --- |
| `new Promise((resolve) => ...)` | 0 |
| `new Promise(executor)` | 0 |
| `new Promise(function executor(resolve, reject) { ... })` | 0 |
| `new Promise((resolve, reject, extra) => ...)` | 0 |
| `new Promise((...args) => ...)` | 0 |
| `new Promise(({ ok, fail }) => ...)` | 0 |
| `new Promise(async (resolve, reject) => ...)` | 0 |
| `Promise.withResolvers()` | 0 |

The probe files also carry two shapes that do report and sit outside the corpus convention: an annotated
`(ok: T, fail: U)` pair and a `new Promise<void>((ok, fail) => ...)` call with a type argument. Both are covered by the
fixtures and both keep the rule inside its stated scope.
