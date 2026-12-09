# preferStringRepeat (unicorn/prefer-string-repeat)

## Pattern

```grit
language js;

`$literal` as $node where {
  $node <: or {
    r"^\"(?: ){3,}\"$",
    r"^\"(?:\\t){3,}\"$",
    r"^\"(?:\\n){3,}\"$",
    r"^\"(?:\\r){3,}\"$",
    r"^\"(?:\\f){3,}\"$"
  },
  register_diagnostic(
    span = $node,
    message = "Use `String#repeat()` for repeated whitespace.",
    severity = "info"
  )
}
```

Upstream reports a string literal that is the same single character repeated three or more times
(`rules/prefer-string-repeat.js`). The engine has no string-literal predicate, so the check is a regex over the
literal's source text: a quoted run of three or more spaces, tabs, newlines, carriage returns or form feeds.
Capture groups are unusable in an `r"..."` predicate (they raise `regex pattern matched 1 variables, but
expected 0` instead of matching), so every group is non-capturing, and the quotes have to be escaped.

## Proof of firing

| Fixture | Diagnostics | Lines |
| --- | --- | --- |
| `fixtures/prefer-string-repeat/positive.js` | 4 | 1, 2, 3, 4 |
| `fixtures/prefer-string-repeat/negative.js` | 0 | - |
| `fixtures/tpl/positive.js` | 1 | 2 |

```js
// positive.js
const indent = "    ";
const gap = "\t\t\t";
const many = "   ";
const nl = "\n\n\n";
```

```js
// negative.js
const space = " ";
const word = "aba";
const mixed = " \t ";
const two = "  ";
const dynamic = `${count}`;
const single = "\t";
```

The third fixture pins a known false negative. It contains a template literal of four spaces on line 1 and the
string literal `"    "` on line 2, and the pattern reports exactly 1 diagnostic, at line 2: template literals are
not matched even though upstream reports them.

```bash
cd /tmp/gritprobe/probe
./node_modules/.bin/biome lint --config-path=runs/prefer-string-repeat/biome.json --reporter=json fixtures/prefer-string-repeat/positive.js
./node_modules/.bin/biome lint --config-path=runs/prefer-string-repeat/biome.json --reporter=json fixtures/prefer-string-repeat/negative.js
./node_modules/.bin/biome lint --config-path=runs/prefer-string-repeat/biome.json --reporter=json fixtures/tpl/positive.js
```

## Raw counts

| Item | Value |
| --- | --- |
| Corpus hits | 0 |
| Files with hits | 0 |
| Files linted | 69 |
| Lines linted | 7,864 |

A measured zero from a pattern that reported 4 diagnostics on its positive fixture in the same session.

## Rates

- Hits per file on average: 0 / 69 = **0.0000**, threshold 3, pass.
- Hits per 1,000 lines: 0 / 7,864 x 1,000 = **0.0000**, threshold 5, pass.

## Classified hits

No corpus hit exists, so nothing could be classified: **0/0** classified hits.

## Verdict

`unmeasured` - density is 0 / 69 = **0.0000** per file (threshold 3) and 0 / 7,864 x 1,000 = **0.0000** per
1,000 lines (threshold 5), so both hit-rate thresholds pass trivially, while precision has no sample at all:
**0/0** classified hits. An independent grep for a double-quoted run of three or more spaces, or of repeated
tabs, returns no line in any of the 69 linted files, so the zero does not rest on the pattern's coverage alone;
the template-literal gap noted above would in any case leave a templated run uncounted. Zero hits is not
evidence of false positives, so the corpus neither admits nor excludes this candidate. A larger corpus is the
only way to decide it; the pattern and its fixture proof stand.

## Known pattern limits

- Template literals are not matched (measured above): a false negative against upstream.
- Only the five whitespace characters are covered, and only at three or more repetitions. Upstream also reports
  other repeated characters; leaving them out keeps the false-positive surface small.
- Because the check is textual, a concatenated literal (`"  " + "  "`) is a false negative.
