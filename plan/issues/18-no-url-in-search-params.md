---
key: no-url-in-search-params
title: [UPDATE] Add noUrlInSearchParams rule (parity: unicorn/no-url-in-search-params)
labels: rule, parity
milestone: v1.1.0
---

# noUrlInSearchParams

## Context

`new URLSearchParams(text)` parses `text` as a query string, never as a URL. A full URL handed to it is split at the
first `=`, so the scheme and the path become part of a parameter name: `new URLSearchParams("https://example.com/?page=2")`
yields one pair whose name is `https://example.com/?page` and whose value is `2`, and `get("page")` returns `null`. The
call is valid, the object is non-empty, and the failure only shows when a later read comes back empty. Reading a URL
needs `new URL(text).searchParams` instead. Biome 2.6.10 reports nothing on the form.

## Scope

Detects a `new URLSearchParams(...)` call whose first argument is a string literal or a template literal with no
substitution, and whose value starts with a URL scheme followed by `//`: `http`, `https`, `ws`, `wss`, `ftp` and
`file`, plus any other `[A-Za-z][A-Za-z0-9+.-]*://` prefix. Forms in the fixture set: a plain string literal, a
template literal, an argument that reaches a binding before it is read, a non-http scheme, and a call inside a method
body.

The diagnostic span is the `new URLSearchParams(...)` expression, so the reported line is the line that starts it.

Not detected, by construction: a query string without a scheme (`"page=2&sort=asc"`), an empty string, the record form
(`{ page: "2" }`), a binding or parameter that holds the text, `window.location.search`, and a `new URL(...)` call on its
own, which is the correct constructor for a URL.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `info`, with the argument that the call does what its specification says and the result is local to one
expression: nothing is corrupted and nothing hangs, the caller receives an empty parameter set. The defect is a wrong
read that a reviewer can see from the literal, and the fix is a one-line rewrite, so the rule reports and never fails a
build on its own. Under the measured matrix in `plan/00-discovery.md`, `info` exits 0 with and without
`--error-on-warnings`; the CI fixture gate lints a severity-promoted copy instead (S6). The rule reports only; it
carries no fixer.

## Cases

Fixture files live at `test/fixtures/no-url-in-search-params/positive.js` and
`test/fixtures/no-url-in-search-params/negative.js`, with the exact contents below. Every line number in this table was
read back from the written fixture with `nl -ba`, not counted by hand.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return new URLSearchParams("https://example.com/?page=2");` | reports line 3 of the fixture | the URL becomes one parameter name and `get("page")` is `null` |
| positive, file line 8 | ``return new URLSearchParams(`http://api.local/v1?limit=10`);`` | reports file line 8 | a template literal without substitutions holds the same text |
| positive, file line 13 | `const params = new URLSearchParams("https://shop.example/items?sort=asc");` | reports file line 13 | the reported line is where the call starts, not the read that follows |
| positive, file line 19 | `return new URLSearchParams("ws://feed.example/socket?token=abc");` | reports file line 19 | a non-http scheme is parsed the same way |
| positive, file line 25 | `return new URLSearchParams("https://example.com/search?q=kit").get("q");` | reports file line 25 | the call is reported inside a method and inside a chain |
| negative, file line 3 | `return new URLSearchParams("page=2&sort=asc");` | no diagnostic | a query string without a scheme is the correct argument |
| negative, file line 8 | `return new URLSearchParams("");` | no diagnostic | an empty string has nothing to parse |
| negative, file line 13 | `return new URLSearchParams({ page: "2", sort: "asc" });` | no diagnostic | the record form never goes through string parsing |
| negative, file line 18 | `return new URLSearchParams(search);` | no diagnostic | a binding is outside this syntactic shape |
| negative, file line 23 | `return new URLSearchParams(window.location.search);` | no diagnostic | a location query string is already a query string |
| negative, file line 28 | `return new URL("https://example.com/?page=2");` | no diagnostic | a URL constructor call is the correct form, not this defect |

`test/fixtures/no-url-in-search-params/positive.js` (27 lines, diagnostics on lines 3, 8, 13, 19, 25):

```js
// Case 1: a full URL is parsed as a query string and percent-encoded.
export function pageParams() {
  return new URLSearchParams("https://example.com/?page=2");
}

// Case 2: the same defect through a template literal with no substitution.
export function apiParams() {
  return new URLSearchParams(`http://api.local/v1?limit=10`);
}

