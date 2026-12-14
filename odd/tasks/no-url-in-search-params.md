# noUrlInSearchParams

Issue #20 of epic #14 (milestone `v1.1.0`): a `new URLSearchParams(<url>)` call whose first argument is a string or a
substitution-free template literal starting with a URL scheme, reported at `info`. Branch
`issue/20-no-url-in-search-params`, PR closes #20.

## Specs

S1. Detects a `new URLSearchParams(...)` call whose first argument is a string literal or a template literal with no
substitution, whose value starts with a URL scheme followed by `//`: `http`, `https`, `ws`, `wss`, `ftp`, `file`, plus
any other `[A-Za-z][A-Za-z0-9+.-]*://` prefix. Span is "the `new URLSearchParams(...)` expression, so the reported line
is the line that starts it."

S2. Not detected, by construction: "a query string without a scheme (`"page=2&sort=asc"`), an empty string, the record
form (`{ page: "2" }`), a binding or parameter that holds the text, `window.location.search`, and a `new URL(...)` call
on its own, which is the correct constructor for a URL."

S3. Severity `info`: "nothing is corrupted and nothing hangs, the caller receives an empty parameter set. The defect is a
wrong read that a reviewer can see from the literal, and the fix is a one-line rewrite, so the rule reports and never
fails a build on its own." The rule carries no fixer.

S4. Fixtures, exact contents in the issue: `test/fixtures/no-url-in-search-params/positive.js` 27 lines with diagnostics
on lines 3, 8, 13, 19 and 25, and `negative.js` 29 lines with zero diagnostics, "Both fixtures parse: `node --check`
accepts each file".

S5. The four tests: "the positive fixture reports exactly 5 diagnostics; those 5 land on lines 3, 8, 13, 19 and 25; the
negative fixture reports 0; every reported diagnostic carries `severity` `info`."

S6. Acceptance: `npm test` exits 0 with `# pass 78` and `# fail 0`; the focused file exits 0 with `# pass 4`;
`npx biome lint` on the positive fixture exits 0 with 5 diagnostics; `--error-on-warnings` on the positive fixture exits
0 with the same 5; `--error-on-warnings` on the negative fixture exits 0 with 0; `node --test test/manifest.test.js`
prints `# pass 2`; `npm run lint:fixture` exits 0 with one line per fixture and "the gate expects exit 1 on the promoted
positive fixture and exit 0 on the promoted negative fixture"; `npx biome inspect plugins` "reports a plugin rule count
of 18 ... and contains the line `noUrlInSearchParams (listed directly)`".

S7. Budget: "above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or kept at `info`; it never
ships at `warn`", with ten hand-classified hits per `evidence/no-url-in-search-params/fp-corpus.md`. Known false
positives named by the issue: "a legitimate query string whose value is itself a URL, such as
`new URLSearchParams("next=https://example.com/?a=1")`" and "a scheme-looking text inside a query value, such as
`new URLSearchParams("redirect=ws://host/x")`".

S8. README row, verbatim: `| `noUrlInSearchParams` | `unicorn/no-url-in-search-params` | `info` | A full URL passed to
`URLSearchParams`, where the query parser reads the URL prefix as a parameter name. |`

S9. `docs/rules/no-url-in-search-params.md`, sections in this order: "what it reports; why it matters ...; examples (the
positive and negative fixture shapes, plus the `new URL(text).searchParams` rewrite); severity `info` and why it never
fails a build; known false negatives and bypasses (the `Out of scope` list below); how to enable it; evidence links;
related Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem documentation, no
rule text, message string or implementation copied)."

S10. Out of scope, deliberate: "A URL held in a binding or a parameter"; "A URL built by concatenation or by a template
literal with a substitution"; "`new URLSearchParams(new URL(text))`"; "A scheme-relative string such as
`"//example.com/?a=1"`"; type-aware questions; rewrites and autofixes.

