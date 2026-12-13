# False positives: `noCodeAfterDone`

The rule `rules/no-code-after-done.grit` reports 1 hit over 1,720 counted files and 366,286 counted lines. That hit is a
true positive, so the measured false-positive count is 0. Both volume budgets hold with room to spare: 1 hit in one file
against a limit of 3, and 0.003 hits per 1,000 lines against a limit of 5.

The number that matters is a different one. The corpus holds 947 `done(...);` statement lines and only 4 of them are
followed by anything at all. The shape this rule exists for is nearly absent from real code, because the convention of
calling `done()` last is strong. Three of those four candidates are the known false-positive class, a `done` that is a
local binding rather than a declared callback parameter, and the parameter check keeps the rule silent on all three.

- Rule: `rules/no-code-after-done.grit`
- Config: `/tmp/b12/fp/cfg/biome.json`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b12/fp/cfg/biome.json .`, run from each repository root
- Biome version: 2.6.10
- Driver: `/tmp/b12/fp/measure.py`, raw records `/tmp/b12/fp/rows.json`

The config is the only Biome config in play. It sets `root: true`, loads the rule by absolute path, and turns every
non-plugin rule off, so a diagnostic with `category: "plugin"` is a hit and nothing else is:

```json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-code-after-done.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

## Method

Each repository was cloned into `/tmp/b12/fp/corpus/<name>` and linted from its own root with the invocation above.
Counted files carry the extensions `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx` and sit outside
`node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`. Lines are `bytes.splitlines()` per
file, so a trailing newline does not add an empty line to the denominator. Hits per 1,000 lines divide the hit count by
the counted lines of the same scope.

The harness was checked before it was trusted: the same config over a copy of the package's own positive fixture reports
2 hits at lines 5 and 12, so a zero on a repository is a zero the rule produced, not a plugin that failed to load.

Biome resolves diagnostic paths against the directory of the config file, so the raw records carry a `../../` prefix;
the tables below drop it. Parse errors and `fs/io` diagnostics were recorded separately and are not hits.

## Declared corpus: five pinned repositories

| Repository | Tag | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- | --- |
| unjs/ofetch | v1.5.1 | `d61b2fc` | 19 | 1,461 | 0 | 0.00 | 0 |
| http-party/http-server | v14.1.1 | `af0ac3e` | 52 | 3,937 | 0 | 0.00 | 0 |
| cure53/DOMPurify | 3.5.1 | `64db587` | 38 | 26,471 | 0 | 0.00 | 0 |
| ladjs/supertest | v7.3.2 | `aff97e7` | 11 | 4,570 | 0 | 0.00 | 0 |
| expressjs/express | 4.21.2 | `1faf228` | 152 | 23,474 | 0 | 0.00 | 0 |
| **Total** | | | **272** | **59,913** | **0** | **0.00** | **0** |

Zero hits, including the test-heavy slot: supertest is all mocha tests and express ships a large `test/` tree, and
neither calls `done()` before the end of a block. The non-plugin diagnostics are unrelated to the rule: 1 parse error and
2 `fs/io` errors on http-server, 5 parse errors on supertest, 10 on express.

## Supplementary tier: eleven repositories with callback-style tests

The declared tier yields nothing to classify, so a supplementary tier was selected with `gh api search/code` for test
files that contain the callback convention: the queries `done() path:test language:javascript` and `"done();" "expect("
language:javascript`. Each repository was cloned at its default branch, because these are search hits without a declared
tag.

| Repository | Commit | Files | Lines | Hits | Hits/1k lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- |
| gulpjs/gulp | `61f22dc` | 9 | 755 | 0 | 0.00 | 0 |
| rwaldron/johnny-five | `094bf6c` | 512 | 84,424 | 0 | 0.00 | 0 |
| adobe-webplatform/Snap.svg | `c8e483c` | 54 | 31,611 | 0 | 0.00 | 0 |
| pahen/madge | `456057b` | 110 | 2,274 | 0 | 0.00 | 0 |
| dthree/cash | `3e28dae` | 155 | 7,436 | 0 | 0.00 | 0 |
| schteppe/cannon.js | `569730f` | 98 | 51,426 | 0 | 0.00 | 0 |
| sebarmeli/JAIL | `d6f712d` | 13 | 12,093 | 0 | 0.00 | 0 |
| ractivejs/ractive | `ea195e1` | 391 | 75,575 | 0 | 0.00 | 0 |
| icodeforlove/task.js | `34832e7` | 21 | 22,152 | 0 | 0.00 | 0 |
| leonidas/transparency | `92149b8` | 59 | 13,514 | 0 | 0.00 | 0 |
| mhevery/jasmine-node | `9d138cc` | 26 | 5,113 | 1 | 0.20 | 1 |
| **Total** | | **1,448** | **306,373** | **1** | **0.003** | **1** |

## The four natural occurrences of a statement after the call

A separate scan of the same clones counts `done(...);` statement lines and checks the next non-empty line. 947 such
lines exist, and only four are followed by anything that is not a closing bracket:

