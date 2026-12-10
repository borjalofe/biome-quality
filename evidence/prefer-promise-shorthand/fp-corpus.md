# False-positive budget: `preferPromiseShorthand`

Work unit 4 of issue #3, spec S7. The budget was declared before measurement in `evidence/corpus.md`; this
file records what the shipped rule reports on that pinned corpus and the severity decision that follows.

Verdict: **no hits on the five corpus repositories across 126 files and 29,067 lines, so the measured rate
is 0.000 hits per file and 0.000 per 1,000 lines: far under the threshold.** The shipped severity stays
`info`, which is what the budget allows it to be at worst.

## Thresholds

From `plan/02-scope.md`, as the issue restates them: above 3 hits per file or above 5 hits per 1,000 lines
excludes the rule, and it never ships at `warn`. The rule was already declared at `info` for a reason
independent of the measurement (it reports a readability rewrite, not a defect), so an over-budget result
could only have excluded it.

## What was measured

- Rule under measurement: `rules/prefer-promise-shorthand.grit`, unmodified.
  `sha256 c7b6b85fdb766e302ef125da52d9db2044ae1a06b753bfdf17a883a249de9b1a`, and
  `git status --short -- rules/` prints nothing, so the file is byte-identical to the committed rule. The
  measurement was repeated after a comment-only edit to that file, which changed the hash and left every
  number in this document the same.
- Corpus: reused from `evidence/corpus.md` without a new pin, because the pins there are immutable tags and
  they were re-verified before measuring: `ofetch` `d61b2fcf7755ece3fa89b2eaa0415d1d1638216e` (tag `v1.5.1`),
  `http-server` `af0ac3e4b9bd5fff55337aee32bf37f6116c7b4f` (`v14.1.1`), `DOMPurify`
  `64db587148c15e3c7be227f360e0c6d2f139e536` (`3.5.1`), `supertest`
  `aff97e7c8eed2ff88d650f6b451f04a321790f88` (`v7.3.2`), `debug`
  `6b2c5fbdb7d414483d9e306ef234acb4cd7ea67c` (`4.4.3`).
- Toolchain: Node `v22.23.2`, Biome `2.6.10` from this package's `node_modules`.
- The clones live in a `mktemp -d` directory (`/tmp/fp-budget-3UcMTY` in this session, the same one issue #2
  used). No corpus file was copied into this repository.

## How the plugin was loaded

The shipped form in the fixtures is the package-name entry, so that is what each clone got: a symlink
`node_modules/biome-quality -> <this repository>`, plus a scratch `biome.json` at the clone root:

```json
{
  "plugins": ["biome-quality/preferPromiseShorthand"],
  "linter": { "rules": { "preset": "none" } }
}
```

`preset: "none"` turns every built-in rule off, so a diagnostic can only come from the plugin. None of the
five repositories ships a `biome.json`, so this file is additive: `git status --short` inside a clone shows
`?? biome.json` and nothing else, and no source line changed.

A zero needs a control, or it cannot be told apart from a plugin that never loaded. Two controls, both in
the `debug` clone:

```
$ cat zz-sentinel.js
export const sentinel = (v) => new Promise((resolve) => resolve(v));
export const kept = (v) => new Promise((resolve) => { resolve(v); });
$ biome lint zz-sentinel.js
zz-sentinel.js:1  info  plugin
zz-sentinel.js:2  info  plugin
total: 2

$ biome inspect plugins
  i The configuration enables 1 plugin rule.
  - preferPromiseShorthand (listed directly)
```

The sentinel was removed afterwards; `git status --short` returned to `?? biome.json`. So a hit in a clone
travels through the same mechanism, and the zeros below are the rule finding nothing.

## Hits

Set B of `evidence/corpus.md` for each repository: every tracked JavaScript/TypeScript file, tests included,
minus generated output and vendored copies. Line counts come from `evidence/corpus-lines.py`.

