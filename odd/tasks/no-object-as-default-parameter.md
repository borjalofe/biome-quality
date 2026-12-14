# noObjectAsDefaultParameter (issue 17, milestone v1.1.0)

Feature document for ODD tracking. The specification is issue #17; this file quotes it and records execution.
Branch `issue/17-no-object-as-default-parameter`, base `main` = `962c7e9`, three work units, one PR with `Closes #17`.

## Specs

S1. Context, quoted: "`function configure(options = {})` puts a mutable object in the signature. A parameter default is
evaluated on every call, so the literal is re-created each time the argument is omitted: code that assigns into it,
`options.retries = 3`, discards the write at the end of the call while the assignment reads like persisted state. A
caller who passes `{ timeout: 5 }` replaces the defaults instead of overriding one key, and the signature gives no hint
of which of the two behaviours the body was written against. Biome 2.6.10 reports nothing at that parameter."

S2. Scope, quoted: "Detects an object literal or an array literal used as the default value of a parameter:

- a parameter with an object literal default: `function f(options = {}) {}`, `const g = (options = {}) => options`;
- a parameter with an array literal default: `function f(items = []) {}`;
- the same default inside a class method or a function expression, and on a destructured pattern whose fallback is a
  literal: `function wrap({ label = "x", ...rest } = {}) {}`.

The diagnostic span is the literal, and the reported line is the line where the parameter list sits."

S3. Not detected, quoted: "a primitive default (`retries = 2`, `label = "x"`), `null` and `undefined`, a call
expression that builds a fresh object (`options = Object.create(null)`), and a default that names a binding
(`options = DEFAULT_OPTIONS`), which is covered under `## Out of scope`."

S4. Severity, quoted: "Severity `warn`, with the correctness argument: the default is evaluated per call, so the object
is re-created on every call that omits the argument, and any assignment into it is silently discarded with the call.
[...] Per the severity matrix in `plan/00-discovery.md`, `warn` exits 0 alone and 1 under `--error-on-warnings`, the
dev/prod cut."

S5. Cases, quoted from the fixtures section: positive.js reports lines 2, 8, 15, 21 and 26; negative.js reports zero.
The five positive cases are `function configure(options = {})`, `const collect = (items = []) =>`, the class method
`reset(state = {})`, `function subscribe(onEvent = {})` and `function wrap({ label = "x", ...rest } = {})`, "28 lines,
diagnostics on lines 2, 8, 15, 21 and 26". The negative file is "31 lines, zero diagnostics" with the six cases
`DEFAULT_OPTIONS`, `null`, `undefined`, `Object.create(null)`, `retries = 2` and the explicit merge.

S6. Acceptance, quoted: "`npm test` exits 0 and prints `# pass 66` with `# fail 0`"; "`node --test
test/rules/no-object-as-default-parameter.test.js` exits 0 with `# pass 4`"; "`npx biome lint --error-on-warnings
test/fixtures/no-object-as-default-parameter/positive.js` exits 1 and reports exactly 5 diagnostics on lines 2, 8, 15,
21 and 26"; "`npx biome lint test/fixtures/no-object-as-default-parameter/positive.js` exits 0 with the same 5
diagnostics"; "`npx biome lint --error-on-warnings test/fixtures/no-object-as-default-parameter/negative.js` exits 0 with
0 diagnostics"; "`node --test test/manifest.test.js` exits 0 with `# pass 2`"; "`npx biome inspect plugins` exits 0 and
contains the line `noObjectAsDefaultParameter (listed directly)`"; "`npm run lint:fixture` exits 0".

S7. False-positive budget, quoted: "above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. It never ships at `warn`." Corpus: "five small OSS repositories at pinned commits [...] Plus this
package's own source", with ten hand-classified hits and the three expected false-positive classes quoted: a read-only
optional-field record (`function render(node = {})`), a callback whose parameter is destructured (`function
onEvent({ type } = {})`), and a `Readonly<Options>` default in TypeScript.

S8. Documentation, quoted: the README row "| `noObjectAsDefaultParameter` | `unicorn/no-object-as-default-parameter` |
`warn` | An object or array literal used as a parameter default. |" and the docs page sections "what it reports; why a
literal default reads like persisted state while being re-created per call; examples with the named-constant and merge
replacements; severity `warn` and the exit-code matrix; known false positives (read-only option records); how to enable
it; evidence links; related Biome rules (none, parity row `gap`); licensing note".

S9. Commit plan, quoted: three work units, "Conventional Commits, the first observing RED". The RED unit is
"`test(no-object-as-default-parameter): fixtures and failing rule test`" and must observe "`# pass 0`, because
`rules/no-object-as-default-parameter.grit` does not exist". The second unit is
"`feat(no-object-as-default-parameter): rule and manifest entry`", with "one parameter pattern per literal kind
(object, array, destructured fallback)". The third is `docs(no-object-as-default-parameter): rule page, README row and
false-positive budget`.

S10. Trace, quoted: "The issue number is 17. [...] the branch is `issue/17-no-object-as-default-parameter`, and the
pull request body carries `Closes #17` with the default branch as base."

