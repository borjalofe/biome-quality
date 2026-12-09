---
key: no-array-reverse
title: [UPDATE] Add noArrayReverse rule (parity: unicorn/no-array-reverse)
labels: rule, parity
milestone: v1.2.0
---

# noArrayReverse

## Context

`const descending = scores.reverse();` reads like a conversion. It is not: `reverse()` reorders the receiver in place
and returns that same array, so `descending` and `scores` are one object with two names. The caller's order is gone,
and every later write through either name is visible through the other, which is how a sorted list passed into a
formatter comes back reversed in the screen that renders it. The statement form is worse to review, because
`queue.reverse();` sits among lines that only read and looks like one of them. A reversed copy has an unambiguous
spelling, and a receiver that is knowingly private can say so by copying first. Biome 2.6.10 reports nothing at these
call sites.

## Scope

Detects a zero-argument call to a member named `reverse`, in statement or expression position:

- `queue.reverse();`
- `const descending = scores.reverse();`
- `return rows.reverse().slice(1);`
- `this.items.reverse()[0]`

The diagnostic span is the call expression, so the reported line is the line the call starts on, including a call
chained into a larger expression or a call inside a method body.

Not detected, by construction: a call with an argument (`store.reverse(true)`, a non-array method that takes an
argument), the method reached through the prototype (`Array.prototype.reverse.call(rows)`), a standalone function named
`reverse`, a reference to the method instead of a call (`Array.from(rows).reverse`), and an optional call
(`rows?.reverse()`), which the pattern does not match and which is listed as a declared false negative under
`## Out of scope`.

Target language: JavaScript, the grammar the probe in `plan/00-discovery.md` proves with a `language js;` head. The
fixtures stay JavaScript so the asserted line numbers do not depend on an unprobed parser difference for TypeScript.

Severity `warn`, with the correctness argument: the mutation reaches a value the caller still holds, so the defect
corrupts data somewhere other than the line that causes it and throws nowhere. Under the severity matrix in
`plan/00-discovery.md` a `warn` exits 0 alone and 1 under `--error-on-warnings`, which fails only a project that opted
into that flag in its own CI.

## Cases

Fixture files live at `test/fixtures/no-array-reverse/positive.js` and `test/fixtures/no-array-reverse/negative.js`,
with the exact contents below.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `queue.reverse();` | reports line 3 | the statement form reorders the caller's array and is easy to read as a read |
| positive, file line 9 | `const descending = scores.reverse();` | reports line 9 | the call is written as a copy but returns the receiver |
| positive, file line 15 | `return entries.reverse();` | reports line 15 | the caller's array is handed back reordered |
| positive, file line 20 | `return rows.reverse().slice(1);` | reports line 20 | the alias is hidden inside one chained expression |
| positive, file line 26 | `return this.items.reverse()[0];` | reports line 26 | the shape is not limited to top-level functions |
| negative, file line 3 | `return rows.toReversed();` | no diagnostic | the non-mutating form the rule asks for |
| negative, file line 8 | `return [...rows].sort();` | no diagnostic | a different mutating method is a different concept |
| negative, file line 13 | `return store.reverse(true);` | no diagnostic | a call with an argument is outside the zero-argument shape |
| negative, file line 18 | `return Array.prototype.reverse.call(rows);` | no diagnostic | the method reached through the prototype is not a member call on a value |
| negative, file line 23 | `return reverse(rows);` | no diagnostic | a standalone helper named `reverse` is not the method |

`test/fixtures/no-array-reverse/positive.js` (28 lines, diagnostics on lines 3, 9, 15, 20, 26):

```js
// Case 1: the statement form reverses the caller's array in place.
export function drainQueue(queue) {
  queue.reverse();
  return queue;
}

// Case 2: the call is written as though it returned a copy.
export function topScores(scores) {
  const descending = scores.reverse();
  return descending.slice(0, 3);
}

// Case 3: the caller's array is returned reversed.
export function historyOf(entries) {
  return entries.reverse();
}

// Case 4: the call is chained, so the alias hides inside one expression.
export function tailOf(rows) {
  return rows.reverse().slice(1);
}

// Case 5: the same shape inside a method body.
export class Stack {
  lowest() {
    return this.items.reverse()[0];
  }
}
```

`test/fixtures/no-array-reverse/negative.js` (24 lines, zero diagnostics):

