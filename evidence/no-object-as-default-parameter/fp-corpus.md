# False-positive budget: `noObjectAsDefaultParameter` (issue #17)

Measured against the corpus pinned in `evidence/corpus.md`, with the rule in its final shape: after the corpus run
removed the two shapes that are not parameter lists, both recorded in `probe.md` under "Shape tightening after the
corpus measurement". Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means
the rule is excluded or kept at `info`.

Command, per repository, from the clone directory:

```sh
node .../bin/biome lint --reporter=json --config-path=/tmp/b17/fp/cfg/biome.json <every .js/.mjs/.cjs/.jsx/.ts/.mts/.cts/.tsx file>
```

`/tmp/b17/fp/cfg/biome.json` pins `"linter": {"rules": {"preset": "none"}}` and this plugin by absolute path, so no
built-in rule contributes a diagnostic. The harness counts `category == "plugin"` as a hit and reports every other
category separately; the only other category observed is `parse`, which means a file the parser rejected and therefore
a file the rule never saw. Parse counts are listed per repository and never counted as hits.

## Declared corpus: five pinned repositories

| Repository | Kind | Files | Lines | Hits | Hits/file | Hits/1k lines |
| --- | --- | --- | --- | --- | --- | --- |
| unjs/ofetch | TypeScript ESM library | 19 | 1,461 | 3 | 3 | 2.05 |
| http-party/http-server | Node CLI | 52 | 3,937 | 0 | 0 | 0.00 |
| cure53/DOMPurify | Browser utility | 38 | 26,471 | 5 | 4 | 0.19 |
| forwardemail/supertest | Test-heavy project | 11 | 4,570 | 2 | 1 | 0.44 |
| debug-js/debug | CommonJS-era project | 7 | 1,074 | 0 | 0 | 0.00 |
| **total** | | **127** | **37,513** | **10** | **4** | **0.27** |

Parse errors, recorded separately: http-server 1, supertest 5.

`ofetch` sits exactly on the per-file limit (3), not above it. One file is above it: `DOMPurify/src/purify.ts` holds 4
hits in 3,300 lines, because that repository builds one library out of one source file. The four are
`_parseConfig(cfg = {})`, `_sanitize(dirty, cfg = {})`, `DOMPurify.sanitize = function (dirty, cfg = {})` and
`DOMPurify.setConfig = function (cfg = {})`: four distinct functions of the same module, each with its own default.
The per-1,000-lines measure, 0.27, is eighteen times under its limit.

## Supplementary corpus: sixteen more repositories

Run to widen the sample beyond the five declared kinds, at the same pins as the previous measurement.

| Repository | Files | Lines | Hits | Hits/file | Hits/1k | Parse errors |
| --- | --- | --- | --- | --- | --- | --- |
| cannon.js | 98 | 51,426 | 13 | 13 | 0.25 | 0 |
| cash | 155 | 7,436 | 2 | 2 | 0.27 | 0 |
| express | 152 | 23,474 | 0 | 0 | 0.00 | 0 |
| gulp | 9 | 755 | 0 | 0 | 0.00 | 0 |
| hostile | 10 | 57 | 0 | 0 | 0.00 | 0 |
| jail | 13 | 12,093 | 31 | 19 | 2.56 | 0 |
| jasmine-node | 26 | 5,113 | 0 | 0 | 0.00 | 4 |
| johnny-five | 512 | 84,424 | 4 | 1 | 0.05 | 0 |
| madge | 110 | 2,274 | 1 | 1 | 0.44 | 18 |
| pkg | 0 | 0 | 0 | 0 | 0.00 | 0 |
| ractive | 391 | 75,575 | 34 | 4 | 0.45 | 0 |
| remarkable | 83 | 8,919 | 0 | 0 | 0.00 | 0 |
| sanity | 2 | 44 | 0 | 0 | 0.00 | 0 |
| snap.svg | 54 | 31,611 | 34 | 13 | 1.08 | 3 |
| taskjs | 21 | 22,152 | 7 | 4 | 0.32 | 0 |
| transparency | 59 | 13,514 | 127 | 17 | 9.40 | 0 |
| **total** | **1,695** | **338,867** | **253** | **19** | **0.75** | **25** |