## Tasks

T1. Fixtures and failing test. Spec S5, S9. Files `test/fixtures/no-object-as-default-parameter/{positive.js,
negative.js,biome.json}` byte-exact from S5, plus `test/rules/no-object-as-default-parameter.test.js` with the four S6
assertions and `evidence/no-object-as-default-parameter/probe.md`. Route: inline. Commit
`test(no-object-as-default-parameter): fixtures and failing rule test` (RED observed).

T2. Rule and manifest entry. Spec S2, S3, S4, S9. Files `rules/no-object-as-default-parameter.grit`,
`biome-manifest.json`, the package `biome.json` and `docs/rules/no-object-as-default-parameter.md` in the same commit
(the manifest test fails without the page). Route: inline. Commit `feat(no-object-as-default-parameter): rule and
manifest entry` (GREEN observed).

T3. False-positive corpus and README row. Spec S7, S8. Files
`evidence/no-object-as-default-parameter/fp-corpus.md`, `README.md`. Route: inline. Commit
`docs(no-object-as-default-parameter): README row and false-positive budget`.

T4. Acceptance battery, PR and issue comment. Spec S6, S10. No file changes beyond evidence updates. Route: inline.
Pull request with `Closes #17`, base `main`.

## Log

L1. User request, verbatim: "#54 mergeada, `biome-quality@1.0.0` ya está publicada en npmjs, continúa con #17".

L2. Dialect probe, `/tmp/b17/probe/rule`. Findings that shape the implementation:

- `function $n($p = $lit) { $b }` matches nothing: a default inside a function snippet does not resolve, so the
  per-kind function patterns S9 names cannot be written as a parameter snippet.
- `class $c { $m($params) { $b } }` and `$o = { $m($params) { $b } }` match nothing; only a *literal* method name
  resolves (`class $c { reset($params) { $b } }` matched). A method pattern therefore cannot carry a metavariable name.
- `$params` as a bare metavariable, constrained by a text regex, binds every formal parameter list in the file,
  including class methods and object methods. The text regex is full-match, so branch prefixes must be anchored.
- `contains $lit` inside a metavariable-bound parameter list binds one literal and yields its exact span;
  `contains { {} as $lit }` with a literal snippet does not bind at all on a metavariable-bound node.
- Regex capture groups are rejected (`regex pattern matched 1 variables, but expected 0`); `(?:...)` is accepted.
- A first draft matched a whole call with an arrow callback, because `=` in `=>` satisfied the assignment position and
  the arrow body satisfied the object-literal position: 242 hits in 84,424 lines, `max/file` 49, spans crossing
  hundreds of lines. Excluding `=>` from both the prefix and the post-separator text removed the class.

L3. Shape chosen for S2, two branches under one `or`, each on the bare `$params` metavariable:

- branch 1 matches an empty literal default: parameter-list text `^(?:[^()=]|=[^=>])*=[^=<>()]*\)$` with a `{}` or `[]`
  literal inside;
- branch 2 matches a non-empty object literal default: parameter-list text
  `^(?:[^(){}=]|=[^=>])*=[^=<>{}()]*\{[\s\S]*\)$` with a `{...}` literal inside.

`or` stops at the first matching branch, so an empty literal reports once, and the empty branch keeps the fixture case
`function wrap({ label = "x", ...rest } = {})` spanning the `{}` fallback instead of the destructuring pattern.

L4. Probe results on the S5 fixtures: positive.js reports exactly 5 diagnostics at `2:37-39`, `8:33-35`,
`15:17-19`, `21:37-39`, `26:49-51`, severity `warning` in the JSON reporter; negative.js reports 0. Extra shapes probed
by hand: a typed default `(options: Options = {})` reports; a non-empty default `{ retries: 1 }` reports; a call default
`merge({})` stays silent; a call argument that is an assignment expression `choose(target = {})` reports (declared
false positive); `(items = []) => {}` reports once; arrow callbacks with a body object stay silent.

L5. Budget preview on one corpus repository (johnny-five, 512 files, 84,424 lines): 6 hits, 4 true positives
(`enqueue(options = {})`, `constructor(options = {})`, two arrow defaults) and 2 false positives in one example file
(`Object.freeze(Joint.DEFAULTS = {...})` and `Skeleton.DEFAULTS = {...}` inside a call), `0.07` hits per 1,000 lines,
at most 2 hits per file. Both thresholds in S7 hold. The final measurement is T3.

L6. Shape tightened after the corpus measurement, `1ed1588`. Two shapes that are not parameter lists satisfied the
text reading of L3 and were removed rather than documented:

