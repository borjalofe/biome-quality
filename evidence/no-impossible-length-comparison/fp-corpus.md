# False-positive budget: `noImpossibleLengthComparison` (issue #16)

Measured after the rule landed (`beb706e`), against the corpus pinned in
`evidence/corpus.md`. Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per
1,000 lines means the rule is excluded or kept at `info`. It never ships at `warn`.

Command, per repository, from the clone directory:

```sh
node .../bin/biome lint --reporter=json --config-path=/tmp/b16/fp/cfg/biome.json <every .js/.mjs/.cjs/.jsx/.ts/.mts/.cts/.tsx file>
```

`/tmp/b16/fp/cfg/biome.json` pins `"linter": {"rules": {"preset": "none"}}` and this plugin by absolute path, so
no built-in rule contributes a diagnostic. The harness counts `category == "plugin"` as a hit and reports every
other category separately; the only other category observed is `parse`, which means a file the parser rejected and
therefore a file the rule never saw. Parse counts are listed per repository and are never counted as hits.

## Declared corpus: five pinned repositories

| Repository | Kind | Files | Lines | Hits | Hits/file | Hits/1k lines |
| --- | --- | --- | --- | --- | --- | --- |
| unjs/ofetch | TypeScript ESM library | 19 | 1,461 | 0 | 0 | 0.00 |
| http-party/http-server | Node CLI | 52 | 3,937 | 0 | 0 | 0.00 |
| cure53/DOMPurify | Browser utility | 38 | 26,471 | 0 | 0 | 0.00 |
| forwardemail/supertest | Test-heavy project | 11 | 4,570 | 0 | 0 | 0.00 |
| debug-js/debug | CommonJS-era project | 7 | 1,074 | 0 | 0 | 0.00 |
| **total** | | **127** | **37,513** | **0** | **0** | **0.00** |

Parse errors, recorded separately: http-server 1, supertest 5.

## Supplementary corpus: sixteen more repositories

Run to widen the sample beyond the five declared kinds, at the same pins as the previous measurement.

| Repository | Files | Lines | Hits | Hits/file | Hits/1k | Parse errors |
| --- | --- | --- | --- | --- | --- | --- |
| cannon.js | 98 | 51,426 | 0 | 0 | 0.00 | 0 |
| cash | 155 | 7,436 | 0 | 0 | 0.00 | 0 |
| express | 152 | 23,474 | 0 | 0 | 0.00 | 0 |
| gulp | 9 | 755 | 0 | 0 | 0.00 | 0 |
| hostile | 10 | 57 | 0 | 0 | 0.00 | 0 |
| jail | 13 | 12,093 | 0 | 0 | 0.00 | 0 |
| jasmine-node | 26 | 5,113 | 0 | 0 | 0.00 | 4 |
| johnny-five | 512 | 84,424 | 0 | 0 | 0.00 | 0 |
| madge | 110 | 2,274 | 0 | 0 | 0.00 | 18 |
| pkg | 0 | 0 | 0 | 0 | 0.00 | 0 |
| ractive | 391 | 75,575 | 0 | 0 | 0.00 | 0 |
| remarkable | 83 | 8,919 | 0 | 0 | 0.00 | 0 |
| sanity | 2 | 44 | 0 | 0 | 0.00 | 0 |
| snap.svg | 54 | 31,611 | 0 | 0 | 0.00 | 3 |
| taskjs | 21 | 22,152 | 0 | 0 | 0.00 | 0 |
| transparency | 59 | 13,514 | 0 | 0 | 0.00 | 0 |
| **total** | **1,695** | **338,867** | **0** | **0** | **0.00** | **25** |

`pkg` contributes 0 files: its clone holds no `.js`/`.ts` file outside the skipped directories. It is kept in the
table so a future run reads the same repository list.

## This package's own source

| Tree | Files | Lines | Hits | Hits/file | Hits/1k |
| --- | --- | --- | --- | --- | --- |
| `biome-quality` at `beb706e` | 54 | 1,711 | 5 | 5 | 2.92 |

All five hits are `test/fixtures/no-impossible-length-comparison/positive.js`, lines 3, 11, 19, 27 and 35, the
spans the rule exists to report:

```
positive.js:3   [7,23]   if (items.length < 0) {
positive.js:11  [7,23]   if (rows.length >= 0) {
positive.js:19  [10,26]  while (seen.size === -1) {
positive.js:27  [7,24]   if (name.length <= -1) {
positive.js:35  [7,20]   if (map.size > -1) {
```

Five hits in one file trips the per-file clause of the threshold (limit 3). The clause is a false-positive proxy:
it exists to catch a rule that reports many incidental spans in one real source file. A fixture written to be
reported is the rule's expected output, and the package's shipped source (`rules/`, `test/helpers/`,
`test/rules/`, `test/fixture-gate.mjs`, `test/manifest.test.js`) carries 0 hits. Recorded as a decision, not as a
pass.

## Hand-classified hits

Zero hits across 1,822 files and 376,380 lines of corpus means there are no hits to classify. The ten-row table
the budget asks for has no rows to hold, and inventing rows from the fixture would misrepresent the corpus. The
three classes the issue named before the measurement were probed separately, on a 32-line hand-written file, to
record that the rule does report them and why each is a false positive:

| Probe line | Code | Classification | Reasoning |
| --- | --- | --- | --- |
| `classes.js:9` | `if (cursor.length < 0)` | false positive | the class defines `get length()` over a private field that starts at `-1` as its own error code, so its length really can be negative |
| `classes.js:23` | `return shadow.length >= 0;` | false positive | `shadow` is a `Proxy` forwarding `length` to a backing object the rule cannot see |
| `classes.js:28` | `if (rows.length === -1)` | debatable | a defensive check kept for a JavaScript caller of a typed API; the branch documents a runtime the types do not describe |

The probe file is not corpus and is not stored in the repository: it is 3 hits in 32 lines, which is meaningless as
a rate and only meaningful as proof that each declared class is reachable.

## Decision

Severity stays `warn`. Both thresholds hold with the whole margin on real code: 0 hits per file against a limit of 3,
0.00 hits per 1,000 lines against a limit of 5, over 376,380 lines in 21 repositories. The only hits anywhere are the
five fixture lines and the three hand-probed false-positive classes, and no GritQL pattern can separate a custom
getter, a proxy trap or an intentional defensive check from a built-in `.length` without a type checker.

No downgrade to `info` and no exclusion is warranted. The deviation to record is the wrapped-form one, not this
budget: see the "Known false positives" section of `docs/rules/no-impossible-length-comparison.md`.
