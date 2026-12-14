# noUrlInSearchParams: probe

What the rule must do, what Biome 2.6.10 does without it, and which spellings of the pattern work in this dialect. Every
transcript below is a real run, in order.

## RED, before the rule existed

```console
$ node --test test/rules/no-url-in-search-params.test.js
not ok 1 - the positive fixture reports exactly 5 diagnostics
not ok 2 - the 5 diagnostics land on lines 3, 8, 13, 19 and 25
not ok 3 - the negative fixture reports 0 diagnostics
not ok 4 - every diagnostic carries severity info
# tests 4
# pass 0
# fail 4
```

The fixture config names `biome-quality/noUrlInSearchParams`, so without the rule file Biome cannot load the manifest
and every assertion fails at once.

## Built-in coverage, with the plugin removed

The fixtures live next to their own `biome.json`, which names the plugin, so the probe runs on copies in a clean
directory with a `root: true` config and `preset: none`. Passing `--config-path` at the fixture location is not enough:
Biome still loads the sibling config and exits 1 with a manifest error instead of reporting.

```console
$ cat /tmp/b20/builtin/biome.json
{
	"$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
	"root": true,
	"linter": { "rules": { "preset": "none" } }
}

$ cd /tmp/b20/builtin && biome lint --reporter=summary files
Checked 2 files in 5ms. No fixes applied.
exit 0
```

56 lines, 0 diagnostics, no errors: nothing built in carries this concept, which matches the parity row `gap` with
evidence `none`.

## Dialect: a regex must match the node's whole text

The scheme test cannot be a substring search. `r` patterns match the node text in full, so an anchored prefix alone
returns nothing. Measured on a probe file with `https://`, a template literal, `page=2&sort=asc`, `""`, the record form,
a parameter, `new URL(...)`, `file:///` and `//example.com/`:

| Argument test, inside `` `new URLSearchParams($a)` as $n `` | Matching lines |
| --- | --- |
| `$a <: r"^[A-Za-z][A-Za-z0-9+.-]*://"` | none |
| `$a <: r"^\x22?[A-Za-z][A-Za-z0-9+.-]*://"` | none |
| `$a <: r"https"` | none |
| `$a <: r".*"` | every argument node |
| `$a <: includes "://"` | the `https://` and the `file:///` literal |
| `$a <: r"\x22[A-Za-z][A-Za-z0-9+.-]*://.*"` | the `https://` and the `file:///` literal |
| `$a <: r"(?:\x22|\x60)[A-Za-z][A-Za-z0-9+.-]*://.*"` | the `https://` literal, the template literal and the `file:///` literal |

The last row is the shipped spelling: a full match that starts at the quote, accepts either quote character so a
substitution-free template literal is covered by the same pattern, and leaves the scheme open. It excludes the
scheme-relative `//example.com/` string, which has no scheme, and every query string with no `://` in it.

`.` does not cross a newline, so a template literal that spans lines and only starts with a scheme is not reported. That
is a boundary of the spelling, recorded rather than worked around.

## GREEN, after the rule and the entries

```console
$ node --test test/rules/no-url-in-search-params.test.js
# tests 4
# pass 4
# fail 0

$ npm test
# pass 86
# fail 0

$ node --test test/manifest.test.js
# pass 2
# fail 0
```

```console
$ biome lint test/fixtures/no-url-in-search-params/positive.js
Found 5 infos.
exit 0

$ biome lint --error-on-warnings test/fixtures/no-url-in-search-params/positive.js
Found 5 infos.
exit 0

$ biome lint --error-on-warnings test/fixtures/no-url-in-search-params/negative.js
Checked 1 file in 20ms. No fixes applied.
exit 0

$ npm run lint:fixture
fixture gate: 32 files checked, 0 failures
```

The `info` row of the severity matrix in `plan/00-discovery.md` holds: the flag changes nothing, so the rule never fails
a build on its own.

## Spans

Read from the JSON reporter on the positive fixture:

| Line | Span | Covers |
| --- | --- | --- |
| 3 | `(3,10-3,60)` | `new URLSearchParams("https://example.com/?page=2")` |
| 8 | `(8,10-8,61)` | `new URLSearchParams(` + backtick + `http://api.local/v1?limit=10` + backtick + `)` |
| 13 | `(13,18-13,76)` | the call, after `const params = ` |
| 19 | `(19,10-19,67)` | `new URLSearchParams("ws://feed.example/socket?token=abc")` |
| 25 | `(25,12-25,67)` | the call, stopping before `.get("q")` |

## The plugin is the only rule that fires on those lines

```console
$ biome lint --profile-rules test/fixtures/no-url-in-search-params/positive.js
test/fixtures/no-url-in-search-params/positive.js:3:10 plugin
test/fixtures/no-url-in-search-params/positive.js:8:10 plugin
test/fixtures/no-url-in-search-params/positive.js:13:18 plugin
test/fixtures/no-url-in-search-params/positive.js:19:10 plugin
test/fixtures/no-url-in-search-params/positive.js:25:12 plugin

     4.988ms     4.988ms     4.988ms     4.988ms      1  plugin/biome-quality/noUrlInSearchParams
```

## Entries

```console
$ biome inspect plugins
  i The configuration enables 16 plugin rules.
  - noUrlInSearchParams (listed directly)
```

```json
{ "noUrlInSearchParams": "./rules/no-url-in-search-params.grit" }
```

```json
{
  "plugins": ["biome-quality/noUrlInSearchParams"]
}
```

The 16 is 11 from v1.0.0 plus the five v1.1.0 rules up to and including this one; the issue quotes 18 from a 12-rule
v1.0.0 baseline. The fixtures keep `"linter": {"rules": {"preset": "none"}}` next to the plugin entry so only this rule
reports on them; a consumer keeps whatever preset it already has.
