---
key: no-literal-call
title: [UPDATE] Add noLiteralCall rule (parity: sonarjs/no-literal-call)
labels: rule, parity
milestone: v1.1.0
---

# noLiteralCall

## Context

Calling a literal is always a mistake: `(5)()`, `"s"()`, `(true)()`, `(null)()` and `` `t`() `` all throw
`TypeError: ... is not a function` the moment the statement runs. Nothing in the file says the expression is wrong,
because the mistake is a typo that survived review: one character of a callee name replaced by a literal, or a template
string left where a handler belonged. The failure lands on the first execution path that reaches the statement, and the
stack trace points at this line only after the type error has already aborted the operation. A bare numeric literal,
`5()`, is a parse error and never reaches this rule; every form this rule reports is syntactically valid.

## Scope

Detects a call expression whose callee is a literal node directly:

- numeric literal, only in the parenthesized form `(5)(seed)`, because the bare form is a syntax error;
- string literal, `"s"(argument)`;
- boolean literal, `(true)(argument)`;
- null literal, `(null)(argument)`;
- template literal, `` `t`(name) ``.

The diagnostic span is the call expression, so the reported line is the line that carries the call.

Not detected, by construction: a literal in member position, `(5).toString()`, which is a method call on a primitive
and is correct; a computed or member callee; a call result used as a callee; an immediately invoked function or arrow
expression; and a `new` applied to a literal, which is a construct expression rather than a call.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head.

Severity `warn`, with the correctness argument: the operation always throws a `TypeError`, so this is a defect with a
guaranteed runtime consequence and not a style preference. Under `plan/00-discovery.md` the severity matrix is `info`
exits 0 with and without `--error-on-warnings`, `warn` exits 0 alone and 1 with the flag, `error` exits 1 alone. `warn`
therefore fails only a project that opted into `--error-on-warnings` in its own CI, which is the dev/prod cut S3
describes.

## Cases

Fixture files live at `test/fixtures/no-literal-call/positive.js` and
`test/fixtures/no-literal-call/negative.js`, with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return (5)(seed);` | reports line 3 | the parenthesized numeric literal is the callee |
| positive, file line 8 | `return "s"(argument);` | reports line 8 | a string literal is not callable |
| positive, file line 13 | `return (true)(argument);` | reports line 13 | a boolean literal is not callable |
| positive, file line 18 | `return (null)(argument);` | reports line 18 | reading a property of `null` throws first |
| positive, file line 23 | ``return `t`(name);`` | reports line 23 | a template literal is a string, not a function |
| negative, file line 3 | `return handler("input");` | no diagnostic | an identifier callee is a binding that may hold a function |
| negative, file line 8 | `return registry[key]();` | no diagnostic | a computed member callee is a table lookup |
| negative, file line 14 | `return handler();` | no diagnostic | the callee is the result of a call, a higher-order call |
| negative, file line 19 | `return ((value) => value + 1)(seed);` | no diagnostic | an immediately invoked arrow function is correct |
| negative, file line 24 | `const label = (5).toString();` | no diagnostic | a literal in member position is a method call, not a call of the literal |

`test/fixtures/no-literal-call/positive.js` (24 lines, diagnostics on lines 3, 8, 13, 18, 23):

```js
// Case 1: a numeric literal in call position.
export function fromNumber(seed) {
  return (5)(seed);
}

// Case 2: a string literal in call position.
export function fromString(argument) {
  return "s"(argument);
}

// Case 3: a boolean literal in call position.
export function fromBoolean(argument) {
  return (true)(argument);
}

// Case 4: a null literal in call position.
export function fromNull(argument) {
  return (null)(argument);
}

// Case 5: a template literal in call position.
export function fromTemplate(name) {
  return `t`(name);
}
```

`test/fixtures/no-literal-call/negative.js` (26 lines, zero diagnostics):

```js
// An identifier callee is a binding that may hold a function.
export function byName(handler) {
  return handler("input");
}

// A computed member callee is a table lookup.
export function byKey(registry, key) {
  return registry[key]();
}

// A call result used as a callee is a higher-order call.
export function fromFactory(makeHandler) {
  const handler = makeHandler();
  return handler();
}