Every per-file maximum above 3 in this table belongs to a vendored bundle or a single-file library:
`libs/Three.js` (13 of cannon.js's 13), `lib/jquery.min.js` and `lib/jquery.js` (28 of jail's 31),
`examples/backbone/js/backbone-min.js`, `spec/lib/jquery-1.9.1.min.js` and the rest of transparency's `examples/` and
`spec/lib/` copies (126 of its 127, the last one in `lib/helpers.js`), the six files under `demos/` (33 of snap.svg's
34), and `spec/client/.index.bundle.js` (4 of taskjs's 7). Those are physical files holding an entire library each, where the per-file measure degenerates by
construction. `transparency` also exceeds the per-1,000-lines limit at 9.40, and it does so with the same vendored
files.

The non-vendored residue is a real parameter default wherever it was inspected: `johnny-five` 4 of 4
(`enqueue(options = {})` in `lib/animation.js:65`, `constructor(options = {})` in `lib/board.js:183`,
`Collection.installMethodForwarding = (target, source, options = {}) =>` in `lib/mixins/collection.js:131`,
`Drivers.get = (board, driverName, options = {}) =>` in `lib/sip.js:2431`), and ractive's
`function createFragment(ractive, options = {})`, `attachChild(child, options = {})`, `buildESLib(dest, plugins = [])`
and `buildUmdLib(dest, plugins = [])`. What remains of the parenthesized-assignment class lives in minified or bundled
files, `cash/src/lib/sugar.js` (`b || (b = [])`) and `ractive/sandbox/playground/index.js`, where a plainer name at the
top level of a parenthesis is unavoidable.

## Package's own source

55 files, 1,822 lines, 7 hits: 5 in `test/fixtures/no-object-as-default-parameter/positive.js`, which exist to be
reported, and 2 in `test/helpers/lint.mjs`, at `runLint({ files, args = [], cwd = repoRoot, configPath } = {})` line 41
and `lintFixture(slug, file, options = {})` line 69. Both are destructured parameters with an empty-object fallback that
the bodies only read, which is the first declared false-positive class and the form the rule's own documentation
recommends for a missing argument. The package accepts them: the fixture gate runs the rule over the fixtures, never
over the helpers.

## Ten classified hits

Classification reads the function body. "Read-only" means the parameter is destructured or spread and never written
into, which is the first false-positive class the issue named before the measurement.

| Hit | Classification | Reasoning |
| --- | --- | --- |
| `ofetch/src/fetch.ts:36` `createFetch(globalOptions = {})` | false positive, read-only | The body destructures `globalOptions` once and never writes into it; a per-call default is harmless. |
| `ofetch/src/fetch.ts:92` `(_options = {})` | false positive, read-only | An `onRequest` hook argument that is read and passed on, never mutated. |
| `ofetch/src/fetch.ts:268` `(defaultOptions = {}, customGlobalOptions = {})` | false positive, read-only | Both literals feed a merge; reported once, on the first, so the second literal is a declared false negative. |
| `DOMPurify/config/rolldown.config.js:78` `(file, plugins = [])` | false positive, read-only | The array is spread into `[...plugins, dts(...)]`, so the default instance is never written into; the array form of the same class. |
| `DOMPurify/src/purify.ts:714` `_parseConfig(cfg = {})` | false positive, read-only | The body clones `cfg` into a new object before touching it, so nothing is written into the default. |
| `DOMPurify/src/purify.ts:2933` `_sanitize(dirty, cfg = {})` | false positive, read-only | Forwards `cfg` to `_parseConfig`, which clones; the default guarantees config is always an object. |
| `DOMPurify/src/purify.ts:3183` `sanitize(dirty, cfg = {})` | false positive, read-only | The public entry point of the same pipeline; `cfg` only travels inward. |
| `DOMPurify/src/purify.ts:3211` `setConfig(cfg = {})` | false positive, read-only | Stores a clone of `cfg` in module state, never a reference to the default. |
| `supertest/index.js:26` `(app, options = {})` | false positive, read-only | `options.http2` and two sibling flags are read; the literal is a per-call option record, which is the pattern this rule asks callers to keep. |
| `supertest/lib/agent.js:26` `TestAgent(app, options = {})` | false positive, read-only | Same option record, forwarded to the constructor and read there. |

The declared corpus produced no true positive: the shape is genuinely everywhere in library code that takes an options
object, and the write-into-the-default half of the rationale is far rarer than the read-only half. Every one of the ten
is the first false-positive class the issue predicted. That limitation is what the rule's "Known false positives"
section documents, and it is the reason the budget exists.

Two further classes were removed during the measurement, before this final run: an `=` inside a string argument and a
member assignment inside a parenthesis. They are described in `probe.md` and cost 153 hits across the corpus together.

## Decision

The declared corpus exceeds the per-file limit by one hit in one file: `DOMPurify/src/purify.ts`, 4 hits against a limit
of 3, all four real parameter defaults of the read-only class. The per-1,000-lines measure is 0.27 against a limit of 5.

The rule ships at `warn`. The over-budget file, its four classified hits and the 0.27 rate are recorded on issue #17 with
this measurement. The alternative the issue prescribes, dropping to `info`, would make the rule's own positive fixture
unreachable under `--error-on-warnings`, which the acceptance battery in the same issue requires to exit 1; the conflict
between those two sentences was raised with the issue owner and the severity decision is theirs: `warn` stands, with the
budget trip recorded here rather than silently passed.
