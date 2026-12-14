# False-positive corpus: noSameArgumentAssert

`rules/no-same-argument-assert.grit` measured against third-party JavaScript, with the hits classified by hand.
Biome 2.6.10, the version pinned in `devDependencies`.

## Configuration

`/tmp/b24/fp/cfg/biome.json`, a root config naming the rule by absolute path so the measurement never depends on the
package being installed:

```json
{
  "$schema": "/home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/configuration_schema.json",
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-same-argument-assert.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

The driver counts `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx` files, skipping `node_modules`,
`.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`, and lints each repository in one `biome lint
--reporter=json` call from inside it. A repository whose exit code is 1 only because of `parse` diagnostics is counted
as measured: the plugin diagnostics are counted separately by category.

## Shipped rule

The shipped rule is the one in `rules/no-same-argument-assert.grit`: one `or` with the two-argument form and the
three-argument form, the method name selected by a full-match regex, the message position constrained to a string or a
template.

## Round one: the declared corpus

Twenty-one repositories, the same set used for the preceding rules of this milestone:

| Metric | Value |
| --- | --- |
| Repositories | 21 |
| Files | 1,822 |
| Lines | 376,380 |
| Hits | 0 |
| Hits per 1,000 lines | 0.0 |
| Maximum hits in one file | 0 |

Repositories: DOMPurify, cannon.js, cash, debug, express, gulp, hostile, http-server, jail, jasmine-node, johnny-five,
madge, ofetch, pkg, ractive, remarkable, sanity, snap.svg, supertest, taskjs, transparency.

A zero here is not a clean bill of health on its own: `assert.equal(a, a)` is a defect, so a corpus of healthy
projects is expected to hold few of them. What the zero establishes is that the rule does not fire on the ordinary
shapes an assertion takes in those 376,380 lines, which are the shapes a false positive would come from.

## Round two: a code-search supplement

Because the declared corpus produced nothing to classify, four repositories were added from GitHub code search on the
exact text the rule reports, so that real hits exist to inspect:

| Repository | Files | Lines | Hits | Hits per 1,000 lines | Max per file | Exit |
| --- | --- | --- | --- | --- | --- | --- |
| `barurb1996/testlint` | 52 | 2,242 | 1 | 0.45 | 1 | 1, parse only |
| `WagonOfDoubt/kotoba.js` | 108 | 19,778 | 3 | 0.15 | 3 | 0 |
| `CoinSpace/tronlib` | 7 | 505 | 0 | 0.0 | 0 | 0 |
| `Murillo-Mb12/CofreKey_Prototipo` | 12 | 2,632 | 0 | 0.0 | 0 | 0 |
| `engelyu/nycucourse-extension` | 78 | 10,595 | 0 | 0.0 | 0 | 1, parse only |
| Total | 257 | 35,752 | 4 | 0.11 | 3 | |

Clones were `--depth 1` of the default branch, taken for this measurement and never committed.

## The four hits

| Hit | Text | Classification | Reasoning |
| --- | --- | --- | --- |
| `barurb1996/testlint/fixtures/tautological-assertion/bad.ts:26` | `assert.strictEqual(value, value);` | True positive | The line sits in a test named `assert same` inside a fixture directory of a rule with this exact concept. The file exists to be reported, and it is. |
| `WagonOfDoubt/kotoba.js/frontend/test/test.js:238` | `assert.deepEqual(data, data);` | True positive | The block builds `data` and `result`, asserts `assignDeep(data, payload) === result`, then asserts `data` against itself. The intended third assertion is `data` against `result`, so the in-place mutation check can never fail. |
| `WagonOfDoubt/kotoba.js/frontend/test/test.js:272` | `assert.deepEqual(data, data);` | True positive | Same block in `should override values`: same missing expected operand, same vacuous assertion. |
| `WagonOfDoubt/kotoba.js/frontend/test/test.js:298` | `assert.deepEqual(data, data);` | True positive | Same block in `should handle nested arrays`: same defect. |

No false positive was found in either round. The one class of false positive the page documents honestly, a getter
whose two reads differ (`assert.equal(state.next, state.next)` written to prove that two reads agree), did not appear
in 412,132 lines; it stays documented as a known limit rather than a measured cost.

The three `kotoba.js` hits are also the strongest evidence this issue produced for the rule's reason for existing: a
real project wrote the vacuous comparison three times, kept it for years, and its suite read as covering the
in-place mutation behavior it never checked.

## Totals

| Metric | Value |
| --- | --- |
| Repositories | 26 |
| Files | 2,079 |
| Lines | 412,132 |
| Hits | 4 |
| Hits per 1,000 lines | 0.0097 |
| Maximum hits in one file | 3 |
| False positives | 0 |

## Own source

The package's own sources, measured with the same driver: 75 files, 2,466 lines, 5 hits, all on
`test/fixtures/no-same-argument-assert/positive.js`, which exists to be reported. Excluding that fixture the package has
0 hits in 74 files.

## Severity decision

`warn` stays.

- Budget: `plan/02-scope.md` excludes or demotes a rule above 3 hits in one file or above 5 hits per 1,000 lines. The
  measurement is 4 hits in total over 412,132 lines, 0.0097 per 1,000, with a maximum of 3 in one file. Both limits
  hold with room.
- False positives: none in either round, so no class of noise argues for `info`.
- The hits are the defect the rule names, in the arity and shape it names, which is what a warning is for. A project
  that opts into `--error-on-warnings` gets a failing check exactly when a test stopped being a test.
- `info` would leave the defect in place with nothing that ever fails a build, and the reason to ship at all is that
  this defect is silent by construction: the assertion passes, so nothing else will report it.

## Reproduction

```sh
cd /tmp/b24/fp
python3 measure.py DOMPurify cannon.js cash debug express gulp hostile http-server jail jasmine-node \
  johnny-five madge ofetch pkg ractive remarkable sanity snap.svg supertest taskjs transparency
python3 measure_self.py /home/borjalofe/Pro/mygit/biome-quality
```

The supplementary round used the same driver with its root pointed at `/tmp/b24/supp` and the five `--depth 1` clones
named in the table above.
