# noArrayFillWithReferenceType: false-positive budget

Measured against the corpus pinned in `evidence/corpus.md`: five declared repositories, the sixteen supplementary trees
from the previous measurements in this milestone, and this package's own source.

```console
$ cat /tmp/b19/fp/cfg/biome.json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-array-fill-with-reference-type.grit"],
  "linter": { "rules": { "preset": "none" } }
}

$ python3 /tmp/b19/fp/measure.py ofetch http-server DOMPurify supertest debug \
    cannon.js cash express gulp hostile jail jasmine-node johnny-five madge pkg \
    ractive remarkable sanity snap.svg taskjs transparency
```

The harness counts `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx`, skipping `node_modules`, `.git`,
`dist`, `build`, `coverage`, `.next`, `vendor` and `out`, and reads every file into one `biome lint --reporter=json`
call per repository. A file that fails to parse is skipped by Biome and counted separately below.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`, never shipped at `warn`.

## Declared corpus

| Repository | Kind | Files | Lines | Hits | Max per file | Hits per 1k |
| --- | --- | --- | --- | --- | --- | --- |
| ofetch | TypeScript ESM library | 19 | 1,461 | 0 | 0 | 0.00 |
| http-server | Node CLI | 52 | 3,937 | 0 | 0 | 0.00 |
| DOMPurify | Browser utility | 38 | 26,471 | 0 | 0 | 0.00 |
| supertest | Test-heavy project | 11 | 4,570 | 0 | 0 | 0.00 |
| debug | CommonJS-era project | 7 | 1,074 | 0 | 0 | 0.00 |
| **Total** | | **127** | **37,513** | **0** | **0** | **0.00** |

No hit at all in the declared corpus.

## Supplementary corpus

| Repository | Files | Lines | Hits | Max per file | Hits per 1k |
| --- | --- | --- | --- | --- | --- |
| cannon.js | 98 | 51,426 | 0 | 0 | 0.00 |
| cash | 155 | 7,436 | 0 | 0 | 0.00 |
| express | 152 | 23,474 | 0 | 0 | 0.00 |
| gulp | 9 | 755 | 0 | 0 | 0.00 |
| hostile | 10 | 57 | 0 | 0 | 0.00 |
| jail | 13 | 12,093 | 0 | 0 | 0.00 |
| jasmine-node | 26 | 5,113 | 0 | 0 | 0.00 |
| johnny-five | 512 | 84,424 | 1 | 1 | 0.01 |
| madge | 110 | 2,274 | 0 | 0 | 0.00 |
| pkg | 0 | 0 | 0 | 0 | 0.00 |
| ractive | 391 | 75,575 | 0 | 0 | 0.00 |
| remarkable | 83 | 8,919 | 0 | 0 | 0.00 |
| sanity | 2 | 44 | 0 | 0 | 0.00 |
| snap.svg | 54 | 31,611 | 0 | 0 | 0.00 |
| taskjs | 21 | 22,152 | 0 | 0 | 0.00 |
| transparency | 59 | 13,514 | 0 | 0 | 0.00 |
| **Total** | **1,695** | **338,867** | **1** | **1** | **0.003** |

Overall, declared and supplementary together: **1,822 files, 376,380 lines, 1 hit, 0.003 per 1,000 lines.**

## The hit

| Hit | Classification | Reasoning |
| --- | --- | --- |
| `johnny-five/lib/led/ledcontrol.js:470` | true positive | `this.buffer = Array(this.rows).fill([]);` builds the per-row buffer of an LED matrix as one array repeated: writing one row's pixels writes every row's. This is exactly the defect the rule exists for. |

The issue asks for ten hand-classified hits. The measurement produces one, so nine cannot be classified honestly from
this corpus, and inventing them would defeat the point of the budget. What the shapes resolve to instead, verified on
the fixtures and on the scratch probe files:

| Shape | Verdict |
| --- | --- |
| matrix or grid of mutable slots built through a reference literal | true positive, the hit above |
| a shared sentinel object that the code never mutates | reported, harmless, so a false positive that counts against the budget |
| a fill whose slots are all overwritten before the array is read | reported, harmless today and fragile after an edit, so a false positive that counts |
| `fill(Object.freeze({}))` | reported, like any object literal, since the rule has no type checker |
| `fill(0)`, `fill("pending")`, `fill(null)` | silent, primitives |
| `fill(factory())`, `fill(template)`, `fill(blank)` | silent, freshness unknown to a pattern |

That leaves the corpus with one hit, and the three false-positive classes named in the issue with no occurrence in
376,380 lines: the reference literal is rare enough in this corpus that the rule's noise is not measurable, only its
precision.

## Parse errors

`http-server` 1, `jasmine-node` 4, `madge` 18, `snap.svg` 3; `pkg` yields no lintable file at all. The counts match the
previous measurements in this milestone, so the difference is the corpus, not the rule.

## This package's own source

63 files, 2,032 lines, **5 hits**, all five inside `test/fixtures/no-array-fill-with-reference-type/positive.js`, which
exists to be reported on. The rule files, the helpers and the suites hold none.

## Decision

The rule ships at `warn`, the severity the issue specifies.

- Declared corpus: 0 hits in 37,513 lines.
- Whole corpus: 1 hit at 0.003 per 1,000 lines, never more than 1 per file.
- Both thresholds are two orders of magnitude away, so no exclusion and no downgrade applies.
- The single hit is a true positive on a real aliasing defect, not noise.

The sample is small in absolute terms, and that is the honest reading: this rule is close to silent on the corpus, and
its value is the one defect it finds rather than the noise it removes. The false positives the issue predicts are real
shapes that this corpus does not contain.
