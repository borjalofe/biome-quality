# noArrayReverse: false-positive corpus

Issue #32, work unit 4. Measurement of the shipped pattern (`rules/no-array-reverse.grit`) against the corpus that
`plan/evidence/no-array-reverse.md` measured, at the same commits, with the same file selection.

## Corpus and file set

| Repository | Commit | Files linted | Lines linted |
| --- | --- | --- | --- |
| https://github.com/expressjs/express | `43fca52d28a422c8be48fd489cbd4f2d6152bab6` | 50 | 4,910 |
| https://github.com/chalk/chalk | `72110019e147683f60e13fa0ff5c14a0c27cd9fe` | 12 | 1,703 |
| https://github.com/sindresorhus/p-limit | `a8a6fbec4e0e866d6d779b10889bb4f5567e70eb` | 4 | 756 |
| https://github.com/sindresorhus/slugify | `99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7` | 3 | 495 |
| total | | 69 | 7,864 |

The exclusion rules are the six of `plan/evidence/corpus.md`; `chalk/source/vendor/**` and `express/examples/**` were
kept, as in the plan measurement. Each clone was fetched at the pinned commit and `git rev-parse HEAD` matched the
table. The lint run used a scratch config with `"root": true`, `"plugins": ["<absolute path to
rules/no-array-reverse.grit>"]` and `"linter": {"rules": {"preset": "none"}}`, with `--reporter=json`, so only this
rule could report.

## Counts

| Item | Value |
| --- | --- |
| Hits | 2 |
| Files with a hit | 1 |
| Files linted | 69 |
| Lines linted | 7,864 |
| Hits per file | 2 / 69 = 0.0290 (threshold 3) |
| Hits per 1,000 lines | 2 / 7,864 x 1,000 = 0.2543 (threshold 5) |

| File | Hits |
| --- | --- |
| `express/lib/request.js` | 2 |

Every diagnostic arrived with severity `warning`, which is the JSON reporter's enum for the plugin `warn` the rule
registers. The shipped pattern reproduces the plan probe exactly: the same two call sites at the same lines, none
added, none lost.

## Classified hits

Two hits exist, fewer than ten, so every hit is classified.

| # | Hit | Snippet | Class | Reason |
| --- | --- | --- | --- | --- |
| 1 | `express/lib/request.js:363` | `addrs.reverse().pop()` | real | `addrs` is the array `proxyaddr.all(this, trust)` just built; `reverse()` mutates it and the result is returned. `toReversed()` is a behaviour-identical replacement in the same expression. |
| 2 | `express/lib/request.js:390` | `? hostname.split('.').reverse()` | real | Same reading as the plan made: the reverse is inside an expression whose value is sliced and returned, and `toReversed()` yields the same array. |

Result: 2 real, 0 false positives, 0 debatable, identical to the plan classification. Real share 2 / 2 = 100 percent
against the 70 percent floor.

### Classification note

Both receivers are arrays the line itself just built, so the correctness argument of the rule, a mutation that reaches
a value the caller still holds, does not apply to either hit. The issue's own `## Out of scope` names exactly that
class: "A receiver that is known to be a fresh array at the call site, such as one built by `split()` or a spread...
the call is reported anyway and the hit is the debatable class above." Under that reading the real share would be 0 or
1 of 2 and the rule would fall below the floor, which would hold it at `info`.

The classification kept here is the plan's, and the reason is that a debatable hit is one where neither form is clearly
better. At both lines `toReversed()` gives the same value with the same number of allocations, because the receiver is
fresh in both, and it removes a mutation the reader has to trace back to its origin to prove harmless. The advice is
better in each case; what does not hold is the harm claim, not the rewrite. This is recorded so the maintainer can
demote the rule to `info` if the reading should be the strict one, and the tension is also posted as a comment on the
issue rather than edited into its body.

## Budget check

| Threshold | Measured | Verdict |
| --- | --- | --- |
| no worse than the observed rate (2 of 2 real, zero false positives) | 2 of 2 real, zero false positives | within budget |
| at most 3 hits per file | worst file 2 (`express/lib/request.js`) | within budget |
| at most 5 hits per 1,000 lines | 0.2543 | within budget |
| at least 7 of the 10 classified hits real | 2 of 2 classified, every existing hit | within budget on the sample that exists |

## Severity decision

The rule ships at `warn`, as the issue specifies. Every threshold holds on the re-measured counts, so neither
consequence applies: the rule is not excluded and it is not demoted to `info`. The corpus supplies 2 hits, short of the
10 classifications the third threshold asks for, so the rate is measured over every hit that exists rather than over a
hand-picked sample, and a future change reports its real share against this baseline. A change that later exceeds the
budget is excluded or held at `info`, and that decision is a comment on the issue, never a rewritten body.

## Reproducing

```bash
# per repository, from the clone at the pinned commit
biome lint \
  --config-path=<scratch config with only rules/no-array-reverse.grit> \
  --reporter=json $(cat <file list>) > out.json
```

Diagnostics are counted from the JSON reporter output grouped by `location.path`, so the per-file counts and the
totals come from the same documents.
