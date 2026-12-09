# False-positive budget: `noEqualsInForTermination`

Work unit 4 of issue #2, spec S7. The budget was declared before measurement in `evidence/corpus.md`; this
file records what the shipped rule reports on that pinned corpus, measured on 2026-12-09, and the severity
decision that follows.

Verdict: **the rule produces no hits on the five corpus repositories, so the measured rate is far under the
threshold and the shipped severity stays `warn`.** The one figure that crosses the budget is the rate of this
package's own deliberately-positive fixture, explained below.

## What was measured

- Rule under measurement: `rules/no-equals-in-for-termination.grit`, unmodified.
  `sha256 d24ef39576437ae7edcfb4f86d95deb536fc7ed8a9b87dd7489d577f88b56572`, and
  `git status --short -- rules/` prints nothing, so the file is byte-identical to the committed rule.
- Corpus: the five repositories in `evidence/corpus.md` at their pinned shas, plus this package at
  `7538f1a349ebddb3aea48118bd48166ccd9a2187`.
- Toolchain: Node `v22.23.2`, Biome `Version: 2.6.10` from this package's `node_modules`.
- The clones live in a `mktemp -d` directory (`/tmp/fp-budget-3UcMTY` in this session). No corpus file was
  copied into this repository and no corpus repository was modified beyond the two scratch artifacts described
  next.

## How the plugin was loaded

The issue asks for the package's own plugin mechanism. The shipped form in the fixtures is the package-name
entry, so that is what each clone got: a symlink `node_modules/biome-quality -> <this repository>`, plus a
scratch `biome.json` at the clone root:

```json
{
  "plugins": ["biome-quality/noEqualsInForTermination"],
  "linter": { "rules": { "preset": "none" } }
}
```

`preset: "none"` turns every built-in rule off, so a diagnostic can only come from the plugin. None of the five
corpus repositories ships a `biome.json`, so this file is additive; `git status --short` inside each clone shows
`?? biome.json` and nothing else, and no source line changed.

The rule ran on TypeScript too, which matters because two of the five repositories are TypeScript (`ofetch` and
`DOMPurify`; the other three are JavaScript). Proof from two of them:

```
$ node node_modules/@biomejs/biome/bin/biome lint --profile-rules .     # in ofetch
Checked 29 files in 9ms. No fixes applied.
     3.552ms   177.624µs    22.853µs   897.398µs     20  plugin/biome-quality/noEqualsInForTermination

$ node node_modules/@biomejs/biome/bin/biome lint --profile-rules .     # in DOMPurify
Checked 100 files in 56ms. No fixes applied.
    78.040ms     1.219ms    11.151µs    15.498ms     64  plugin/biome-quality/noEqualsInForTermination
```

## Results

"Files scanned" is Biome's own count of lintable files, which includes JSON; "JS/TS files" and the line counts
are the two denominators from `evidence/corpus.md`. "Hits" counts plugin diagnostics only.