```js
// The non-mutating form this rule asks for.
export function descendingOf(rows) {
  return rows.toReversed();
}

// A different mutating method is a different concept, not this rule.
export function sortedCopy(rows) {
  return [...rows].sort();
}

// A call with an argument is outside the zero-argument shape.
export function flaggedOf(store) {
  return store.reverse(true);
}

// The method reached through the prototype is not a member call on a value.
export function indirectOf(rows) {
  return Array.prototype.reverse.call(rows);
}

// A standalone helper named reverse is not the method.
export function customOf(rows) {
  return reverse(rows);
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^unicorn/no-array-reverse\t' plan/parity-table.tsv`: the verdict column is `gap`. Per
`plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and no assist action carries the concept, and a
syntax-only GritQL pattern can express it. The evidence column of that row names a built-in rule id as the nearest
match; that id's concept is a min/max search over array methods, not a mutating call, so it does not carry this form and
is not a parity row for it. The verdict comes from matching the 1,231 ESLint rules by concept against the 2.6.10
inventory measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript rule ids in the docs, and 13 assist `source` actions. No rule among those 882 ids covers a zero-argument
`reverse` call.

The measurement is recorded rather than asserted: `biome lint` on both case files with this plugin disabled reports
nothing, and that transcript becomes `evidence/no-array-reverse-builtin.txt` in work unit 1. The same unit runs
`npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids; if a built-in already
reports one of the five lines, that case moves to `## Out of scope` with the recorded output and the move is posted as
a comment on this issue.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED. The package harness, the fixture gate and the
CI workflow already exist from the first v1.0.0 issue, so no unit here touches them.

1. `test(no-array-reverse): fixtures and failing rule test`. Adds both fixtures, the fixture-local `biome.json` that
   enables only `biome-quality/noArrayReverse` next to `"linter": {"rules": {"preset": "none"}}`, and
   `test/rules/no-array-reverse.test.js` with the four assertions. RED:
   `node --test test/rules/no-array-reverse.test.js` exits 1 with 0 passing, because `rules/no-array-reverse.grit`
   does not exist yet and the positive fixture yields 0 diagnostics where 5 are expected. Risk line, high: the pattern
   reports a receiver it cannot type, so the case pair and the false-positive record below are the whole admission
   argument and must be visible before the pattern exists.
2. `feat(rules): noArrayReverse`. Adds `rules/no-array-reverse.grit` with a `language js;` head, one member-call
   pattern with a metavariable receiver and no arguments, and
   `register_diagnostic(span = $call, message = "...", severity = "warn")`; `biome-manifest.json` gains
   `{"noArrayReverse": "./rules/no-array-reverse.grit"}`. GREEN: the focused file 4 of 4 passing,
   `npm run lint:fixture` exiting 0, and the exit codes below.
3. `docs(no-array-reverse): rule page and README row`. Adds `docs/rules/no-array-reverse.md`, the README row, and the
   `biome inspect plugins` transcript.
4. `test(no-array-reverse): record the false-positive budget`. Adds `evidence/no-array-reverse/fp-corpus.md` with the
   corpus commits, the per-file and per-1,000-line counts, every classified hit and the final severity decision, and
   re-runs the measurement against the shipped pattern. A change that exceeds the budget below excludes the rule or
   holds it at `info`, and that decision is a comment on this issue, never a rewritten body.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the fixture-local config that
enables only this plugin key and `"linter": {"rules": {"preset": "none"}}`.

- `npm test` exits 0 and prints `# pass 122` with `# fail 0`. The arithmetic is cumulative in file order: the v1.1.0
  set closes at 114, issue 28 adds four and brings the suite to 118, and this issue adds four more.
- `node --test test/rules/no-array-reverse.test.js` exits 0 with `# pass 4`. The four assertions are: the positive
  fixture reports exactly 5 diagnostics; those 5 land on lines 3, 9, 15, 20 and 26; the negative fixture reports 0;
  every reported diagnostic carries severity `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-array-reverse/positive.js` exits 1 and reports exactly 5
  diagnostics whose `location.span` lines are 3, 9, 15, 20 and 26.
- `npx biome lint test/fixtures/no-array-reverse/positive.js` exits 0 and reports the same 5 diagnostics, the measured
  `warn` row of the severity matrix: a warning alone does not fail a build.
- `npx biome lint --error-on-warnings test/fixtures/no-array-reverse/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0; `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry added in work unit 2.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code; the gate
  lints the positive fixture expecting exit 1 under `--error-on-warnings` and the negative fixture expecting exit 0,
  using a severity-promoted copy of each rule file built in a system temp directory that is removed when the gate
  ends.
- `npx biome inspect plugins` exits 0 and lists `noArrayReverse` as "listed directly".

## False-positive budget

The baseline is measured, not planned. On the corpus of four pinned repositories named under `## Evidence`,
`noArrayReverse` produced 2 hits over 69 files, both in one file: 0.0290 hits per file, and 2 hits over 7,864 lines,
0.2543 per 1,000 lines. Both hits are classified in `plan/evidence/no-array-reverse.md`: 2 real, 0 false positives,
0 debatable. That is the record this rule ships with, and no false positive of this pattern has been observed on real
code. The corpus supplies 2 hits, eight short of the ten classifications the third threshold asks for, so the rate is
measured over every hit that exists rather than over a hand-picked sample, and a future change reports its real share
against this baseline.