// Case 3: the URL string reaches a binding before it is read back.
export function sortParams() {
  const params = new URLSearchParams("https://shop.example/items?sort=asc");
  return params.get("sort");
}

// Case 4: a non-http scheme is parsed the same way.
export function feedParams() {
  return new URLSearchParams("ws://feed.example/socket?token=abc");
}

// Case 5: the call inside a method body, read immediately.
export class Search {
  query() {
    return new URLSearchParams("https://example.com/search?q=kit").get("q");
  }
}
```

`test/fixtures/no-url-in-search-params/negative.js` (29 lines, zero diagnostics):

```js
// A query string with no scheme is the correct argument.
export function paged() {
  return new URLSearchParams("page=2&sort=asc");
}

// An empty string has nothing to parse.
export function empty() {
  return new URLSearchParams("");
}

// The record form never goes through string parsing.
export function record() {
  return new URLSearchParams({ page: "2", sort: "asc" });
}

// A binding that holds a search string is outside this syntactic shape.
export function forwarded(search) {
  return new URLSearchParams(search);
}

// A location query string is already a query string.
export function current() {
  return new URLSearchParams(window.location.search);
}

// A URL is constructed, not handed to the search params parser.
export function base() {
  return new URL("https://example.com/?page=2");
}
```

Both fixtures parse: `node --check` accepts each file when copied to `.mjs` in a system temp directory.

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^unicorn/no-url-in-search-params\t' plan/parity-table.tsv`. Verdict column: `gap`. Evidence
column: `none` (empty). The row's other columns are not reproduced here.

Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The verdict comes from matching 1,231 ESLint rules by concept against the
2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist actions) and its own `biome migrate eslint`
mapping; `none` means no id in the 882-id Biome 2.6.10 schema covers this form and no migration row contradicts that.
The 13 assist actions listed in `plan/00-discovery.md` contain no rewrite of a `URLSearchParams` argument.

Re-check during implementation, to catch a renamed rule that a name search would miss: remove the plugin entry from the
fixture-local `biome.json`, keep `linter.rules.preset: "none"`, and run `npx biome lint` over both fixtures; the
expected result is exit 0 with 0 diagnostics on all 56 lines, which is the measurement that nothing built in covers the
form. Then restore the entry and run `npx biome lint --profile-rules` over
`test/fixtures/no-url-in-search-params/positive.js` and confirm the plugin rule is the only rule executing on lines 3,
8, 13, 19 and 25. The exact output of both runs goes to `evidence/no-url-in-search-params/probe.md`.

## Commit plan

Four work units, Conventional Commits, the first observing RED. The harness, the CI workflow and the fixture gate exist
from `noEqualsInForTermination`; this issue adds one rule, its tests, its docs and its budget.

1. `test(rules): expect noUrlInSearchParams diagnostics`. Files: both fixtures above, the fixture-local
   `test/fixtures/no-url-in-search-params/biome.json` (`plugins` with `biome-quality/noUrlInSearchParams` plus
   `linter.rules.preset: "none"`), `test/rules/no-url-in-search-params.test.js` with the 4 assertions listed under
   Acceptance, and the manifest entry `{"noUrlInSearchParams": "./rules/no-url-in-search-params.grit"}`. RED:
   `node --test test/rules/no-url-in-search-params.test.js` exits 1 with 0 passing, because the rule file does not
   exist, and `node --test test/manifest.test.js` fails on the manifest entry that names a missing file. Risk line,
   medium: the manifest entry lands before its rule file, so the intermediate commits inside the pull request are red by
   design.
2. `feat(rules): noUrlInSearchParams`. `rules/no-url-in-search-params.grit`: a `language js;` head, one alternation per
   literal form (string literal, template literal with no substitution), the scheme prefix matched as a literal text
   prefix so a query string without a scheme cannot match, and `register_diagnostic(span = $new_params, message = ...,
   severity = "info")` on the constructor call. GREEN: the focused file 4 of 4 passing, `npm run lint:fixture` exiting 0,
   and the exit-code pair from the acceptance list.
3. `docs: document noUrlInSearchParams`. README row, `docs/rules/no-url-in-search-params.md`, and
   `evidence/no-url-in-search-params/probe.md` with both probe transcripts.
4. `test: record the false-positive budget for noUrlInSearchParams`. `evidence/corpus.md` and
   `evidence/no-url-in-search-params/fp-corpus.md`, plus the recorded severity decision. This rule is declared at `info`
   from the start, so an over-budget measurement can only exclude it, and that decision goes as a comment on this issue,
   never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 78` with `# fail 0`. The count is the 54-test base of a closed v1.0.0, plus 4
  tests for each of the six v1.1.0 rules up to and including this one, which is 54 + 24. No subtests, so the pass
  count is exactly the `test()` block count.