| Repository | Files | Lines | Hits | Hits per file | Hits per 1,000 lines |
| --- | --- | --- | --- | --- | --- |
| `ofetch` | 19 | 1,461 | 0 | 0.000 | 0.000 |
| `http-server` | 52 | 3,937 | 0 | 0.000 | 0.000 |
| `DOMPurify` | 37 | 18,025 | 0 | 0.000 | 0.000 |
| `supertest` | 11 | 4,570 | 0 | 0.000 | 0.000 |
| `debug` | 7 | 1,074 | 0 | 0.000 | 0.000 |
| **five repositories** | **126** | **29,067** | **0** | **0.000** | **0.000** |
| `biome-quality` (this package, at this branch) | 9 | 540 | 4 | 0.444 | 7.407 |
| `biome-quality`, deliberate fixture excluded | 8 | 515 | 0 | 0.000 | 0.000 |

Six diagnostics came out of the corpus run and none of them from any rule: `http-server`'s
`test/pathname-encoding.test.js:17` and five lines of `supertest`'s `ci/remove-deps-4-old-node.js` fail to
parse (`category: "parse"`, severity `error`, "Illegal use of reserved keyword `package`"). Those two files
are not checked by any plugin rule, this one included, so they neither count as hits nor as a clean read.

The package's own number needs the same caveat issue #2 recorded: its only JavaScript is the test harness
and the fixtures, and `test/fixtures/prefer-promise-shorthand/positive.js` exists to be reported. The 4 hits
are exactly the 4 diagnostics the focused test asserts, on lines 3, 8, 15 and 22 of that 25-line fixture,
which is why the rate looks high against a 540-line denominator. The harness itself, 515 lines across 8
files, produces none.

## The ten classified hits

The script asks for ten hits classified by hand. The measurement produced zero hits on the five
repositories, so there are no corpus sites to classify, and inventing ten would be inventing evidence. What
can be classified by hand is the four hits the run did produce, all on the deliberate fixture:

| Hit | Classification | Reasoning |
| --- | --- | --- |
| `test/fixtures/prefer-promise-shorthand/positive.js:3` | true positive, deliberate | Concise arrow executor forwarding one value; the shape the rule exists for. |
| `test/fixtures/prefer-promise-shorthand/positive.js:8` | true positive, deliberate | Block arrow with one statement, the same shape in block form. |
| `test/fixtures/prefer-promise-shorthand/positive.js:15` | true positive, deliberate | Forwards through the rejection parameter of a two-parameter executor. |
| `test/fixtures/prefer-promise-shorthand/positive.js:22` | true positive, deliberate | Function expression executor, the pre-arrow spelling of the same code. |

The zero is not a zero because the corpus never writes a promise: set B holds 12 `new Promise`
occurrences, and every one of them is skipped for a reason the rule's page names. Ten are executors whose
block body holds more than one statement, the usual event-wiring and callback-branching shapes. Two are the
`setTimeout` idiom, which is the near miss worth recording:

```
ofetch/src/fetch.ts:69           await new Promise((resolve) => setTimeout(resolve, retryDelay));
DOMPurify/test/browser/legacy-runner.js:70   await new Promise((r) => setTimeout(r, 500));
```

A single-statement body whose call has a parameter in argument position is exactly what the rule matches,
and `setTimeout` saves these two only because it is not one of the executor's parameters: `$params <:
contains $callee` fails, which is the constraint carrying the whole semantic weight here. A rule that
matched any single-argument call would report both lines, and that is the false positive the corpus would
have caught had the assertion been looser.

The rule's known false positive, a forwarding call with five or more arguments, does not occur on these
trees, so the corpus cannot say anything about how such a site should be classified.

## What this means for the severity

The rule stays at `info`. The measurement leaves it with room to spare on the corpus and one deliberate
fixture as its only source of hits, and the budget could only have removed it from the package, never
promoted it.

## Reproduction

```sh
CORPUS=/tmp/fp-budget-3UcMTY   # or any mktemp -d of the five tags in evidence/corpus.md
for repo in ofetch http-server DOMPurify supertest debug; do
  ln -sfn "$PWD" "$CORPUS/$repo/node_modules/biome-quality"
  printf '{"plugins":["biome-quality/preferPromiseShorthand"],"linter":{"rules":{"preset":"none"}}}\n' \
    > "$CORPUS/$repo/biome.json"
  ( cd "$CORPUS/$repo" && biome lint --reporter=json . ) | grep -c '"category":"plugin"' || true
done
```

The run recorded above passed the explicit set B file list so that generated output and vendored copies
could not enter the count. `biome lint .` on the same five clones was run as a cross-check and reported 0
plugin hits in each one, so the two denominators agree on these trees.