// An immediately invoked arrow function is a common idiom.
export function immediate(seed) {
  return ((value) => value + 1)(seed);
}

// A literal in member position is a method call on a primitive.
export function formatted() {
  const label = (5).toString();
  return label;
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^sonarjs/no-literal-call\t' plan/parity-table.tsv`:

```text
sonarjs/no-literal-call	Literals should not be used as functions	gap	none		problem
```

Verdict column: `gap`. Evidence column: `none` (empty). Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint
rule and no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from
matching 1,231 ESLint rules by concept against the 2.6.10 inventory (723 JavaScript/TypeScript rule ids plus 13 assist
actions) and its own `biome migrate eslint` mapping; `none` means no Biome id was found for this concept and no
migration row contradicts that.

No rule among the 882 rule ids in the Biome 2.6.10 configuration schema covers this form: the inventory is counted in
`plan/00-discovery.md` and the row above is the concept match against it. The measurement the implementation records in
`evidence/no-literal-call/probe.md`: `npx biome lint test/fixtures/no-literal-call/positive.js` with a fixture-local
`biome.json` that has `linter.rules.preset: "none"` and no plugin entry reports nothing on the case files, and the same
command after adding the plugin entry reports exactly the five diagnostics on lines 3, 8, 13, 18 and 23.
`biome lint --profile-rules` over the same file confirms the plugin rule is the only rule executing there, which catches
a renamed built-in rule that a name search would miss.

## Commit plan

Four work units, Conventional Commits, the first observing RED.

1. `test(rules): expect noLiteralCall diagnostics`. The two fixtures above, the fixture-local
   `test/fixtures/no-literal-call/biome.json`, `test/rules/no-literal-call.test.js` with 4 assertions (diagnostic count
   on the positive fixture, exact reported lines 3, 8, 13, 18 and 23, zero diagnostics on the negative fixture,
   `severity` `warn` on every diagnostic), and the manifest entry
   `{"noLiteralCall": "./rules/no-literal-call.grit"}`. RED: `node --test test/rules/no-literal-call.test.js` exits 1
   with 0 passing, and `node --test test/manifest.test.js` fails on the missing rule file. Risk line, medium: the
   manifest entry lands before its file, so intermediate commits inside the pull request are red by design.
2. `feat(rules): noLiteralCall`. `rules/no-literal-call.grit`: one alternative per literal family, each spanning the
   call expression and each anchored so that the literal is the callee itself, not a prefix of a member chain, with
   `register_diagnostic(span = $call, message = ..., severity = "warn")`. GREEN: the focused file 4 of 4 passing, the
   full suite green, and the exit-code pair from the acceptance list.
3. `docs: document noLiteralCall`. README row, `docs/rules/no-literal-call.md`, and
   `evidence/no-literal-call/probe.md` with the probe transcript.
4. `test: record the false-positive budget for noLiteralCall`. `evidence/no-literal-call/fp-corpus.md` with the corpus
   numbers and the ten classified hits. If the budget is exceeded the shipped severity becomes `info` (S7), which is a
   requirement change and goes as a comment on this issue, never as a rewritten body.

## Acceptance

Every criterion is a command and an observed result.

- `npm test` exits 0 and prints `# pass 90` with `# fail 0` (6 manifest tests plus 4 tests for each of the 21 rules that
  exist at this point; no subtests, so the pass count is exactly the `test()` block count).
- `node --test test/rules/no-literal-call.test.js` exits 0 with `# pass 4`. The four tests are: the positive fixture
  reports exactly 5 diagnostics; those 5 land on lines 3, 8, 13, 18 and 23; the negative fixture reports 0; every
  reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-literal-call/positive.js` exits 1 and reports exactly 5
  diagnostics, on lines 3, 8, 13, 18 and 23. `warn` is the only shipped severity that fails this flag, so this exit
  code is the dev/prod cut rather than a default failure.
- `npx biome lint test/fixtures/no-literal-call/positive.js` exits 0 and reports the same 5 diagnostics, the measured
  `warn` row of the severity matrix in `plan/00-discovery.md`.
- `npx biome lint --error-on-warnings test/fixtures/no-literal-call/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 6`; every test validates `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and one asserts that every manifest entry names an
  existing `rules/<slug>.grit` file and an existing `docs/rules/<slug>.md`.
- `npm run lint:fixture` exits 0 and prints one line per fixture, including this rule's pair with its expected and
  observed exit codes.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 21 and contains the line
  `noLiteralCall (listed directly)`.
- The GitHub Actions run on the pull request head is green on Node 22.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs, so the numbers are attributable to a fixed commit set: a TypeScript
ESM library, a Node CLI, a browser utility, a test-heavy project and a CommonJS-era project. Plus this package's own
source.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds, from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`; it never ships at `warn`. When the budget is exceeded the shipped severity drops to `info` (S7), or the
rule is excluded, and the decision with the measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-literal-call/fp-corpus.md`.

Known false positives, named concretely, because the rule is admitted by argument and not by measurement:

- A literal in member position, `(5).toString()` or `` `t`.length ``, reported when the pattern is not anchored to the
  callee itself. The negative fixture pins this case.
- A parenthesized literal that is a type assertion in TypeScript or TSX, `(<number>value)()` and
  `(value as number)()`, where the parenthesized group is not a literal at all. The fixture set is JavaScript, so the
  parser does not offer those nodes, and the probe records the absence rather than assuming it.
- A literal callee whose value was replaced at runtime by a callable, through a polyfill or a `Function.prototype`
  patch. The pattern reads syntax and cannot know that the binding was patched, which makes it debatable rather than
  false.

Expected classification classes: a callee name overwritten by a literal (true positive), and a numeric literal call
inside a code generator's output string that the parser never sees (not a hit at all).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noLiteralCall"]
}
```

The `plugins` entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`.
The fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them; a
consumer keeps whatever preset or rule set it already has. Install with `npm i -D biome-quality` next to
`@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-literal-call/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that enables
  `biome-quality/noLiteralCall` and nothing else.
- `test/rules/no-literal-call.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-literal-call/probe.md`: the RED run output of work unit 1; `npx biome inspect plugins` output; positive
  and negative `biome lint` output with spans; exit codes with and without `--error-on-warnings`; the
  `biome lint --profile-rules` output proving the plugin rule is the only rule reporting on those lines; the exact
  config and manifest entries used.
- `evidence/no-literal-call/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits with
  `path:line`, and the keep, drop-to-`info` or exclude decision.
