---
key: no-impossible-length-comparison
title: [UPDATE] Add noImpossibleLengthComparison rule (parity: unicorn/no-impossible-length-comparison)
labels: rule, parity
milestone: v1.1.0
---

# noImpossibleLengthComparison

## Context

`.length` and `.size` are never negative, so `if (items.length < 0)` can never run its block, and `if (rows.length >= 0)`
always runs it. Both shapes read as a meaningful guard: the reviewer sees a boundary check and approves it, while the
code either skips a branch that was written for a reason or keeps a branch that the author believed was conditional. A
test that is always false and a test that is always true are the same defect seen from two sides, and Biome 2.6.10
reports neither.

## Scope

Detects a binary comparison whose left operand is a member access ending in `length` or `size` and whose right operand
is a numeric literal that makes the comparison constant:

- `length < 0`, `length <= -1` and `length === -1`, always false;
- `length >= 0` and `length > -1`, always true.

The same two operators apply to `size`. Both operator directions are covered, so `0 > items.length` and
`-1 === queue.size` report as well. Reversed forms are matched by reading the operator from the literal's side.

The diagnostic span is the comparison expression, and the reported line is the line where it starts.

Not detected, by construction: a comparison whose literal is reachable (`.length > 0`, `.length === 0`,
`.length <= 1`), a comparison against a variable or an expression (`items.length < limit`,
`items.length - 1 === 0`), a negated form (`!(items.length < 0)`), and every operand that does not end in `.length` or
`.size` (`index >= 0`).

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`.

Severity `warn`, with the correctness argument: the branch is either dead or always taken, so the code does not do what
its shape claims. A dead branch holds code nobody runs and no test can reach; an always-taken branch makes the following
`else` dead in the same way. Per the severity matrix in `plan/00-discovery.md`, `warn` exits 0 alone and 1 under
`--error-on-warnings`, the dev/prod cut.

## Cases

Fixtures live at `test/fixtures/no-impossible-length-comparison/positive.js` and
`test/fixtures/no-impossible-length-comparison/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, snippet line 3 | `if (items.length < 0) {` | reports line 3 | a length is never negative, so the throw is unreachable |
| positive, snippet line 11 | `if (rows.length >= 0) {` | reports line 11 | a length is always at least zero, so the copy always runs |
| positive, snippet line 19 | `while (seen.size === -1) {` | reports line 19 | a size is never -1, so the loop body never runs |
| positive, snippet line 27 | `if (name.length <= -1) {` | reports line 27 | no length is at most -1, so the empty string is never returned |
| positive, snippet line 35 | `if (map.size > -1) {` | reports line 35 | every size is greater than -1, so the guard always passes |
| negative, snippet line 3 | `return items.length > 0;` | no diagnostic | the non-empty check is meaningful |
| negative, snippet line 8 | `return items.length === 0;` | no diagnostic | the exact empty check is meaningful |
| negative, snippet line 13 | `return rows.length <= 1;` | no diagnostic | one element or none is a reachable boundary |
| negative, snippet line 18 | `return loaded < limit;` | no diagnostic | a variable bound makes the comparison meaningful |
| negative, snippet line 23 | `return index >= 0;` | no diagnostic | a counter is not a length or a size |

`test/fixtures/no-impossible-length-comparison/positive.js` (39 lines, diagnostics on lines 3, 11, 19, 27 and 35):

```js
// Case 1: a length is never negative, so the branch is dead.
export function rejectEmpty(items) {
  if (items.length < 0) {
    throw new Error("unreachable");
  }
  return items;
}

// Case 2: a length is always at least zero, so the branch always runs.
export function acceptAll(rows) {
  if (rows.length >= 0) {
    return rows.slice();
  }
  return [];
}

// Case 3: a size is never -1, so the loop never runs.
export function drainSet(seen) {
  while (seen.size === -1) {
    seen.delete(seen.values().next().value);
  }
  return seen;
}

// Case 4: a negative upper bound on a length is impossible.
export function initials(name) {
  if (name.length <= -1) {
    return "";
  }
  return name.slice(0, 1);
}

// Case 5: a size is always greater than -1, so the guard always passes.
export function hasEntries(map) {
  if (map.size > -1) {
    return true;
  }
  return false;
}
```