| Repository | Files scanned by Biome | JS/TS files (set B) | Set B lines | Plugin hits | Hits per file | Hits per 1,000 lines | `biome lint .` exit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ofetch` | 29 | 19 | 1,461 | 0 | 0 | 0 | 0 |
| `http-server` | 84 | 52 | 3,937 | 0 | 0 | 0 | 1 (parse and encoding errors, see below) |
| `dompurify` | 100 | 37 | 18,025 | 0 | 0 | 0 | 0 |
| `supertest` | 15 | 11 | 4,570 | 0 | 0 | 0 | 1 (parse errors, see below) |
| `debug` | 11 | 7 | 1,074 | 0 | 0 | 0 | 0 |
| five repositories | 239 | 126 | 29,067 | **0** | **0** | **0** | |
| `biome-quality` (this package) | 71 | 6 | 434 | 5 | 0.833 | 11.52 | 0 |
| **total** | 310 | 132 | 29,501 | **5** | **0.038** | **0.169** | |

Set A, the source-only denominator (tests excluded, the stricter one): 9,673 lines over 62 files across the five
repositories, 0 hits, 0 per 1,000 lines. This package contributes no set-A lines.

Arithmetic: `0 / 126 = 0` and `5 / 29,501 * 1,000 = 0.169`.

The exit code of `http-server` and `supertest` is not a rule hit. Both fail on files Biome cannot parse, so those
files are not analyzed at all:

```
test/pathname-encoding.test.js:17:3 parse ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  × Illegal return statement outside of a function
```

```
ci/remove-deps-4-old-node.js:3:7 parse ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  × Illegal use of reserved keyword `package` as an identifier in strict mode
```

That leaves 124 of the 126 corpus JS/TS files and 28,966 of the 29,067 lines actually analyzed (79 lines in
`http-server/test/pathname-encoding.test.js`, 22 in `supertest/ci/remove-deps-4-old-node.js`). The rate on the
analyzed set is still 0. The other two `http-server` diagnostics are `fs/io` errors on UTF-8-invalid HTML
fixtures (`test/public/charset/arabic.html`, `test/public/charset/shift_jis.html`), which Biome skips and which
are not JavaScript.

## Why zero is a real zero and not a silent miss

A count of zero is only meaningful if the pattern was present to begin with. A plain text scan of the same 126
corpus files finds 66 `for (` headers and exactly one equality-shaped match, which is a `for...of` loop with a
`!==` inside a filter callback rather than in a termination condition:

```
DOMPurify/typescript/verify.js:31: for (let project of projects .filter((x) => x.isDirectory()) .filter((x) => x.name !==
```

So the corpus contains no equality-terminated `for` loop for the rule to miss: the code style the rule targets is
absent from these five repositories, and the rule reports nothing because there is nothing to report. The
`--profile-rules` counts above show the rule executed 20 times in `ofetch` and 64 times in DOMPurify, so those
zeros come from a rule that ran, not from a rule that never loaded.

The package's own fixtures are the control group: their 17 `for (` headers include 8 equality-shaped ones, which
yield 5 hits (the positive fixture) and 3 deliberate silences (the negative fixture), the behavior the rule tests
assert.

## Classified hits

The issue asks for ten hand-classified corpus hits. The corpus produced none, so ten cannot be classified
without inventing them. What follows is every hit that exists: the five on this package's positive fixture, plus
the six from the shape battery in the next section, which exists to cover the shapes the issue names.

| # | Location | Classification | Reasoning |
| --- | --- | --- | --- |
| 1 | `test/fixtures/no-equals-in-for-termination/positive.js:4` `index != limit; index += 2` | true positive | `limit` is not a multiple of 2 in general, so the counter steps over it and the loop never ends. |
| 2 | `positive.js:13` `cursor !== 0; cursor -= 3` | true positive | A step of 3 only reaches 0 from a start that is a multiple of 3; every other start oversteps. |
| 3 | `positive.js:22` `slot == 10; slot++` | true positive | The condition is false at entry (0 == 10), so the body never runs. |
| 4 | `positive.js:31` `value === target; value -= 2` | true positive | False at entry unless `from === target`, and the step moves away from the bound. |
| 5 | `positive.js:40` `index != this.size; index += 2` | true positive | Same overstep as #1 with a member bound; `size` is not guaranteed even. |
| 6 | `shapes.js:1` `index != 12; index += 3` | debatable | 12 is a multiple of 3, so it terminates today; it breaks the moment the bound becomes 11, which is the fragility the rule names. |
| 7 | `shapes.js:2` `index !== 12; index += 3` | debatable | Same arithmetic as #6 with the strict operator, which behaves identically here. |
| 8 | `shapes.js:3` `index != 11; index += 3` | true positive | 0, 3, 6, 9 then 12: the counter skips 11 and the loop runs forever. |
| 9 | `shapes.js:4` `index != 10; index += 3` | true positive | 0, 3, 6, 9 then 12: the counter skips 10 and the loop runs forever. |
| 10 | `shapes.js:5` `index != 0; index += -1` | false positive | `+= -1` is a unit decrement; the step exemption tests the literal `1` and a signed literal does not match it. |
| 11 | `shapes.js:8` `index == 10; index++` | true positive | The condition is false at entry, so the body never runs. |

One false positive out of eleven classified hits, and it appears in no corpus repository.

## Shape battery and severity decision evidence

A scratch directory with the same plugin config holds ten one-line loops, run with the shipped rule:

```
$ node node_modules/@biomejs/biome/bin/biome lint .
shapes.js:1:21 plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ! A step that is not a unit increment or decrement can skip this equality bound, so the loop can run forever.
  
  > 1 │ for (let index = 0; index != 12; index += 3) {}
      │                     ^^^^^^^^^^^
    2 │ for (let index = 0; index !== 12; index += 3) {}
    3 │ for (let index = 0; index != 11; index += 3) {}
  

[...five more diagnostics with the same shape, differing in line and message...]

Checked 2 files in 7ms. No fixes applied.
Found 6 warnings.
```

The command exits 0: without `--error-on-warnings` a warning does not fail the run. On `shapes.js` alone the
same six diagnostics come back with `Checked 1 file in 6ms.`

Six warnings for ten loops, on the lines the rule should choose:

| Line | Loop | Reported |
| --- | --- | --- |
| 1 | `index != 12; index += 3` | yes, debatable |
| 2 | `index !== 12; index += 3` | yes, debatable |
| 3 | `index != 11; index += 3` | yes, true positive |
| 4 | `index != 10; index += 3` | yes, true positive |
| 5 | `index != 0; index += -1` | yes, false positive |
| 6 | `index != 0; index -= 1` | no, correct exemption |
| 7 | `index != 10; index += 1` | no, correct exemption |
| 8 | `index == 10; index++` | yes, true positive |
| 9 | `index < 10; index++` | no, relational is out of scope by design |
| 10 | `index < 10; index += 2` | no, relational is out of scope by design |

The JSON reporter on the same file reports the same six, all `plugin` / `warning`, with `errors: 0`:

```
summary {'changed': 0, 'unchanged': 1, 'matches': 0, 'duration': 4571032, 'errors': 0, 'warnings': 6, 'infos': 0, 'skipped': 0, 'suggestedFixesSkipped': 0, 'diagnosticsNotPrinted': 0, 'scannerDuration': 1800068}
plugin warning shapes.js 1 :: A step that is not a unit increment or decrement can skip th
plugin warning shapes.js 2 :: A step that is not a unit increment or decrement can skip th
plugin warning shapes.js 3 :: A step that is not a unit increment or decrement can skip th
plugin warning shapes.js 4 :: A step that is not a unit increment or decrement can skip th
plugin warning shapes.js 5 :: A step that is not a unit increment or decrement can skip th
plugin warning shapes.js 8 :: Equality in a `for` termination condition is false on entry
```

Those six lines are printed by a small script that reads `category`, `severity`, `location.path`,
`location.start.line` and a truncated `message` from the JSON report; the JSON itself carries the full
messages.

The two known debatable shapes (`index != 12; index += 3` and its strict twin) are reported rather than
suppressed. That is the intended choice: the loop is correct only while the bound stays a multiple of the step,
which is exactly the edit that turns it into an infinite loop. The known false positive `index += -1` is reported
too, and the rule page lists it under pattern limits; it is the one shape where a reader has to overrule the
diagnostic. Neither shape changed the severity decision, because neither appears in the corpus.

## Threshold verdict

The budget is 3 hits per file and 5 hits per 1,000 lines; above either, the rule is excluded or kept at `info`
and never ships at `warn`.

| Figure | Measured | Threshold | Result |
| --- | --- | --- | --- |
| Hits per file, five repositories | 0 / 126 = 0 | 3 | pass |
| Hits per 1,000 lines, five repositories (set B) | 0 | 5 | pass |
| Hits per 1,000 lines, five repositories (set A) | 0 | 5 | pass |
| Hits per file, corpus plus this package | 5 / 132 = 0.038 | 3 | pass |
| Hits per 1,000 lines, corpus plus this package | 5 / 29,501 * 1,000 = 0.169 | 5 | pass |
| Hits per 1,000 lines, this package alone | 5 / 434 * 1,000 = 11.52 | 5 | over, by construction |

Recommendation, for the parent to post as the issue comment: **keep the shipped severity `warn`.** The five
real-world repositories produce zero diagnostics across 29,067 lines, so a reader of those projects sees nothing
from this rule; the only rate over the threshold comes from `test/fixtures/no-equals-in-for-termination/positive.js`,
a file written to trigger the rule, which cannot be evidence of real-world noise. Nothing in the shipped rule,
its fixtures or its documentation changed in this work unit.

Two limits to keep on the record. The corpus is small, 29,067 lines, and the pattern it targets is rare enough
that zero hits is weak evidence of a low false-positive rate rather than proof of one; a larger corpus should be
measured before 1.0. And the two files Biome could not parse mean the true denominator is 28,966 lines, which
does not change any verdict.

## Commands used

Clones, then per repository the two scratch artifacts (this session's `CORPUS=/tmp/fp-budget-3UcMTY`):

```sh
mkdir -p "$CORPUS/<repo>/node_modules"
ln -sfn /home/borjalofe/Pro/mygit/biome-quality "$CORPUS/<repo>/node_modules/biome-quality"
cat > "$CORPUS/<repo>/biome.json" <<'JSON'
{
  "plugins": ["biome-quality/noEqualsInForTermination"],
  "linter": { "rules": { "preset": "none" } }
}
JSON
```

Measurement, from each clone root, with `BIOME=/home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome`:

```sh
node "$BIOME" lint --reporter=json .          # diagnostics, categories, severities, summary
node "$BIOME" lint .                          # "Checked N files" and the text diagnostics
node "$BIOME" lint --profile-rules .          # proof the plugin ran, with its invocation count
```

Then the shape battery in its own scratch directory with the same config:

```sh
node "$BIOME" lint .
node "$BIOME" lint --reporter=json shapes.js
```

Denominators came from `python3 evidence/corpus-lines.py` as recorded in `evidence/corpus.md`.
