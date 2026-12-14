# noUrlInSearchParams

A full URL handed to `new URLSearchParams(...)`, where the query parser reads the scheme and path as a parameter name.

## What it reports

The rule reports a `new URLSearchParams(...)` call whose first argument is a string literal or a template literal with no
substitution, and whose text starts with a URL scheme followed by `//`:

| Shape | Example |
| --- | --- |
| a string literal | `new URLSearchParams("https://example.com/?page=2")` |
| a template literal with no substitution | ``new URLSearchParams(`http://api.local/v1?limit=10`)`` |
| a string that reaches a binding before it is read | `const params = new URLSearchParams("https://shop.example/items?sort=asc")` |
| a scheme that is not http | `new URLSearchParams("ws://feed.example/socket?token=abc")` |
| the same inside a method body or a chain | `new URLSearchParams("https://example.com/search?q=kit").get("q")` |

The scheme itself stays open: `http`, `https`, `ws`, `wss`, `ftp` and `file` are all covered, and so is any other prefix
shaped like `[A-Za-z][A-Za-z0-9+.-]*://`.

The diagnostic span is the `new URLSearchParams(...)` expression, so the reported line is the line where the call
starts, and a chained read such as `.get("q")` is not underlined.

Not reported: a query string with no scheme, `"page=2&sort=asc"`; an empty string; the record form,
`{ page: "2" }`; a binding or a parameter that holds the text, `new URLSearchParams(search)`; a location query string,
`window.location.search`, which is already a query string; and `new URL(url)`, which is the constructor that parses a
URL.

## Why it matters

`URLSearchParams` splits its argument at the first `=`, percent-encodes what it does not recognise, and never looks for
a scheme. Handed `"https://example.com/?page=2"` it produces one pair whose name is `https://example.com/?page` and whose
value is `2`, so `get("page")` returns `null`.

The call succeeds, the object is not empty, and nothing throws: the failure appears at the later read, in a different
line, as a missing parameter or a page that renders its default. Debugging starts at the read, which is correct code.

## Examples

```js
// Reported: the URL becomes one parameter name, so get("page") is null.
export function pageParams() {
  return new URLSearchParams("https://example.com/?page=2");
}

// Preferred: the URL is parsed as a URL, and its own parameters are read.
export function pageParams(url) {
  return new URL(url).searchParams;
}
```

```js
// Reported: a template literal without substitutions holds the same text.
export function apiParams() {
  return new URLSearchParams(`http://api.local/v1?limit=10`);
}

// Preferred.
export function apiParams(url) {
  return new URL(url).searchParams;
}
```

When the text is a URL string the code already holds, `new URL(text).searchParams` is the one-call rewrite. When the
intent really is to build a query string, the argument should be the query string itself, `"page=2&sort=asc"`, which the
rule leaves alone.

## Severity and exit codes

The rule ships at `info`: the call does what its specification says, the result is local to one expression, nothing is
corrupted and nothing hangs. The caller receives an empty parameter set, the defect is visible from the literal, and the
fix is a one-line rewrite, so the rule reports and never fails a build on its own.

| Command | `info` |
| --- | --- |
| `biome lint file.js` | exit 0 |
| `biome lint --error-on-warnings file.js` | exit 0 |

The fixture gate in this repository still exercises the failure path: it promotes the rule to `error` in a temporary copy
and asserts that the positive fixture then exits 1, so the diagnostic list is proven without shipping a gate at `info`.

## Known false negatives and bypasses

- A URL held in a binding or a parameter, `const link = "https://x/"; new URLSearchParams(link)`. A syntax pattern cannot
  resolve the value, so this is the main declared false negative.
- A URL built by concatenation, `new URLSearchParams(base + "/?a=1")`.
- A template literal whose text does not start with the scheme, ``new URLSearchParams(`${base}/?a=1`)``, for the same
  reason. A template literal that does start with one, ``new URLSearchParams(`https://x/${id}`)``, is reported: the text
  is still a URL handed to the query parser, so the defect is the same and so is the rewrite.
- A template literal that spans lines and only starts with a scheme on its first line, because the pattern's `.` stops at
  a newline.
- `new URLSearchParams(new URL(text))`, which stringifies the URL and carries the same defect but passes a different
  argument node.
- A scheme-relative string such as `"//example.com/?a=1"`, which has no scheme token to test.
- Type-aware questions of any kind: a GritQL plugin receives no type checker, so a `URLSearchParams` binding from another
  realm or a wrapper class is invisible to the pattern.
- Rewrites and autofixes: this release ships diagnostics only, so the change is applied by hand.

## Known false positives

None measured. The test anchors at the opening quote, so a scheme that appears after a `=` at the start of the text does
not match, and the two shapes a prefix search would report stay silent:

- A legitimate query string whose value is itself a URL,
  `new URLSearchParams("next=https://example.com/?a=1")`, which is a correct call.
- A scheme-looking text inside a query value, `new URLSearchParams("redirect=ws://host/x")`, for the same reason.

One shape is debatable rather than false: a string literal that holds a URL because a caller later appends query text to
it. At the call site the text is a URL handed to the query parser, so it carries the defect, and the report points at the
line that will break when the text is read as a query string.

## How to enable it

```json
{
  "plugins": ["biome-quality/noUrlInSearchParams"]
}
```

Install with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10,
the version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

- `test/fixtures/no-url-in-search-params/positive.js` and `negative.js`: five reported shapes and six that stay silent.
- `test/rules/no-url-in-search-params.test.js`: the four assertions on count, lines, negative output and severity.
- `evidence/no-url-in-search-params/probe.md`: the built-in check, the dialect shape, the RED run and the exit codes.
- `evidence/no-url-in-search-params/fp-corpus.md`: hits per file, hits per 1,000 lines and the classified hits.

## Related Biome rules

None. The parity row `unicorn/no-url-in-search-params` in `plan/parity-table.tsv` is a `gap` with no closer candidate,
and `biome lint` with the `preset` set to `none` over the fixtures reports nothing, so nothing built in covers the form.

## Licensing

The concept is reused from the ESLint ecosystem documentation and the parity row. No rule text, message string or
implementation is copied; the pattern in `rules/no-url-in-search-params.grit` is written for this package's dialect.