`test/fixtures/no-impossible-length-comparison/negative.js` (24 lines, zero diagnostics):

```js
// A non-empty check is a meaningful comparison.
export function hasAny(items) {
  return items.length > 0;
}

// An exact empty check is meaningful.
export function isEmpty(items) {
  return items.length === 0;
}

// One element or none is a real boundary.
export function atMostOne(rows) {
  return rows.length <= 1;
}

// A variable upper bound is not impossible.
export function exceeds(loaded, limit) {
  return loaded < limit;
}

// A counter that is not a length or a size is outside this shape.
export function advance(index) {
  return index >= 0;
}
```

## Why Biome 2.6.10 does not cover it

Row `unicorn/no-impossible-length-comparison` in `plan/parity-table.tsv`, columns quoted as recorded: subject
"Disallow impossible comparisons against `.length` or `.size`.", verdict `gap`, evidence
`none (closest: <one rule id>)`, category `problem`.

Verdict `gap`: no Biome lint rule and no assist action carries the concept. The evidence column records a closest
candidate id; that candidate compares two literals and never inspects a member named `length` or `size`, and this body
does not reproduce Biome rule ids. The verdict rests on matching 1,231 ESLint rules by concept against the 2.6.10
inventory measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and
TypeScript ids in the docs, 228 recommended rules and 13 assist `source` actions. No rule in that 882-id schema covers
an impossible comparison against a length or a size, and `biome lint` on the two case files above reports nothing.

The first work unit records the check rather than restating it: `biome lint` and `biome lint --profile-rules` over the
positive fixture, plus `biome lint` over the negative fixture, written to
`evidence/no-impossible-length-comparison/probe.md`. If a built-in already reports one of the five spans, that span
moves to `## Out of scope` with the recorded output, and the move is posted as a comment on this issue.

## Commit plan

Three work units, Conventional Commits, the first observing RED. The harness, the fixture gate and the CI workflow
already exist from v1.0.0, so no unit carries a high-risk line.

1. `test(no-impossible-length-comparison): fixtures and failing rule test`. Files:
   `test/fixtures/no-impossible-length-comparison/positive.js`,
   `test/fixtures/no-impossible-length-comparison/negative.js`,
   `test/fixtures/no-impossible-length-comparison/biome.json`, `test/rules/no-impossible-length-comparison.test.js`.
   RED: `node --test test/rules/no-impossible-length-comparison.test.js` exits 1 with `# pass 0`, because
   `rules/no-impossible-length-comparison.grit` does not exist and the positive fixture yields 0 diagnostics where 5
   are expected. The probe transcript lands in `evidence/no-impossible-length-comparison/probe.md` in this unit.
2. `feat(no-impossible-length-comparison): rule and manifest entry`. Files:
   `rules/no-impossible-length-comparison.grit` with `language js;`, one pattern per operator family in both
   directions, the member name constrained to `length` or `size`, and
   `register_diagnostic(span = $comparison, message = "...", severity = "warn")`; plus the manifest entry
   `{"noImpossibleLengthComparison": "./rules/no-impossible-length-comparison.grit"}`. GREEN: the focused file 4 of 4
   passing, `npm test` at 62, `npm run lint:fixture` exiting 0.
3. `docs(no-impossible-length-comparison): rule page, README row and false-positive budget`. Files:
   `docs/rules/no-impossible-length-comparison.md`, the README row,
   `evidence/no-impossible-length-comparison/fp-corpus.md`. If the budget is exceeded the shipped severity becomes
   `info`, posted as a comment on this issue.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin).

- `npm test` exits 0 and prints `# pass 62` with `# fail 0`: 58 after the previous rule in this milestone closes, plus
  the 4 assertions this file adds.