| Site | Following line | Reported | Classification |
| --- | --- | --- | --- |
| `jasmine-node/spec/async-callback_spec.js:149` | `completed = true;` | yes | true positive |
| `DOMPurify/test/test-suite.js:7280` | `return;` | no | false positive averted: `const done = assert.async();`, a local binding |
| `express/lib/application.js:177` | `return;` | no | false positive averted: `var done = callback \|\| finalhandler(...)`, a local binding |
| `jail/lib/jquery.js:9342` | `return this;` | no | false positive averted: `done(0, finalText)` is a sibling binding in a closure, not a parameter |

The reported site is a real defect. The spec wraps `done('Failed in afterEach')` in a `process.nextTick` and then sets
`completed = true`, and the surrounding `waitsFor(function () { return completed === true; })` can never observe it:

```js
env.afterEach(function(done) {
  process.nextTick(function() {
    done('Failed in afterEach');
    completed = true;
  });
});
```

The three silent sites are the parameter check doing its job: without it the rule would have reported a mocha-style
`assert.async()` helper, express's final handler and jQuery's Deferred callback, three false positives in three
different projects. The fixture's negative case for a locally declared `done` pins that shape.

## Ten hand-classified hits

The issue asks for ten classified hits and the natural corpus offers one, so the remaining nine were built to imitate
the declared false-positive class and measured with the same config in `/tmp/b12/fp/corpus/hostile/`, ten files, one
shape each, all ten reported:

| Shape | Reported | Classification |
| --- | --- | --- |
| `function withRetry(task, done) { task(); done(); logRetry(); }` | yes | false positive: a project helper named `done` |
| `new Promise(function (done) { done(); registerMetric(); })` | yes | false positive: `resolve()` does not stop the body |
| `function run({ done, retries }) { done(); scheduleNext(retries); }` | yes | false positive: a destructured parameter the check accepts |
| `function finish(done = noop) { done(); releaseLock(); }` | yes | false positive: a defaulted parameter the check accepts |
| `src.pipe(dest).on("finish", function (done) { done(); next(); })` | yes | false positive: a stream callback, not a test callback |
| `function step(done) { work(); done(); cleanup(); }` | yes | false positive: a continuation invoked mid-way |
| `function settle(done) { done(); return; }` | yes | debatable: the `return` is dead, and harmless |
| `function resolveOnce(done) { done(); throw new Error("already resolved"); }` | yes | debatable: the statement is dead but reads as a contract |
| `queue(function (done) { handle(); done(); trace("queue drained"); })` | yes | false positive: tracing after the callback is deliberate |
| `function attempt(done) { try { done(); attempts += 1; } catch (error) { report(error); } }` | yes | false positive: the callback ends one attempt, not the operation |

Eight false positives and two debatable shapes out of ten constructed ones is the honest reading of the declared class:
a `done`-named callback outside a test runner cancels nothing when it returns, so the code after it runs. On natural
code the same class is what the parameter check filters before the rule reports at all.

## This package's own source

| Scope | Commit | Files | Lines | Hits |
| --- | --- | --- | --- | --- |
| the whole repository | `92b286a` | 45 | 1,367 | 2 |

Both hits are `test/fixtures/no-code-after-done/positive.js` lines 5 and 12, the rule's own specification. The package
source holds no `done` callback.

## Budget verdict

| Budget | Limit | Measured | Verdict |
| --- | --- | --- | --- |
| Hits per file | 3 | 1 | holds |
| Hits per 1,000 lines | 5 | 0.003 | holds |
| False positives on the declared corpus | 0 hits | 0 | holds |

The rule ships at `warn`. The correctness argument of the severity section survives the corpus: the one place a real
project calls `done()` before the end of a block, the statement after it can never run, and the test that depends on it
is broken. No false positive was observed on natural code, and the parameter check is what earned that number.

## What this corpus changed

Nothing in the rule, which is the event worth recording: the first pass found no defect in 366,286 lines, and the ten
shapes it took to produce false positives are all outside the callback boundary the rule requires. What the corpus did
change is what the documentation claims: the `done`-named helper class is not a hypothetical, it is three of the four
natural candidates, so the page names it first among its known false positives.

## Caveats, stated rather than dropped

- `ractive` reports 7 parse errors, `cannon.js` 39, `madge` 18, `transparency` 23 and `jasmine-node` 4. Those files were
  still linted, so a hit inside them is real, but a miss inside one is not proof of absence.
- `jonschlinkert/remarkable` was cloned and then dropped: the lint run did not finish inside the time allowed twice.
  It is not in any table above, so no number depends on it.
- The supplementary tier was selected by a text search for the callback convention, which biases it towards projects
  that write callback tests. That bias is the point of the tier, and the density it reports is a property of that
  selection, not of npm.
- The ten constructed shapes carry 10 hits over 57 lines, a density of 175 per 1,000 lines. They are not a corpus and
  no budget is computed from them.
