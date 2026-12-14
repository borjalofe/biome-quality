# False positives: `noLiteralCall`

Two measurement rounds. The first found a false-positive class in the rule and the class was removed; the second is
the shipped rule. Both are recorded here, because the first is the reason the numeric pattern looks the way it does.

- Rule: `rules/no-literal-call.grit`, manifest key `noLiteralCall`
- Config: `/tmp/b23/fp/cfg/biome.json`, `root: true`, the rule loaded by absolute path, `linter.rules.preset: "none"`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b23/fp/cfg/biome.json <counted files>`, run from each repository root
- Biome version: 2.6.10
- Driver: `/tmp/b23/fp/measure.py`, a copy of the driver used for the earlier rules with the config path changed; raw
  records in `/tmp/b23/fp/rows.json` (round two) and the round-one rows quoted below
- Corpus: the five declared repositories pinned in [`evidence/corpus.md`](../corpus.md) plus the sixteen supplementary
  clones already used by the earlier rules, cloned at `/tmp/b12/fp/corpus`

A diagnostic with `category: "plugin"` is a hit; every other category is a parser or built-in diagnostic and is counted
separately so a parse error cannot be mistaken for a clean file.

## The shipped rule

| Scope | Repositories | Files | Lines | Hits | Hits per 1,000 lines | Max hits in one file |
| --- | --- | --- | --- | --- | --- | --- |
| Declared corpus | 5 | 127 | 37,513 | 0 | 0.0 | 0 |
| Supplementary corpus | 16 | 1,695 | 338,867 | 0 | 0.0 | 0 |
| Total | 21 | 1,822 | 376,380 | 0 | 0.0 | 0 |
| This package's own source | 1 | 72 | 2,363 | 5 | 2.12 | 5 |

Both thresholds hold with the whole margin: 0 hits against the per-file limit of 3, and 0 hits per 1,000 lines against
the limit of 5. Decision: **keep `warn`**. No drop to `info` and no exclusion.

The package row is not a false positive and not a corpus result about consumer code: all five hits are
`test/fixtures/no-literal-call/positive.js`, the rule's own five deliberate cases. With that one file excluded the
package reports 0 hits over its remaining 67 files. The row is recorded rather than dropped because a fixture that
stops reporting is a regression, and `node test/fixture-gate.mjs` is the check that watches it.

## Round one: the false-positive class the corpus found

The first revision read a numeric callee with one permissive class, `[0-9][0-9A-Za-z_.]*`. That class admits letters
after a dot, so a member chain over a numeric literal read as a number:

| Repository | File | Line | Columns | Code | Classification |
| --- | --- | --- | --- | --- | --- |
| taskjs | `spec/client/.index.bundle.js` | 13660 | 49-67 | `0.00008.toFixed(3)` | false positive: the callee is the member `0.00008.toFixed` |
| taskjs | `spec/client/.index.bundle.js` | 13660 | 83-97 | `0.9.toFixed(0)` | false positive: a method call on a primitive |
| taskjs | `spec/client/.index.bundle.js` | 13660 | 109-125 | `1.255.toFixed(2)` | false positive: same shape |
| taskjs | `spec/client/.index.bundle.js` | 13660 | 140-172 | `1000000000000000128.0.toFixed(0)` | false positive: same shape |

Round-one totals: 4 hits over 1,822 files and 376,380 lines, 0.011 per 1,000 lines, 4 in a single file. The per-file
count tripped the limit of 3, and the cause was not volume: it was a rule defect that fires on the very common
`number.method(...)` shape, so every numeric method call in every consumer would have been reported.

All four are the same class, and the negative fixture already claimed to pin it: its `(5).toString()` case is a literal
in member position. The parenthesized spelling was safe by accident, because `(5).toString` starts with a parenthesis
and matched no numeric pattern; the unparenthesized spelling was not.

The fix separates the digits from the suffix instead of admitting any letter after a dot:

```text
r"^(?:\(*(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*(?:\.[0-9_]*)?|\.[0-9][0-9_]*)(?:[eE][+-]?[0-9]+)?)n?\)*)$"
```

A scratch probe over fifteen shapes then reported the seven literal calls and stayed silent on the five member chains,
`5..toString()` included. The negative fixture gained one case for the unparenthesized spelling, so the class cannot
come back silently.

## Round two

Re-run after the fix: 0 hits, as the table above records. No hit to classify by hand, so the ten classified hits the
issue asks for are zero; the four round-one hits above are the classification this rule actually produced, and they are
recorded with their `path:line` rather than dropped from the history.

Parser diagnostics, unchanged from the earlier rules and unrelated to this rule: `http-server` 1, `jasmine-node` 4,
`madge` 18, `snap.svg` 3, `supertest` 5, all `parse` category, which is why those repositories exit 1 while reporting no
hit. `pkg` contains no counted source file at its pin.

## Reproduction

```sh
python3 /tmp/b23/fp/measure.py DOMPurify cannon.js cash debug express gulp hostile http-server jail jasmine-node \
  johnny-five madge ofetch pkg ractive remarkable sanity snap.svg supertest taskjs transparency
python3 /tmp/b23/fp/measure_self.py .
```

The measured rule is the committed `rules/no-literal-call.grit`. A later change to that file invalidates both rounds
and needs a fresh measurement.