- a call whose first argument holds an `=` inside a string, `fetch("/x?page=1", { a: 1 })`: string literals now match
  whole in all three quote forms, `\x22`, `\x27` and `\x60`, because an unescaped quote closes the GritQL string and the
  plugin stops compiling;
- a parenthesized assignment, `(this.cache = {})`, `b || (b = [])`: a dot is now allowed only as part of a rest
  element, so a member assignment cannot pass while `({ label = "x", ...rest } = {}) ` still does.

The two tightenings leave every S5 span and count unchanged: positive.js 5 hits at `2:37-39`, `8:33-35`, `15:17-19`,
`21:37-39`, `26:49-51`, negative.js 0, the edge fixture 6, the extra shapes 4, the arrow-callback probe 1. Both fixes and
their cost are recorded in `probe.md` and in the rule's "Known false positives": a typed default whose type name holds a
dot, `(options: Foo.Bar = {})`, is no longer reported.

L7. S7 measured, `evidence/no-object-as-default-parameter/fp-corpus.md`. Final shape, 1,822 files and 376,380 lines
across twenty-one repositories, 263 hits at 0.70 per 1,000 lines. Declared five: 127 files, 37,513 lines, 10 hits, 0.27
per 1,000 lines, at most 4 hits in one file. Budget trip: `DOMPurify/src/purify.ts` at 4 hits against the limit of 3, all
four real parameter defaults of the read-only class the issue predicted (`_parseConfig(cfg = {})`,
`_sanitize(dirty, cfg = {})`, `sanitize(dirty, cfg = {})`, `setConfig(cfg = {})` in a single-file library). Every one of
the ten declared-corpus hits was hand-classified and every one is that class; the declared corpus produced no true
positive. Supplementary sixteen repositories: 253 hits at 0.75 per 1,000 lines, every per-file maximum above 3 in a
vendored bundle or a single-file library.

L8. S7's two sentences conflict on this corpus: the per-file trip says drop to `info`, and S6 requires
`--error-on-warnings` on the positive fixture to exit 1, which `info` makes unreachable. The conflict was raised with the
issue owner before the rule was closed and the decision is theirs: keep `warn`, record the trip and the classification
here and on issue #17 rather than lowering the severity silently.

L9. Deviations to record on issue #17, none of which changes a requirement:

- S6 quotes `# pass 66` for `npm test`; the suite holds 74 tests at this commit, observed `# pass 74`, `# fail 0`.
- S7's third expected false-positive class, a `Readonly<Options>` TypeScript default, has no distinct code path: it is
  reported like any other typed default and classified in the corpus under the read-only class.
- S2's destructured fallback reports the `{}` fallback and never the pattern, so `function f({ a } = { a: 1 })` is a
  false negative, documented in the rule page.
- S8's README row carries one extra clause, "which is created again on every call", to match the other rows' shape.

L10. Slice boundary. The branch is past the ~400-line review slice, at roughly 880 authored changed lines against
`main`, spread over the rule's RED unit, its rule unit, one precision fix and the documentation commits. The delivery shape is the one PR S10 asks for: the issue is a single rule and the four commits
are its RED unit, its rule unit, one precision fix and its documentation, so splitting them across PRs would split one
rule's history. The size is recorded here for the reviewer instead.

L11. T4 closed. Acceptance battery observed on `774c37a`: `npm test` 74 pass 0 fail, the rule test 4 pass 0 fail, the
manifest test 2 pass 0 fail, `biome inspect plugins` lists `noObjectAsDefaultParameter (listed directly)`,
`npm run lint:fixture` 26 files 0 failures, and the four lint runs of S6 at exit 1 / 0 / 0 / 0 with 5 warnings on lines
2, 8, 15, 21 and 26. Pull request #55 opened with `Closes #17` against `main`, both CI jobs green. The deviations of L9
and L8 are posted as a comment on issue #17. The merge stays with the issue owner.

L12. Final review of the diff found two documentation defects, both fixed inside this pull request:

- `README.md` enumerated the rule pages and the list had stopped at `param-names.md`, missing rules 11, 12 and 13. It now
  points at `docs/rules/<ruleSlug>.md` with one example, since `test/manifest.test.js` already enforces a page per entry,
  so the list cannot go stale again. Commit `33293ce`.
- The rule page claimed a default after a string default in the same list stays silent,
  `function f(a = "x", b = {})`. The claim was true of the first shape and false after string literals started matching
  whole: the pattern now reports the `{}` at `1:25`. The claim was removed. Commit `874ee8c`.

Both are documentation only; `rules/no-object-as-default-parameter.grit` did not change after the acceptance battery of
L11. Final head `33293ce`, both CI jobs green, `npm test` 74 pass 0 fail and the fixture gate 26 files 0 failures
re-observed locally on that commit.
