# noNewStatics: shape probe and rule evidence

Issue #26, epic v1.1.0 T24. Parity row `promise/no-new-statics`, verdict `gap`.

Target: ask whether Biome 2.6.10's GritQL can name "a `new` expression whose callee is a member of `Promise` named
one of the seven statics", and whether the diagnostic can span the `new` expression.

Engine: `/home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome`, version 2.6.10.
Probe directory `/tmp/b26/probe`: `c.json` (`root: true`, `plugins: ["./a.grit"]`, `linter.rules.preset: "none"`, local
schema), the target files `p.js` and `n.js` extracted from the issue body (24 lines each), and the shape file `s.js`.

## Probe A: the shipped shape

```grit
language js

`new Promise.$static($args)` as $new where {
  $static <: r"^(?:resolve|reject|all|allSettled|race|any|withResolvers)$",
  register_diagnostic(span = $new, message = "probe A: new on a Promise static", severity = "warn"),
}
```

`node biome lint --config-path=c.json --reporter=json p.js n.js` exits 0 with exactly five diagnostics, all on `p.js`,
none on `n.js`:

| File | Line | Start column | End column |
| --- | --- | --- | --- |
| `p.js` | 3 | 10 | 36 |
| `p.js` | 8 | 10 | 32 |
| `p.js` | 13 | 10 | 35 |
| `p.js` | 18 | 10 | 36 |
| `p.js` | 23 | 10 | 39 |

The end column is the line length of every reported line (36, 32, 35, 36 and 39 characters), so the span covers the
whole `new` expression including the trailing semicolon. The line matches the source line, which is S3.

This shape worked on the first attempt, which is the difference from #25: the callee of a `new` expression is a node
the dialect exposes, and a member callee binds its property name as its own metavariable.

## Probe B: what `$static` binds

```grit
`new Promise.$static($args)` as $new where {
  register_diagnostic(span = $static, message = "probe B: static node", severity = "warn"),
}
```

Over the same `s.js`, `$static` spans three columns for `any`, thirteen for `withResolvers` and seven for `resolve`.
The metavariable binds the property identifier alone, not the member expression, which is why a full-match regex over
its text selects the static family in one branch.

## Shape file: what else fires and what stays silent

`s.js`, twelve lines of cases the fixtures do not carry:

| Case | Result |
| --- | --- |
| `return new Promise.any(tasks);` | reports, line 2 |
| `return new Promise.withResolvers();` | reports, line 6 |
| `return new Promise.resolve();` | reports, line 10 |
| `return new Promise["resolve"](value);` | silent |
| `return new Custom.all(all);` | silent |
| `return Promise.resolve(value);` | silent |
| `return new Task.all(value);` | silent |
| `return new (Promise.resolve(value))();` | silent |

The no-argument call reports because `$args` is a wildcard over the whole argument list, so S1 does not depend on an
arity. The computed member is a different callee node kind, so it cannot match even though its text names a static.

## Rule file and harness

`rules/no-new-statics.grit` is probe A with the shipped message. The severity is `info`, decided after the corpus
measurement in `evidence/no-new-statics/fp-corpus.md`: the declaration in the issue body is `warn`, and the budget
forced the drop, so the exit-code rows below are the `info` ones. Fixtures
`test/fixtures/no-new-statics/{positive,negative}.js` are the issue's two files byte for byte; the fixture-local
`biome.json` enables `biome-quality/noNewStatics` with `preset: none`, and the root `biome.json` lists the key so the
fixture harness can promote the rule to `error`.

## RED and GREEN

Work unit 1, before the rule file existed:

```text
node --test test/rules/no-new-statics.test.js   exit 1   # tests 4  # pass 0  # fail 4
node --test test/manifest.test.js               exit 1   # tests 2  # pass 1  # fail 1
  error: 'noNewStatics: missing rule file ./rules/no-new-statics.grit'
```

Work unit 2, after `rules/no-new-statics.grit` and `docs/rules/no-new-statics.md`:

```text
node --test test/rules/no-new-statics.test.js   exit 0   # tests 4  # pass 4  # fail 0
node --test test/manifest.test.js               exit 0   # tests 2  # pass 2  # fail 0
```

The manifest test fails a second time between those two runs, with
`error: 'noNewStatics: missing documentation page docs/rules/no-new-statics.md'`, which is why the documentation page
ships inside the rule commit instead of the documentation commit.

## Exit codes and inventory

| Command | Exit | Observed |
| --- | --- | --- |
| `biome lint test/fixtures/no-new-statics/positive.js` | 0 | 5 diagnostics at 3:10, 8:10, 13:10, 18:10, 23:10 |
| `biome lint --error-on-warnings test/fixtures/no-new-statics/positive.js` | 0 | the same 5, an `info` diagnostic never fails a run |
| `biome lint --error-on-warnings test/fixtures/no-new-statics/negative.js` | 0 | 0 diagnostics |
| `biome inspect plugins` | 0 | `The configuration enables 20 plugin rules.` and `noNewStatics (listed directly)` |
| `biome lint .` over this repository | 0 | no diagnostic |

## The engine error the rule prevents

`node -e "try { new Promise.resolve(1) } catch (e) { console.log(e.constructor.name + ': ' + e.message) }"` on Node 22:

```text
TypeError: Promise.resolve is not a constructor
```

## Deviations from the issue body

- The acceptance list expects `biome inspect plugins` to report 24 rule ids. This package ships 19 rules before this
  change, so the count is 20 after it, and the line `noNewStatics (listed directly)` is the part that holds.
- The acceptance list expects `npm test` to print 102 tests. It does: 98 tests before this change plus the 4 new ones.
- The commit plan puts the documentation page in work unit 3. `test/manifest.test.js` refuses a manifest entry without a
  page, so the page ships with the rule in work unit 2 and the README row and this file stay in work unit 3.
- The issue body declares severity `warn`. The corpus measures 78 hits in 503,154 lines with 71 of them in codebases
  that bind another promise library to the name `Promise`, exceeding the per-file limit (23 hits in
  `silexlabs/unifile` `test/index.js`) and the per-1,000-line limit (5.03 in `fahad19/firenze`). S7 applies, so the rule
  ships at `info`: both exit rows read 0.
- The base corpus alone reports 0 hits in 376,380 lines, which is not evidence of quality either way. Supplement two,
  cloned from a quoted-phrase code search, supplies all 78 hits, which is why `fp-corpus.md` carries the search method
  next to the numbers.
