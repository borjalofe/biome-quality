# noUrlInSearchParams: false-positive budget

Measured against the corpus pinned in `evidence/corpus.md`: five declared repositories, the sixteen supplementary trees
from the previous measurements in this milestone, and this package's own source.

```console
$ cat /tmp/b20/fp/cfg/biome.json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-url-in-search-params.grit"],
  "linter": { "rules": { "preset": "none" } }
}

$ python3 /tmp/b20/fp/measure.py ofetch http-server DOMPurify supertest debug \
    cannon.js cash express gulp hostile jail jasmine-node johnny-five madge pkg \
    ractive remarkable sanity snap.svg taskjs transparency
```

The harness counts `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx`, skipping `node_modules`, `.git`,
`dist`, `build`, `coverage`, `.next`, `vendor` and `out`, and reads every file into one `biome lint --reporter=json`
call per repository. The harness itself was sanity-checked on the positive fixture with the same config: 5 infos, exit 0.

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
| johnny-five | 512 | 84,424 | 0 | 0 | 0.00 |
| madge | 110 | 2,274 | 0 | 0 | 0.00 |
| pkg | 0 | 0 | 0 | 0 | 0.00 |
| ractive | 391 | 75,575 | 0 | 0 | 0.00 |
| remarkable | 83 | 8,919 | 0 | 0 | 0.00 |
| sanity | 2 | 44 | 0 | 0 | 0.00 |
| snap.svg | 54 | 31,611 | 0 | 0 | 0.00 |
| taskjs | 21 | 22,152 | 0 | 0 | 0.00 |
| transparency | 59 | 13,514 | 0 | 0 | 0.00 |
| **Total** | **1,695** | **338,867** | **0** | **0** | **0.00** |

Overall, declared and supplementary together: **1,822 files, 376,380 lines, 0 hits.**

## This package's own source

66 files, 2,139 lines, **5 hits**, all five inside `test/fixtures/no-url-in-search-params/positive.js`, which exists to
be reported on. The rule file, the helpers, the suites and the corpus harnesses hold none.

Total including this package: **1,888 files, 378,519 lines, 5 hits, all on the positive fixture.**

## The classified hits

The corpus supplies none, so the ten hits the issue asks to classify cannot come from it. Rather than invent them, the
shapes the issue names were measured directly, on `/tmp/b20/classes/shapes.js` linted with the same corpus config:

| Shape | Reported | Classification |
| --- | --- | --- |
| `new URLSearchParams("https://example.com/?page=2")` | yes | true positive, the defect the rule exists for |
| `new URLSearchParams("next=https://example.com/?a=1")` | **no** | the issue predicts a false positive; the anchored spelling keeps it silent |
| `new URLSearchParams("redirect=ws://host/x")` | **no** | the same: a scheme inside a query value does not start the text |
| `new URLSearchParams("page=2&sort=asc")` | no | correct argument, silent |
| `new URLSearchParams("//example.com/?a=1")` | no | scheme-relative, no scheme token, silent |
| `new URLSearchParams("HTTPS://example.com/?a=1")` | yes | true positive, an uppercase scheme is still a scheme |
| `new URLSearchParams(BASE)` on `const BASE = "https://example.com/"` | no | declared false negative, a binding has no literal to test |
| `new URLSearchParams(new URL("https://example.com/?a=1"))` | no | out of scope, a different argument node |
| ``new URLSearchParams(`http://x/${1}`)`` | yes | true positive, though the issue lists substitution templates as out of scope |
| ``new URLSearchParams(`https://example.com/?a=1`<newline>`&b=2`)`` | no | a multi-line template, a boundary of the spelling |
| `new URLSearchParams()` | no | no argument, nothing to parse |
| `new URLSearchParams("file:///tmp/x?a=1")` | yes | true positive, a non-http scheme |

Three deviations from the issue's expectations, all in the rule's favour or already known:

1. Both named false positives stay silent. The issue expects `next=https://...` and `redirect=ws://host/x` to be reported
   and to count against the budget; the regex anchors at the opening quote, so a scheme that appears after a `=` at the
   start of the text does not match. The budget is therefore empty rather than carrying those two.
2. A template literal with a substitution that starts with a scheme is reported. The issue lists it as out of scope. It is
   the same defect with the same rewrite, so reporting it is the better behaviour; the docs page says so instead of
   claiming silence.
3. A multi-line template that starts with a scheme is not reported, because `.` does not cross a newline. That is a
   boundary of the spelling, recorded in the probe.

## Parse errors

`http-server` 1, `jasmine-node` 4, `madge` 18, `snap.svg` 3, `supertest` 5; `pkg` yields no lintable file at all, which is
why its row is empty. The counts match the previous measurements in this milestone, so the difference is the corpus, not
the rule.

## Decision

The rule ships at `info`, the severity the issue specifies.

- Declared corpus: 0 hits in 37,513 lines.
- Whole corpus: 0 hits in 376,380 lines, and 5 in 378,519 including this package, all on the fixture built to report.
- No threshold is approached, so no exclusion and no downgrade applies, and the shipped severity was already the lowest.
- Neither of the two false positives the issue predicts occurs with the shipped spelling, and the two shapes that do
  report outside the fixture are true positives.

The honest reading of a zero is that this corpus never hands a URL literal to `URLSearchParams`. The rule is therefore
untested by noise here, and the value it adds is the case it will catch in a consumer's code rather than a reduction of
noise in these trees.
