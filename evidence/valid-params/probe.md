# validParams: probe

Issue #27, epic v1.1.0 T25. Everything below was run with the pinned Biome 2.6.10 binary at
`node_modules/@biomejs/biome/bin/biome`, in a scratch directory holding a `c.json` with `"root": true`,
`"linter": {"rules": {"preset": "none"}}` and a single `plugins` entry.

## The five call-site branches

One root `or`, one `where` per branch, each branch calling `register_diagnostic` itself. This works: the branches are
independent and each keeps its own span.

| Branch | Pattern | Matched on the first attempt |
| --- | --- | --- |
| `Promise.resolve` | `` `Promise.resolve($a, $b)` `` | yes, span 3:10-3:43 |
| `.then()` | `` `$recv.then()` `` | yes, span 7:10-7:39 |
| `.catch` | `` `$recv.catch($a, $b)` `` | yes, span 11:10-11:67 |
| `.finally` | `` `$recv.finally($a, $b)` `` | yes, span 15:10-15:68 |

The argument count is literal because the snippet fixes it: a call with a different number of arguments is a different
syntax tree, so no counting runs at match time and a spread argument matches no branch.

## The executor branch, which took three rounds

Round one, four shapes over an anonymous function expression, on a file that contains
`new Promise(function (resolve, reject, extra) { work(resolve, reject); })`:

| Pattern | Hits |
| --- | --- |
| `` `function ($a, $b, $c) $body` `` | 0 |
| `` `function ($$$params) $body` `` | 0 |
| `` `function $params $body` `` | 0 |
| `` `($a, $b, $c) => $body` `` | 0 |
| `` `{ $$$body }` `` | 0 |
| `` `new Promise($args)` `` | 1 |

So the construct is reachable and the executor inside it is not. An anonymous function expression, a parameter list and
a block are all unreachable from a snippet in this dialect, which is a second failure mode next to the case-label limit
of issue #25: not a position the pattern cannot name, but a node the snippet grammar does not match.

Round two, the anchor plus a regex over the executor node. These are the constraints that separate a full match from a
search, all four run on the same file:

| Constraint over `$fn` in `` `new Promise($fn)` `` | Hits |
| --- | --- |
| `r"."` | 0 |
| `r"function"` | 0 |
| `r"^function"` | 0 |
| `r"[\s\S]*"` | 1, span 19:22-21:4 |
| `r"[\s\S]*function[\s\S]*"` | 1, span 19:22-21:4 |

The regex constraint is a full match over the node text. A pattern that has to tolerate the rest of the node therefore
has to swallow it, which is why the shipped alternatives start at the first character and end with `[\s\S]*$`.

Round three, the shipped two alternatives, on three files:

| File | Content beyond the fixtures | Hits | Lines |
| --- | --- | --- | --- |
| `positive.js` | none | 1 | 19 |
| `negative.js` | none | 0 | none |
| shape file | `new Promise((resolve, reject, extra) => work(resolve, reject))`, `new Promise(async function (resolve, reject, extra) { ... })` | 2 | 2, 5 |

The shape file also holds `new Promise((resolve) => resolve(work()))`, `new Promise(function (resolve) { ... })` and
`new Promise(function (resolve, reject) { ... })`, none of which report, in either spelling. The shipped alternatives:

```grit
r"^(?:async\s+)?function\s*\*?\s*[^(]*\([^)]*,[^)]*,[^)]*\)[\s\S]*$",
r"^(?:async\s*)?\([^)]*,[^)]*,[^)]*\)\s*=>[\s\S]*$",
```

Two commas between the parentheses mean a third parameter. A default value that itself contains a comma inside a nested
call, `(a = f(1, 2), b, c)`, closes the parameter list early and stays silent, which is a false negative and is recorded
as one on the rule page.

## Span

The four call branches report the call expression, receiver included; the dialect has no node for a member call without
its receiver, and prefer-then-catch already reports the same shape. The executor branch reports the executor node, which
starts at `function` or at `(` on line 19 and contains the parameter list. S2 of the issue asks for a span that covers
the parameter list; this span covers it and starts on the same line, and binding the parameter list alone is not
possible, per round one.

## RED, then GREEN

```text
node --test test/rules/valid-params.test.js   exit 1   # tests 4  # pass 0  # fail 4
node --test test/manifest.test.js             exit 1   # tests 2  # pass 1  # fail 1
  error: 'validParams: missing rule file ./rules/valid-params.grit'
```

The first assertion failed with `expected 5 diagnostics, got 0: []`, which is the RED of the rule itself; the manifest
test failed on the missing file. After the rule file:

```text
node --test test/rules/valid-params.test.js   exit 0   # tests 4  # pass 4  # fail 0
node --test test/manifest.test.js             exit 1   # tests 2  # pass 1  # fail 1
  error: 'validParams: missing documentation page docs/rules/valid-params.md'
```

The documentation page ships in the same commit as the rule file, because the manifest test refuses an entry without a
page. After the page:

```text
node --test test/rules/valid-params.test.js   exit 0   # pass 4
node --test test/manifest.test.js             exit 0   # pass 2
```

## Exit codes

Both modes, both fixtures, with the fixture-local config that enables only this plugin key:

| Command | Exit code | Diagnostics |
| --- | --- | --- |
| `biome lint test/fixtures/valid-params/positive.js` | 0 | 5, on lines 3, 7, 11, 15 and 19 |
| `biome lint --error-on-warnings test/fixtures/valid-params/positive.js` | 0 | the same 5 |
| `biome lint --error-on-warnings test/fixtures/valid-params/negative.js` | 0 | 0 |
| `biome lint .` from the package root | 0 | none |

`info` never changes an exit code, in either mode. That is S8 of the issue turned into an observation.

## Plugin inventory

```text
biome inspect plugins
  i The configuration enables 21 plugin rules.
  - validParams (listed directly)
```

The count is 21 because the package registers 20 rules before this one in its own `biome.json` plus this one. The issue
body predicts "lists `validParams` as listed directly", which holds; it does not predict a number here, unlike the
previous issue.

## Fixture gate

```text
valid-params/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok
valid-params/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 42 files checked, 0 failures
```

The gate promotes the rule to `error` in a temporary copy, which is why the positive fixture exits 1 there while the
shipped `info` severity exits 0 everywhere else.
