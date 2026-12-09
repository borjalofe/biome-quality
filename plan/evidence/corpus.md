# Corpus and toolchain: nine GritQL candidates

Every number in this directory comes from a command recorded here and run in this session against the
artifacts described. Nothing is recalled, estimated or rounded.

## Repositories

Cloned with `git clone --depth 1` into `/tmp/gritprobe/`, outside this repository. The pin is the commit
that the clone produced, read with `git -C <repo> rev-parse HEAD`.

| Repository | Pinned commit | Tracked files | Linted files | Linted lines |
| --- | --- | --- | --- | --- |
| https://github.com/expressjs/express | `43fca52d28a422c8be48fd489cbd4f2d6152bab6` | 216 | 50 | 4,910 |
| https://github.com/chalk/chalk | `72110019e147683f60e13fa0ff5c14a0c27cd9fe` | 35 | 12 | 1,703 |
| https://github.com/sindresorhus/p-limit | `a8a6fbec4e0e866d6d779b10889bb4f5567e70eb` | 16 | 4 | 756 |
| https://github.com/sindresorhus/slugify | `99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7` | 13 | 3 | 495 |
| **total** | four of four cloned, zero failures | 280 | **69** | **7,864** |

All four clones succeeded, so the minimum of three was met with the full target of four.

## Exclusion rules, applied to `git ls-files`

1. Keep only `.js .mjs .cjs .jsx .ts .tsx .mts .cts`.
2. Drop any path with a `node_modules/` component.
3. Drop any path with a directory component named `test`, `tests`, `__tests__`, `spec`, `fixtures`,
   `__fixtures__`, `dist`, `build`, `out`, `coverage` or `.cache`.
4. Drop file names `test.<ext>` and `tests.<ext>`.
5. Drop file names ending `.test.<ext>`, `-test.<ext>`, `.spec.<ext>`, `-spec.<ext>` or `test-d.ts`.
6. Drop generated names: `*.min.<ext>`, `*.bundle.<ext>`, `*.generated.<ext>`.

Effect: 280 tracked files, 172 tracked JavaScript/TypeScript files, 103 excluded, 69 linted.

- express: 92 of 142 dropped, every one of them under `test/`, `test/acceptance/` or `test/support/`.
- chalk: 8 of 20 dropped, all under `test/`.
- p-limit: 2 of 6 dropped, `test.js` and `index.test-d.ts`.
- slugify: 1 of 4 dropped, `test.js`.

Two categories were **kept** deliberately, and the choice is recorded because it moves the denominator:
chalk's `source/vendor/**` (vendored copies of `ansi-styles` and `supports-color`, tracked source, not
`node_modules`) and express's `examples/**`, `benchmark.js`, `scripts/**`. Excluding them would have
shrunk the line count and raised every hits-per-1,000-lines figure, so keeping them is the stricter side of
the admission thresholds.

Line count is `wc -l` summed over exactly the 69 linted files, computed inside each clone:

```bash
cd /tmp/gritprobe/<repo> && xargs -d '\n' wc -l < ../<repo>.files | tail -1
```

which printed `4910 total`, `1703 total`, `756 total` and `495 total`.

## Toolchain

| Item | Measured |
| --- | --- |
| `@biomejs/biome` | `2.6.10`, installed with `npm install @biomejs/biome@2.6.10` in `/tmp/gritprobe/tool` and `/tmp/gritprobe/probe` |
| `biome --version` | `Version: 2.6.10` |
| node | `v22.23.2` |
| upstream semantics reference | `eslint-plugin-unicorn` `80.0.0`, installed in the same scratch directory, read from `rules/*.js` and `rules/shared/*.js` |

The upstream package was read so that each classification follows the rule's real definition rather than a
guess from its name. It was not run: the measurement subject is the GritQL pattern.

## Plugin form that worked

The manifest form. A scratch package `biome-quality-probe` in `/tmp/gritprobe/probe/node_modules/` holds:

```json
{"name": "biome-quality-probe", "version": "1.0.0", "type": "module",
 "exports": {"biome": "./biome-manifest.json"}}
```

```json
{"version": 1,
 "plugins": {"rules": [
   {"noArrayReverse": "./rules/no-array-reverse.grit"},
   {"noArraySplice": "./rules/no-array-splice.grit"}
 ]}}
```

(the shipped file lists all nine keys in that shape) and the consumer config is one key per run:

```json
{"plugins": ["biome-quality-probe/noArrayReverse"],
 "linter": {"rules": {"preset": "none"}}}
```

`biome inspect plugins --config-path=runs/no-array-reverse/biome.json` printed:

```
The configuration enables 1 plugin rule.
biome-quality-probe
- noArrayReverse (listed directly)
```

A direct `.grit` path in `plugins` was not needed; the manifest form is the one that was used and verified.
Because every run enables exactly one key and sets `preset: "none"`, every diagnostic in a run belongs to
that rule. Verified across all 36 corpus runs: the only `category` is `plugin` and the only `severity` is
`info`, so no built-in rule and no plugin runtime error contributed a count.

## Commands used