- `node --test test/rules/no-impossible-length-comparison.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 5 diagnostics; those diagnostics land on lines 3, 11, 19, 27 and 35; the negative
  fixture reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-impossible-length-comparison/positive.js` exits 1 and reports
  exactly 5 diagnostics on lines 3, 11, 19, 27 and 35.
- `npx biome lint test/fixtures/no-impossible-length-comparison/positive.js` exits 0 with the same 5 diagnostics.
- `npx biome lint --error-on-warnings test/fixtures/no-impossible-length-comparison/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
  `{"noImpossibleLengthComparison": "./rules/no-impossible-length-comparison.grit"}` is present and its target file
  exists.
- `npx biome inspect plugins` exits 0 and contains the line `noImpossibleLengthComparison (listed directly)`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code, the positive
  fixture at exit 1 and the negative fixture at exit 0.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs: a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source.

Recorded per rule: hits per file, hits per 1,000 lines, and ten hand-classified hits, each with `path:line`, a
classification (true positive, false positive, debatable) and one line of reasoning.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. It never ships at `warn`. When the budget is exceeded the shipped severity drops to `info`, and the
decision with its measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-impossible-length-comparison/fp-corpus.md`.

Concrete false positives this rule is expected to produce, each named before the measurement:

- A class with its own `get length()` that can return a negative number, or a `get size()` that returns a sentinel such
  as `-1`. The rule compares a member name, not a built-in, so `if (buffer.length < 0)` inside a wrapper that uses `-1`
  as an error code is reported and the code is correct for its own type.
- A proxy that forwards `length` to a value the rule cannot see, with the same consequence.
- A defensive check kept on purpose for a JavaScript caller of a TypeScript API, where the impossible branch is
  documentation for a runtime the types do not describe. This one is classified as debatable, not false positive.

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noImpossibleLengthComparison"]
}
```

The entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`. The
fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them. Install
with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the
version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

Written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-impossible-length-comparison/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/no-impossible-length-comparison.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-impossible-length-comparison/probe.md`: the RED run output; `npx biome inspect plugins` output; positive
  and negative `biome lint` output with spans; the four exit codes; `biome lint --profile-rules` output; the exact
  config and manifest entries used.
- `evidence/no-impossible-length-comparison/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits
  with `path:line`, and the final severity decision.
- The pull request body: the RED commit sha, the GREEN commit sha and the CI run URL.

## Documentation

README row, appended to the table the v1.0.0 harness created:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noImpossibleLengthComparison` | `unicorn/no-impossible-length-comparison` | `warn` | A comparison against `.length` or `.size` that is always true or always false. |

`docs/rules/no-impossible-length-comparison.md`, sections in this order: what it reports; why the branch is dead or
always taken; examples with the paired reachable comparisons; severity `warn` and the exit-code matrix; known false
positives (custom getters, sentinel values); how to enable it; evidence links; related Biome rules (none, parity row
`gap`); licensing note (concept reused from the ESLint ecosystem documentation, no rule text, message string or
implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate.

- Any comparison whose literal is reachable, so no analysis of the surrounding code decides reachability: the rule
  works on the literal alone.
- A negated or wrapped form, `!(items.length < 0)`, `Boolean(rows.length >= 0)`, and a mask such as
  `(items.length < 0) === false`.
- Comparisons whose right side is a variable, a constant reference or an expression, `items.length < 0 + 1`,
  `rows.length <= -one`.
- `!== -1` and `=== 0` style checks that are always true for the same reason but are not in the operator and literal
  set this release covers. They are candidates for a later revision, not silent misses.
- JSON, CSS, GraphQL and GritQL files: the rule head is JavaScript only.
- A member named `length` or `size` on a string, which the rule treats like any other receiver: it does not know the
  type, so a `.length` on a string and on an array report identically.
- Type-aware questions of any kind: a GritQL plugin receives no type checker.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-impossible-length-comparison"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` until then. The trace file is written to
`~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-no-impossible-length-comparison`, and the pull request body carries `Closes #<n>` with the default branch as
base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