- The pull request body: the CI run URL and the RED and GREEN commit shas.

## Documentation

README rule table row, appended to the table T1 creates:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noLiteralCall` | `sonarjs/no-literal-call` | `warn` | A call whose callee is a literal, which throws a `TypeError` at runtime. |

`docs/rules/no-literal-call.md`, sections in this order: what it reports; why it matters (the operation always throws);
examples (the positive and negative fixture shapes); severity `warn` and the exit-code matrix that the dev/prod cut
relies on; known false negatives and bypasses (the `Out of scope` list below); how to enable it; evidence links; related
Biome rules (none, parity row `gap`); licensing note (concept reused from the ESLint ecosystem documentation, no rule
text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- A bare numeric literal callee, `5()`. It is a syntax error and the parser reports it before any rule runs.
- A literal or member callee that a transpiler rewrites into a valid call, and any form reached only after a build
  step.
- A literal passed to `Reflect.apply` or `Function.prototype.call`, `Reflect.apply(5, null, [])`. That is a different
  shape and a different concept.
- `new (5)()`, a construct expression over a literal. This rule matches call expressions; a constructor rule is a
  separate issue.
- A callee that is a `new` expression, a class expression, a function expression or a sequence expression.
- Shadowed or patched globals: the pattern reads syntax and does no binding resolution, so a local binding that happens
  to hold a function is not distinguished from one that does not.
- Type-aware questions: the pattern receives no type checker, so a callee whose static type is known to be a
  non-callable literal is reported on its syntax only.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-literal-call"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` in the trace file until then. The file is
written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is `issue/<n>-no-literal-call`, and the
pull request body carries `Closes #<n>` with the default branch as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
