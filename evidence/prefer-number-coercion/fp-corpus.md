# preferNumberCoercion: false-positive corpus

Issue #31, work unit 4. Measurement of the shipped pattern (`rules/prefer-number-coercion.grit`) against the corpus
that `plan/evidence/prefer-number-coercion.md` measured, at the same commits, with the same file selection.

## Corpus and file set

| Repository | Commit | Files linted | Lines linted |
| --- | --- | --- | --- |
| https://github.com/expressjs/express | `43fca52d28a422c8be48fd489cbd4f2d6152bab6` | 50 | 4,910 |
| https://github.com/chalk/chalk | `72110019e147683f60e13fa0ff5c14a0c27cd9fe` | 12 | 1,703 |
| https://github.com/sindresorhus/p-limit | `a8a6fbec4e0e866d6d779b10889bb4f5567e70eb` | 4 | 756 |
| https://github.com/sindresorhus/slugify | `99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7` | 3 | 495 |
| total | | 69 | 7,864 |

The exclusion rules are the six of `plan/evidence/corpus.md`: paths under `node_modules`, paths with a directory
component named `test`, `tests`, `__tests__`, `spec`, `fixtures`, `__fixtures__`, `dist`, `build`, `out`, `coverage` or
`.cache`, file names `test.<ext>` and `tests.<ext>`, file names ending `.test.<ext>`, `-test.<ext>`, `.spec.<ext>`,
`-spec.<ext>` or `test-d.ts`, and generated names. `chalk/source/vendor/**` and `express/examples/**` were kept, as in
the plan measurement, because excluding them would raise the rates.

Each clone was fetched at the pinned commit (`git init`, `git fetch --depth 1 origin <sha>`, `git checkout FETCH_HEAD`)
and `git rev-parse HEAD` matched the table. The lint run used a scratch config with `"root": true`,
`"plugins": ["<absolute path to rules/prefer-number-coercion.grit>"]` and
`"linter": {"rules": {"preset": "none"}}`, with `--reporter=json`, so only this rule could report.

## Counts

| Item | Value |
| --- | --- |
| Hits | 8 |
| Files with a hit | 5 |
| Files linted | 69 |
| Lines linted | 7,864 |
| Hits per file | 8 / 69 = 0.1159 (threshold 3) |
| Hits per 1,000 lines | 8 / 7,864 x 1,000 = 1.0173 (threshold 5) |

| File | Hits |
| --- | --- |
| `express/examples/resource/index.js` | 3 |
| `chalk/source/vendor/supports-color/index.js` | 2 |
| `express/examples/params/index.js` | 1 |
| `express/lib/utils.js` | 1 |
| `chalk/source/vendor/ansi-styles/index.js` | 1 |

Every diagnostic arrived with severity `warning`, which is the JSON reporter's enum for the plugin `warn` the rule
registers. The shipped pattern reports the same eight call sites at the same lines as the plan probe: no hit was added
and none was lost when the probe pattern became `severity = "warn"` with one `or` branch per callee.

## Classified hits

Eight hits exist, fewer than ten, so every hit is classified. The classes are the ones the issue names: **real** when
the receiver's numeric value is the whole value the code means, so replacing the call with `Number()` preserves
behaviour; **false positive** when replacing it changes behaviour the code relies on; **debatable** when the two differ
only on malformed input and neither is clearly better.

| # | Hit | Snippet | Class | Reason |
| --- | --- | --- | --- | --- |
| 1 | `express/examples/params/index.js:24` | `req.params[name] = parseInt(num, 10);` | real | `num` is a route parameter constrained by `:to..:from` to at least one character, so `Number(num)` is identical and the `isNaN` guard on the next line still works. |
| 2 | `express/examples/resource/index.js:16` | `var a = parseInt(req.params.a, 10);` | real | Plain whole-value conversion of a route segment. |
| 3 | `express/examples/resource/index.js:17` | `var b = parseInt(req.params.b, 10);` | real | Same shape, same reason. |
| 4 | `express/examples/resource/index.js:23` | `var id = parseInt(req.params.id, 10);` | real | Same shape, same reason. |
| 5 | `express/lib/utils.js:111` | `ret.quality = parseFloat(value);` | real | `value` is the text between `=` and `;` in a media-type parameter, and a q-value is a whole decimal, so `Number()` is equivalent on well-formed input and stricter on malformed input, which is what a q-value parser wants. |
| 6 | `chalk/source/vendor/ansi-styles/index.js:119` | `codes.set(Number.parseInt(style[0], 10), style[1]);` | false positive | The line's own comment says only the leading SGR parameter identifies a style, so `"4:3"` and `"58;5;1"` must key as `4` and `58`. `Number("4:3")` is `NaN`; prefix parsing is the required behaviour. |
| 7 | `chalk/source/vendor/supports-color/index.js:55` | `return Math.min(Number.parseInt(env.FORCE_COLOR, 10), 3);` | real | The call is guarded by `hasNumericForceColor()`, `/^\d+$/.test(env.FORCE_COLOR)`, so the value is a whole number and `Number()` is identical. |
| 8 | `chalk/source/vendor/supports-color/index.js:163` | `const version = Number.parseInt((env.TERM_PROGRAM_VERSION \|\| '').split('.', 1)[0], 10);` | real | The receiver is already reduced to the leading component of a version string; prefix parsing adds nothing. |

Result: 7 real, 1 false positive, 0 debatable. Real share 7 / 8 = 87.5 percent, against the 7-of-8 baseline and the
70 percent threshold.

## Budget check

| Threshold | Measured | Verdict |
| --- | --- | --- |
| real share no worse than the 7-of-8 baseline | 7 of 8 | within budget |
| at most 3 hits per file | worst file 3 (`express/examples/resource/index.js`) | within budget |
| at most 5 hits per 1,000 lines | 1.0173 | within budget |
| at least 7 of the 10 classified hits real | 7 of 8 classified, every existing hit | within budget |

## Severity decision

The rule ships at `warn`, as the issue specifies. Every threshold of the budget holds on the re-measured counts, so
neither of the two consequences applies: the rule is not excluded and it is not demoted to `info`. The one false
positive, `chalk/source/vendor/ansi-styles/index.js:119`, is inside that tolerance rather than hidden by it: it is
listed above with its reason, its fix would turn `4` into `NaN`, and any future version of the rule has to answer it.
A change that later exceeds the budget is excluded or held at `info`, and that decision is a comment on the issue,
never a rewritten body.

## Reproducing

```bash
# per repository, from the clone at the pinned commit
biome lint \
  --config-path=<scratch config with only rules/prefer-number-coercion.grit> \
  --reporter=json $(cat <file list>) > out.json
```

Diagnostics are counted from the JSON reporter output grouped by `location.path`, so the per-file counts and the
totals come from the same documents.