- `node --test test/rules/no-url-in-search-params.test.js` exits 0 with `# pass 4`. The four tests are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 3, 8, 13, 19 and 25; the negative fixture reports 0;
  every reported diagnostic carries `severity` `info`.
- `npx biome lint test/fixtures/no-url-in-search-params/positive.js` exits 0 and reports exactly 5 diagnostics, on
  lines 3, 8, 13, 19 and 25.
- `npx biome lint --error-on-warnings test/fixtures/no-url-in-search-params/positive.js` exits 0 with the same 5
  diagnostics, the measured `info` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-url-in-search-params/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes. An `info` rule exits 0 under `--error-on-warnings`, so the gate lints the severity-promoted copy
  from the harness and the shipped file keeps `info`; the gate expects exit 1 on the promoted positive fixture and exit
  0 on the promoted negative fixture.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 18 (12 from v1.0.0 plus the six v1.1.0 rules up to
  and including this one) and contains the line `noUrlInSearchParams (listed directly)`.
- The GitHub Actions run on the pull request head is green and runs `npm ci`, `npm test` and `npm run lint:fixture` on
  Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: the five small OSS repositories recorded with repository, commit sha and kind in `evidence/corpus.md` (a
TypeScript ESM library, a Node CLI, a browser utility, a test-heavy project and a CommonJS-era project), plus this
package's own source once work unit 3 has landed.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded, the shipped severity drops to `info` (S7) and the
decision, with the measured numbers, is posted as a comment on this issue and mirrored in
`evidence/no-url-in-search-params/fp-corpus.md`.

Known false positives for this rule, named concretely: a legitimate query string whose value is itself a URL, such as
`new URLSearchParams("next=https://example.com/?a=1")`, which is a correct call reported as a hit; and a scheme-looking
text inside a query value, such as `new URLSearchParams("redirect=ws://host/x")`. Both are true hits on the prefix test
and correct programs, so both count against the budget.

Expected classification classes: a URL handed to the query parser (true positive, the defect this rule exists for), a
query string whose value contains a URL (false positive), and a string constant that is a URL because a caller later
appends query text to it (debatable, the author meant to parse it as a URL and the prefix is the visible symptom).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noUrlInSearchParams"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-url-in-search-params/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/noUrlInSearchParams` and nothing else.
- `test/rules/no-url-in-search-params.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-url-in-search-params/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output;
  positive and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  plug-in-removed run that reports 0 diagnostics; `biome lint --profile-rules` output; the exact config and manifest
  entries used.
- `evidence/corpus.md`: the five corpus repositories with pinned commit sha, kind and measured line counts.
- `evidence/no-url-in-search-params/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the final severity decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table `noEqualsInForTermination` creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noUrlInSearchParams` | `unicorn/no-url-in-search-params` | `info` | A full URL passed to `URLSearchParams`, where the query parser reads the URL prefix as a parameter name. |

`docs/rules/no-url-in-search-params.md`, sections in this order: what it reports; why it matters (the URL is split into
a parameter name and `get` returns `null`); examples (the positive and negative fixture shapes, plus the
`new URL(text).searchParams` rewrite); severity `info` and why it never fails a build; known false negatives and
bypasses (the `Out of scope` list below); how to enable it; evidence links; related Biome rules (none, parity row
`gap`); licensing note (concept reused from the ESLint ecosystem documentation, no rule text, message string or
implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A URL held in a binding or a parameter, `const link = "https://x/"; new URLSearchParams(link)`. A syntax pattern
  cannot resolve the value, so this is the main declared false negative.
- A URL built by concatenation or by a template literal with a substitution,
  ``new URLSearchParams(`${base}/?a=1`)``, for the same reason.
- `new URLSearchParams(new URL(text))`, which stringifies the URL and has the same defect but is a different argument
  node, so it is not matched in this release.
- A scheme-relative string such as `"//example.com/?a=1"`, which has no scheme token and therefore no prefix to test.
- Type-aware questions of any kind: a GritQL plugin receives no type checker, so a `URLSearchParams` binding from
  another realm or a wrapper class is invisible to the pattern.
- Rewrites and autofixes: this release ships diagnostics only, so a consumer applies the change by hand.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-url-in-search-params"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-url-in-search-params`, and the pull request body carries `Closes #<n>` with the default branch as base.
Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
