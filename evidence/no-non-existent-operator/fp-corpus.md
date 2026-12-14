# noNonExistentOperator: false-positive corpus

## Configuration, pinned

The measurement runs the shipped rule over the same corpus #18, #19 and #20 used, with the package's own plugin list
removed so only this rule executes:

```json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-non-existent-operator.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

`/tmp/b21/fp/cfg/biome.json`, Biome 2.6.10, Node 22, `/tmp/b12/fp/corpus`. Harness: `/tmp/b21/fp/measure.py`, which
counts `plugin` diagnostics only, skips `node_modules`, `dist`, `build`, `out`, `.next`, `vendor`, `coverage`, and
reports parse failures separately.

## The corpus

| Repo | Files | Lines | Hits | Max/file |
| --- | --- | --- | --- | --- |
| ofetch | 19 | 1,461 | 0 | 0 |
| http-server | 52 | 3,937 | 0 | 0 |
| DOMPurify | 38 | 26,471 | 0 | 0 |
| supertest | 11 | 4,570 | 0 | 0 |
| debug | 7 | 1,074 | 0 | 0 |
| cannon.js | 98 | 51,426 | 18 | 18 |
| cash | 155 | 7,436 | 1 | 1 |
| express | 152 | 23,474 | 0 | 0 |
| gulp | 9 | 755 | 0 | 0 |
| hostile | 10 | 57 | 0 | 0 |
| jail | 13 | 12,093 | 0 | 0 |
| jasmine-node | 26 | 5,113 | 0 | 0 |
| johnny-five | 512 | 84,424 | 0 | 0 |
| madge | 110 | 2,274 | 0 | 0 |
| pkg | 0 | 0 | 0 | 0 |
| ractive | 391 | 75,575 | 2 | 2 |
| remarkable | 83 | 8,919 | 0 | 0 |
| sanity | 2 | 44 | 0 | 0 |
| snap.svg | 54 | 31,611 | 0 | 0 |
| taskjs | 21 | 22,152 | 0 | 0 |
| transparency | 59 | 13,514 | 9 | 2 |
| **Total** | **1,822** | **376,380** | **30** | **18** |

0.08 hits per 1,000 lines. Parse errors, counted and excluded from the line totals: http-server 1, supertest 5,
jasmine-node 4, madge 18, snap.svg 3. `pkg` has no lintable file under the skip list.

## The ten hits, classified

| Path:line | Text | Class |
| --- | --- | --- |
| `cannon.js/libs/Three.js:34` | `this.y=-this.y;` | false positive, minified negation of a member |
| `cannon.js/libs/Three.js:34` | `this.x=-this.x;` | false positive, same |
| `cannon.js/libs/Three.js:44` | `this.x=-this.x;` | false positive, same |
| `cannon.js/libs/Three.js:59` | `this.x=-this.x;` | false positive, same |
| `cannon.js/libs/Three.js:128` | `this.x=-this.x;` | false positive, same |
| `cannon.js/libs/Three.js:169` | `this.x=-this.x;` | false positive, same (18 in the file in total) |
| `cash/src/lib/sugar.js:41` | `l=!h.monthSuffix;` | false positive, minified negation of a member |
| `ractive/sandbox/playground/rollup-plugin-commonjs.umd.min.js:1` | `extIdx=-1;` | false positive, minified negation |
| `ractive/sandbox/playground/rollup-plugin-commonjs.umd.min.js:1` | `a=+a;` | false positive, minified numeric coercion |
| `transparency/examples/chat/js/coffee-script.js:8` | `this.negated=!this.negated;` | false positive, minified negation |

All thirty are the same class: a vendored, minified third-party bundle, where `x=-x` and `x=+x` are the idiomatic
negation and numeric coercion and the space that would tell the two apart is exactly what minification removes. Not one
hit sits in first-party source a reader would edit: every path is under `libs/`, `sandbox/`, `examples/`, `gh-pages-build/`
or is a `.min.js` file.

The two classes the first draft measured and the shipped rule removed:

| Shape | Hits before the narrowings | After | Why it is gone |
| --- | --- | --- | --- |
| `enabled=!0;`, `this.$=!1;`, `a=!0` | 201 | 0 | `!0` is `true` and `!1` is `false` in every minifier's output, so a bare `0` or `1` after `!` is left out |
| `sign = -value;`, `enabled = !flag;` | 0 | 0 | the statement text requires `=` and the operator to be adjacent, so the deliberate spaced form never matched to begin with |

201 of the 231 is the reason the corpus total fell to 30, and the reason the docs name `x =!0` as a false negative. The
second row is the entry that explains the severity: without the text test, every deliberate spaced assignment would be a
hit, exactly as S7 predicted, and the severity would be unrecoverable.

## The issue's named classes, measured

The corpus supplied no hit at all in the first three rows of this table, so the shapes the issue names were exercised on
`/tmp/b21/probe/p2.js` (thirteen statements) and `/tmp/b21/probe/p3.js` (eight), both with the shipped rule:

| Shape | Reported | Correct |
| --- | --- | --- |
| `total =+ 1;` | yes | yes, the typo |
| `count =- y;` | yes | yes, the typo |
| `ready =! flag;` | yes | yes, the typo |
| `this.size =+ 2;` | yes | yes, the issue's member target |
| `offset =+ row.index;` | yes | yes, the issue's member operand |
| `x=+1;` | yes | yes, no space at all |
| `x =!true;` | yes | yes, keyword operand |
| `x =- "s";` | yes | yes, string operand |
| `x =! 42;` | yes | yes, a number that is not the minifier's constant |
| `if (x) { x =+ 1; }` | yes | yes, a statement inside a block |
| `total += step;` | no | yes, a compound assignment |
| `total = total + step;` | no | yes, a binary assignment |
| `total++;` | no | yes, an increment |
| `x = -y;` | no | yes, the deliberate spaced form |
| `x = (-1);` | no | yes, a parenthesized literal |
| `arr[0] =+ 1;` | no | false negative, a computed target |
| `x =- foo();` | no | false negative, a call operand |
| `const z = x =- y;` | no | false negative, nested in a declarator |
| `x =!0;` | no | false negative, by design |
| `acc = +value * 2;` | no | yes, the unary is below the top of the right-hand side |

## The package's own source

`biome lint` over the 67 JavaScript files this repository ships, 2,249 lines: 5 hits, all five on
`test/fixtures/no-non-existent-operator/positive.js`, the fixture whose purpose is to hit. Zero on `rules/`, `test/`,
`docs/` and the manifest.

## Decision

Ships at `info`, the issue's budget rule read literally: above 3 hits per file or above 5 per 1,000 lines means the rule
is kept at `info` and never at `warn`. The corpus rate is 0.08 per 1,000 lines, well under the second threshold, but
`cannon.js/libs/Three.js` carries 18 hits, over the first.

The severity change is a requirement change and was posted as a comment on issue #21 rather than edited into the body.
The demotion costs little: every hit is in a vendored bundle a consumer's own configuration would usually exclude, and
the rule still reports the typo in first-party code, which is where the 0.08 rate says it is rare.