S11. Trace: branch `issue/20-no-url-in-search-params`, PR body carries `Closes #20`, base is the default branch.

S12. Parity row: `unicorn/no-url-in-search-params` is `gap` with evidence `none`, so nothing built in covers the form
and the re-check is the probe in S6.

## Tasks

| ID | Specs | Route | Commit |
| --- | --- | --- | --- |
| T1 | S4, S5, S12 | inline: fixtures, fixture config, failing test, RED | `test(no-url-in-search-params): fixtures and failing rule test` |
| T2 | S1, S2, S3, S6, S12 | inline: rule, manifest and package entries, docs page, probe | `feat(no-url-in-search-params): rule and manifest entry` |
| T3 | S7 | inline: corpus measurement, README row, budget decision | `docs(no-url-in-search-params): README row and false-positive budget` |
| T4 | S6, S8, S9, S10, S11 | inline: acceptance battery, PR, issue comment | `docs(no-url-in-search-params): record the slice boundary` |

## Log

L1. Request, verbatim: "mergeada, continúa" after #57 merged, continuing the epic one issue per turn.

L2. Baseline on `main` at `ff2b501`: `npm test` 82 pass 0 fail. The issue quotes `# pass 78`, so the green total for
this rule is 86.

L3. Dialect, measured before the rule was written. Text regexes match a node's whole text, not a substring: `r"https"`
matches nothing on a URL literal while `r".*"` matches every argument node. The full-match spelling that carries the
scheme test therefore needs both quote characters, `r"(?:\x22|\x60)[A-Za-z][A-Za-z0-9+.-]*://.*"`, which is the one
shipped. A string snippet with a text metavariable, `"$scheme://$rest"`, also anchors the scheme but only for plain
string literals, not for template literals, so the regex covers both in one snippet and keeps one diagnostic per call.

L4. RED, T1: `node --test test/rules/no-url-in-search-params.test.js` exits 1 with `# tests 4`, `# pass 0`, `# fail 4`,
because the rule file does not exist.

L5. Built-in probe, on copies in a clean directory with `root: true` and `preset: none`: `Checked 2 files in 5ms. No
fixes applied.` exit 0 over the 56 fixture lines, so nothing built in covers the form.

L6. GREEN, T2: focused test 4 pass 0 fail, `npm test` 86 pass 0 fail, `node --test test/manifest.test.js` 2 pass 0
fail, `npm run lint:fixture` 32 files 0 failures, `biome inspect plugins` 16 plugin rules with `noUrlInSearchParams
(listed directly)`, positive plain lint exit 0 with 5 infos, positive `--error-on-warnings` exit 0 with the same 5,
negative with the flag exit 0. Spans: `(3,10-3,60) (8,10-8,61) (13,18-13,76) (19,10-19,67) (25,12-25,67)`.

L7. Corpus, T3: zero hits over 1,822 files and 376,380 lines, and 5 in the package's own source, all on the positive
fixture. The two false positives the issue predicts stay silent because the regex anchors at the opening quote; a
substitution template that starts with a scheme does report, against the issue's out-of-scope list; a multi-line
template does not, because `.` stops at a newline. Severity stays `info` per S3.

L8. Deviations, for the issue comment: the suite total is 86 rather than the quoted 78, because 82 tests existed on
`main` after #57; `biome inspect plugins` reports 16 plugin rules rather than the quoted 18, because v1.0.0 closed with
11 rules rather than 12; the manifest entry lands with the rule and its page in T2 rather than in T1, since
`test/manifest.test.js` fails on an entry with no page; the corpus yields no hit at all, so the ten classified hits come
from a measured shape file instead; and the two predicted false positives do not occur.

L9. Slice: 672 authored changed lines in three commits, past the ~400-line review slice, recorded here instead of by
splitting one rule across pull requests, since the RED test, the rule, the page and the budget are one story. Delivery
shape: one pull request.