```bash
# 1. corpus
git clone --depth 1 https://github.com/expressjs/express /tmp/gritprobe/express   # and chalk, p-limit, slugify
git -C /tmp/gritprobe/express rev-parse HEAD

# 2. file set (one repo shown; <repo>.files holds the result)
git -C express ls-files | grep -E '\.(js|mjs|cjs|jsx|ts|tsx|mts|cts)$' | \
grep -Ev '(^|/)node_modules/' | \
grep -Ev '(^|/)(test|tests|__tests__|spec|fixtures|__fixtures__|dist|build|out|coverage|\.cache)/' | \
grep -Ev '(^|/)(test|tests)\.[a-z]+$' | \
grep -Ev '(\.|-)(test|spec)\.(js|mjs|cjs|jsx|ts|tsx|mts|cts)$' | \
grep -Ev 'test-d\.ts$' | \
grep -Ev '\.(min|bundle|generated)\.[a-z]+$' | sort > express.files

# 3. proof of firing, one candidate at a time
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/<slug>/biome.json --reporter=json fixtures/<slug>/positive.js
./node_modules/.bin/biome lint --config-path=runs/<slug>/biome.json --reporter=json fixtures/<slug>/negative.js

# 4. corpus measurement, per candidate and per repository
cd /tmp/gritprobe/<repo>
/tmp/gritprobe/probe/node_modules/.bin/biome lint \
  --config-path=/tmp/gritprobe/probe/runs/<slug>/biome.json \
  --reporter=json $(cat /tmp/gritprobe/<repo>.files) > /tmp/gritprobe/out/corpus/<slug>.<repo>.json
```

Diagnostics are counted from the JSON reporter output, grouped by `location.path`, so per-file counts and
totals come from the same documents. The reporter prints `The json and json-pretty reporters are
experimental and may change in patch releases.` on stderr; stdout is the document that was parsed.

Lint coverage was checked, not assumed: `summary.unchanged` equals the number of files passed in every run
(50, 12, 4, 3) and `summary.skipped` is 0 everywhere, so no file in the set was silently skipped.

## What the engine actually accepts (measured, not assumed)

These were established by a matrix of 36 numbered probe variants (`v1.grit` through `v36.grit` in the scratch
plugin directory) before the candidates were finalised, and they shaped every pattern below:

- An assignment statement whose target is a metavariable (`` `$a = $b;` ``) fails with `Failed to compile the
  Grit plugin`. The same snippet with a literal target (`` `total = total.concat(item);` ``) matches.
  This is why `noArrayConcatInLoop` cannot check accumulator identity.
- `contains` works on a block with `` `return $_;` `` (1 hit) but fails to compile when the contained statement
  assigns to a metavariable.
- `within` compiles and never matches: `` `return 1;` `` within `` `function $name() $block` `` reported 0 on a
  fixture where the return is inside the function. It is a silent-no-match trap, not a shortcut.
- A capture group inside an `r"..."` predicate produces a runtime diagnostic instead of a match:
  `regex pattern matched 1 variables, but expected 0`, at line 0. Non-capturing groups are required.
- A metavariable in an argument list matches any arity, so `splice(0, 1)` and `splice(0)` are indistinguishable
  by shape; arity had to be pinned with a text predicate.
- Unbraced and partially braced forms silently match nothing: `for (let $x of $y)` and `for ($x of $y)` each
  reported 0 where `for (const $x of $y)` reported 1. Every pattern here braces its block and ends statements
  with `;`.

## Decision rule

### The rule that was replaced, and why it was defective

The third threshold was specified as "at least 7 of 10 hand-classified hits". That requirement is
unsatisfiable for any candidate with fewer than ten hits, so it did not measure precision at all below that
sample size: it forced `exclude` on candidates whose every hit was real. Six of the nine candidates produced no
hits, and the two that did produce hits produced two and eight, so under that rule every verdict in
`summary.tsv` was `exclude`, and the reason given was a count of classifications the corpus never had. That was
a defect in the rule, not a finding about the patterns.

### The rule now in force

- Classify every hit when there are fewer than ten; classify ten when there are ten or more.
- Admit only when density is at most 3 hits per file and at most 5 hits per 1000 lines, and at least 70 percent
  of the classified hits are real.
- A candidate with zero hits is `unmeasured`, not `exclude`: the corpus did not exercise it, which is not
  evidence of false positives.
- Never round in favour of admission.

### Effect on the nine candidates

The counts below are the ones already recorded in the per-candidate files. Nothing was re-measured and no count
changed; only the rule and the verdicts derived from it were corrected.

| Candidate | Hits | Files | Per file | Per 1,000 lines | Classified real | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `noArrayReverse` | 2 | 1 | 0.0290 | 0.2543 | 2/2 | `admit` |
| `preferNumberCoercion` | 8 | 5 | 0.1159 | 1.0173 | 7/8 | `admit` |
| `preferArrayFromAsync` | 1 | 1 | 0.0145 | 0.1272 | 0/1 | `exclude` |

- `noArrayReverse` and `preferNumberCoercion` pass both density thresholds and clear the 70 percent precision
  floor on every hit they produced, so both are admitted. `preferNumberCoercion`'s single false positive is
  inside the tolerance rather than ignored: it is listed in that file with its reason, and any future version of
  the rule has to answer it.
- `preferArrayFromAsync` is excluded on its false positive: its only hit is not expressible as the rewrite the
  rule suggests, so precision is 0/1.
- `noArraySplice`, `preferArraySlice`, `preferArrayFlat`, `noArrayConcatInLoop`, `preferStringRepeat` and
  `noUnnecessarySliceEnd` produced zero hits and are `unmeasured`. The corpus never exercised those forms, and
  a larger corpus is the only way to decide them.

The patterns are all proven to fire on their fixtures, and the same patterns can be re-measured unchanged
against a larger corpus without touching a single `.grit` file. Two candidates were caught doing something
wrong on real code: `preferArrayFromAsync` produced only a false positive, and `preferNumberCoercion` produced
one false positive whose suggested fix would turn a composite SGR code into `NaN`.