The known false-positive class, named concretely: a member named `reverse` on a receiver that is not an array, either a
user-defined method that returns a new value or an object whose `reverse` does the right thing on its own storage. No
type checker is available to the pattern, so the receiver's type is unknown and the call is reported. A second, softer
class: `[...rows].reverse()`, where the receiver is a private copy and the in-place mutation is harmless, so the hit is
real for the pattern and debatable for the code.

The budget a future change must respect, with the same three thresholds from `plan/02-scope.md`:

- no worse than the observed rate: 2 of 2 classified hits real and zero false positives, with every later measurement
  reporting its own real share against this baseline;
- at most 3 hits per file and at most 5 hits per 1,000 lines;
- at least 7 of the 10 classified hits real.

Consequence of exceeding it: the rule is excluded, or held at `info`; it never ships at `warn`. The decision, with the
measured numbers, is posted as a comment on this issue and mirrored in `evidence/no-array-reverse/fp-corpus.md`.

Expected classification classes for a future change: an in-place reverse of an array the caller still holds (true
positive), a user-defined `reverse` method (false positive, the class above), and a reverse of a freshly built copy
(debatable).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noArrayReverse"]
}
```

The `plugins` entry is the manifest key after the package name. The fixtures add
`"linter": {"rules": {"preset": "none"}}` next to it so only this rule reports on them. Install with
`npm i -D biome-quality` next to `@biomejs/biome` 2.6.10, the pinned version in `devDependencies`; other 2.x versions
are untested in this release. Because the severity is `warn`, a project that runs `biome lint --error-on-warnings` in
its own CI will fail on a hit.

## Evidence

Observed on the corpus of four pinned repositories, `expressjs/express`, `chalk/chalk`, `sindresorhus/p-limit` and
`sindresorhus/slugify`, cloned at a pinned commit each: 2 hits, both in one file, over 69 files and 7,864 lines linted,
0.0290 hits per file, 0.2543 hits per 1,000 lines, 2 of 2 classified hits real. The pinned commit shas, the exclusion
rules that produce the 69-file set, the commands and the raw per-file counts are in
`plan/evidence/no-array-reverse.md` and `plan/evidence/corpus.md`; they are not restated here.

Every entry below is written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-array-reverse/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that enables
  `biome-quality/noArrayReverse` and nothing else.
- `test/rules/no-array-reverse.test.js`: the four assertions listed under Acceptance.
- `evidence/no-array-reverse-probe.txt`: the RED run output of work unit 1, the `biome inspect plugins` output, and the
  positive and negative lint output with spans and exit codes.
- `evidence/no-array-reverse-builtin.txt`: `biome lint` output on both case files with the plugin disabled, plus
  `biome lint --profile-rules` over the positive fixture.
- `evidence/no-array-reverse/fp-corpus.md`: the re-measured counts per file and per 1,000 lines, every classified hit
  with `path:line`, the real share against the 2-of-2 baseline, and the severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

README row, appended to the existing rule table:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noArrayReverse` | `unicorn/no-array-reverse` | `warn` | A zero-argument `reverse()` call, which reorders the receiver and returns it instead of building a reversed copy. |

`docs/rules/no-array-reverse.md`, sections in this order: what it reports; why `reverse()` aliases the caller's array
and where the corruption surfaces; examples, the positive and negative fixture shapes; severity `warn` and the
exit-code matrix that the dev/prod cut relies on; the forms it cannot resolve (an optional call, a member reached
through the prototype, a receiver it cannot type); known false positives, the user-defined method and the private copy;
what it does not catch, the `## Out of scope` list; how to enable it; evidence links; the parity row `gap` and that no
built-in rule inspects the call; licensing note (concept reused from the ESLint ecosystem documentation, no rule text,
message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate, not an oversight.

- The sibling mutating methods: `sort()`, `splice()`, `fill()`, `copyWithin()`. They carry the same class of defect
  through separate patterns and, where they were measured, their own evidence and issues.
- A receiver that is known to be a fresh array at the call site, such as one built by `split()` or a spread. The
  pattern has no type or origin information, so the call is reported anyway and the hit is the debatable class above.
- An optional call, `rows?.reverse()`. The pattern matches a plain member call and misses this form; it is a declared
  false negative, not a supported shape.
- The method reached indirectly: `Array.prototype.reverse.call(rows)`, `Reflect.apply(Array.prototype.reverse, ...)`,
  and a destructured `const { reverse } = Array.prototype`.
- A standalone function or an imported helper named `reverse`, and a member of an object whose own `reverse` is
  unrelated to arrays.
- Typed arrays and other array-like receivers, whose `reverse` also mutates in place. The rule reports the syntactic
  call, so a hit on a typed array is real by shape but the suggested `toReversed()` does not exist there.
- Whether in-place reversal was intended. That is a question about the receiver's ownership, which a syntax pattern
  cannot answer.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

Trace JSON, per S10:

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-array-reverse"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` here and in the trace file until then.
The trace file is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-array-reverse`, and the pull request body carries `Closes #<n>` with the default branch as base. Tracker
writes happen only through the publisher script, never from this document.
