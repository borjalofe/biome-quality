# noArrayFillWithReferenceType: probe

Every transcript below was produced in this repository with the pinned `@biomejs/biome` 2.6.10 from `devDependencies`.

## RED, before the rule file exists

```console
$ node --test test/rules/no-array-fill-with-reference-type.test.js
# tests 4
# suites 0
# pass 0
# fail 4
```

All four fail on the same assertion, `error: 'no diagnostics to check'` or a diagnostic count of 0, because the rule
file the fixture config names does not exist yet.

## Nothing built in covers the form

The fixtures are copied to a directory with no local `biome.json`, and a `root: true` config with only
`linter.rules.preset: "none"` lints them:

```console
$ cat /tmp/b19/builtin/biome.json
{
  "root": true,
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}

$ node node_modules/@biomejs/biome/bin/biome lint --reporter=summary files/positive.js files/negative.js
Checked 2 files in 3ms. No fixes applied.
$ echo $?
0
```

56 lines, no diagnostic, exit 0. The first attempt at this probe was invalid and is recorded here so the difference is
not mistaken for coverage: linting the fixture files in place with `--config-path` still loaded the fixture-local
`biome.json`, which names the plugin, and Biome exited 1 with "Biome manifest does not export rule
noArrayFillWithReferenceType" instead of reporting on the corpus.

## Only the plugin runs on the reported lines

```console
$ biome lint --profile-rules test/fixtures/no-array-fill-with-reference-type/positive.js
test/fixtures/no-array-fill-with-reference-type/positive.js:3:16 plugin
test/fixtures/no-array-fill-with-reference-type/positive.js:10:3 plugin
test/fixtures/no-array-fill-with-reference-type/positive.js:16:3 plugin
test/fixtures/no-array-fill-with-reference-type/positive.js:23:5 plugin
test/fixtures/no-array-fill-with-reference-type/positive.js:30:10 plugin
Rule execution time (does not include any preprocessing)
   776.140µs   776.140µs   776.140µs   776.140µs      1  plugin/biome-quality/noArrayFillWithReferenceType
```

One rule executes, the plugin, on the five expected lines.

## The dialect shape

The rule is one snippet per call arity over `$recv.fill($a)`, `$recv.fill($a, $start)` and
`$recv.fill($a, $start, $end)`, with the member name literal, so a two-argument call is not matched by the
one-argument snippet and a computed member is not matched at all. Each arity carries the same guard:

```grit
$a <: or { `[$item]`, `{ $prop }`, `new $ctor($arg)` },
register_diagnostic(span = $call, message = "...", severity = "warn")
```

Measured with scratch rules and a ten-line probe file:

- `[$item]` matches an array literal of any length, `[]` and `[0, 0]` alike; `{ $prop }` likewise matches `{}`,
  `{ a: 1 }` and `{ ...base }`; `new $ctor($arg)` matches `new Map()`, `new Foo(a, b)` and `new Array(3)`. The dialect
  binds the whole element, property or argument list to the single metavariable.
- The variadic spelling `[$...items]` and `new $ctor($...args)` match nothing at all, and text regexes on the argument
  node, `$a <: r"^\s*\["`, match nothing either. A snippet is the only working form.
- Silent as intended: `fill(0)`, `fill("pending")`, `fill(factory())`, `values.fill()`, `fill(template)`, `fill(y[0])`,
  `fill([1][0])`, `fill(() => [])`, `fill(function () { return []; })` and `fill(cond ? [] : {})`.
- Arity: the one-argument snippet stays silent on `fill([], 1)` and `fill([], 1, 2)`, and the three snippets together
  report all of `fill([])`, `fill([], 1)` and `fill([], 1, 2)`.

## GREEN

```console
$ node --test test/rules/no-array-fill-with-reference-type.test.js
# pass 4
# fail 0

$ biome lint test/fixtures/no-array-fill-with-reference-type/positive.js
Checked 1 file in 20ms. No fixes applied.
Found 5 warnings.
$ echo $?
0

$ biome lint --error-on-warnings test/fixtures/no-array-fill-with-reference-type/positive.js
× Some warnings were emitted while running checks.
Found 5 warnings.
$ echo $?
1

$ biome lint --error-on-warnings test/fixtures/no-array-fill-with-reference-type/negative.js
Checked 1 file in 14ms. No fixes applied.
$ echo $?
0
```

The five spans, read from the JSON reporter:

| Line | Span start | Span end |
| --- | --- | --- |
| 3 | `3:16` | `3:41` |
| 10 | `10:3` | `10:17` |
| 16 | `16:3` | `16:24` |
| 23 | `23:5` | `23:21` |
| 30 | `30:10` | `30:41` |

Line 3 underlines `new Array(count).fill([])` including its receiver; line 30 underlines
`buckets.fill({ size, hits: 0 })` and stops before `.slice(0, size)`, which is the call expression the span names.

```console
$ biome inspect plugins
The configuration enables 15 plugin rules.
- noArrayFillWithReferenceType (listed directly)

$ node --test test/manifest.test.js
# pass 2
# fail 0

$ npm run lint:fixture
fixture gate: 30 files checked, 0 failures

$ npm test
# pass 82
# fail 0
```

The plugin count is 15: the 14 rules shipped before this one plus this rule. The issue quotes 17 from a plan written
against a 12-rule v1.0.0; the delta is recorded on the issue.

## Config and manifest entries

```json
{
  "$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
  "root": false,
  "plugins": ["biome-quality/noArrayFillWithReferenceType"],
  "linter": { "rules": { "preset": "none" } }
}
```

`test/fixtures/no-array-fill-with-reference-type/biome.json`, and the manifest entry:

```json
{ "noArrayFillWithReferenceType": "./rules/no-array-fill-with-reference-type.grit" }
```
