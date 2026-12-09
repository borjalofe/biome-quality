---
key: no-duplicate-logical-operands
title: [UPDATE] Add noDuplicateLogicalOperands rule (parity: unicorn/no-duplicate-logical-operands)
labels: rule, parity
milestone: v1.1.0
---

# noDuplicateLogicalOperands

## Context

`if (entry.enabled && entry.enabled)` tests one condition twice. The expression evaluates to the operand itself on both
paths: when the first read is falsy the right side never runs, and when it is truthy the second read returns the same
value. The reader sees a two-part guard, the compiler cannot remove the repeat, and the second read can run a getter or
a proxy trap a second time. A condition that cannot distinguish anything is dead weight that survives review because
it looks like a deliberate double check, and Biome 2.6.10 reports nothing on that line.

## Scope

Detects a binary logical expression whose two operands are the same adjacent operand:

- `||` and `&&` with an identifier on both sides: `a || a`, `a && a`;
- the member form, where the whole access chain repeats: `entry.enabled && entry.enabled`,
  `config.value || config.value`;
- the same pair nested inside a longer chain, provided the two operands are adjacent siblings:
  `cache.hit || cache.hit || load(key)` reports the `cache.hit || cache.hit` pair.

The diagnostic span is the repeated pair, and the reported line is the line where that pair starts. Both operands must
be textually identical and side-effect free in the operator's own semantics: an identifier or a member access built
from identifiers, `this` and literal property names.

Not detected, by construction: different operands (`a || b`), the same operand separated by a third (`a || b || a`),
operands that differ in shape (`left.count && right.count`), the member-versus-identifier pair (`a || a.b`), and any
call expression, which is listed under `## Out of scope` because a repeated call is not the same defect.

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`.

Severity `warn`, with the correctness argument: one branch of the condition is unreachable, so the condition carries no
information beyond the single operand. Any code path the author believed was distinguished by the second test does not
exist. Per the severity matrix in `plan/00-discovery.md`, `warn` exits 0 alone and 1 under `--error-on-warnings`, which
is the dev/prod cut: a project that did not opt in keeps the diagnostic, a project that did gates on it.

## Cases

Fixtures live at `test/fixtures/no-duplicate-logical-operands/positive.js` and
`test/fixtures/no-duplicate-logical-operands/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, snippet line 3 | `return user.name \|\| user.name;` | reports line 3 | the disjunction restates one member access, so the condition is the access |
| positive, snippet line 8 | `if (record.enabled && record.enabled) {` | reports line 8 | the guard tests the same flag twice, so a false branch and a true branch cannot both be intended |
| positive, snippet line 16 | `return cache.hit \|\| cache.hit \|\| fetchFresh(key);` | reports line 16 | the duplicate sits inside a chain and is adjacent, so the value is `cache.hit` whenever it is truthy |
| positive, snippet line 21 | `while (queue.pending \|\| queue.pending) {` | reports line 21 | a loop condition that cannot change its decision on the second read |
| positive, snippet line 28 | `const value = input.value \|\| input.value;` | reports line 28 | the duplicate is in an initializer, not only in an `if` |
| negative, snippet line 3 | `return a \|\| b;` | no diagnostic | two different operands is the ordinary case |
| negative, snippet line 8 | `return left.count && right.count;` | no diagnostic | the property name matches but the object differs, so the operands are not identical |
| negative, snippet line 13 | `return a \|\| b \|\| a;` | no diagnostic | the repeated operand is not adjacent, which is a different question about the chain |
| negative, snippet line 18 | `return value >= 0 && value <= 100;` | no diagnostic | two different comparisons are not a duplicated operand |
| negative, snippet line 23 | `return flag ? a : a;` | no diagnostic | a conditional expression with identical branches is not a logical expression and belongs to another concept |

`test/fixtures/no-duplicate-logical-operands/positive.js` (30 lines, diagnostics on lines 3, 8, 16, 21 and 28):

```js
// Case 1: a return statement repeats the same binding.
export function displayName(user) {
  return user.name || user.name;
}

// Case 2: a guard repeats the same member access.
export function admit(record) {
  if (record.enabled && record.enabled) {
    return true;
  }
  return false;
}

// Case 3: the duplicate sits inside a longer chain.
export function lookup(cache, key) {
  return cache.hit || cache.hit || fetchFresh(key);
}

// Case 4: a loop condition repeats the same operand.
export function drain(queue) {
  while (queue.pending || queue.pending) {
    queue.next();
  }
}

// Case 5: an assignment whose right side repeats the operand.
export function normalize(input) {
  const value = input.value || input.value;
  return value;
}
```

`test/fixtures/no-duplicate-logical-operands/negative.js` (24 lines, zero diagnostics):

```js
// Two different operands.
export function pick(a, b) {
  return a || b;
}

// The same member name read from two different objects.
export function compare(left, right) {
  return left.count && right.count;
}

// A duplicate separated by another operand is not adjacent.
export function choose(a, b) {
  return a || b || a;
}

// Two different comparisons, not a duplicated operand.
export function inRange(value) {
  return value >= 0 && value <= 100;
}

// A conditional expression is not a logical expression.
export function label(flag, a, b) {
  return flag ? a : a;
}
```

## Why Biome 2.6.10 does not cover it

Row `unicorn/no-duplicate-logical-operands` in `plan/parity-table.tsv`, columns quoted as recorded: subject
"Disallow adjacent duplicate operands in logical expressions.", verdict `gap`, evidence `none (closest: <one rule id>)`,
category `problem`.

Verdict `gap`: no Biome lint rule and no assist action carries the concept. The evidence column records a closest
candidate id; that candidate rewrites a logical expression without looking for a repeated operand, and this body does
not reproduce Biome rule ids. The verdict rests on matching 1,231 ESLint rules by concept against the 2.6.10 inventory
measured in `plan/00-discovery.md`: 882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript ids in
the docs, 228 recommended rules and 13 assist `source` actions. No rule in that 882-id schema covers adjacent
duplicate logical operands, and `biome lint` on the two case files above reports nothing.

The first work unit records the check rather than restating it: `biome lint` over
`test/fixtures/no-duplicate-logical-operands/positive.js` and `negative.js`, and
`biome lint --profile-rules` over the positive fixture, both written to
`evidence/no-duplicate-logical-operands/probe.md`. If a built-in already reports one of the five spans, that span moves
to `## Out of scope` with the recorded output, and the move is posted as a comment on this issue.

## Commit plan

Three work units, Conventional Commits, the first observing RED. The package harness, the fixture gate and the CI
workflow already exist from v1.0.0, so no unit here carries a high-risk line.

1. `test(no-duplicate-logical-operands): fixtures and failing rule test`. Files:
   `test/fixtures/no-duplicate-logical-operands/positive.js`, `test/fixtures/no-duplicate-logical-operands/negative.js`,
   `test/fixtures/no-duplicate-logical-operands/biome.json` (fixture-local config that enables only this plugin key),
   `test/rules/no-duplicate-logical-operands.test.js`. RED: `node --test
   test/rules/no-duplicate-logical-operands.test.js` exits 1 with `# pass 0`, because
   `rules/no-duplicate-logical-operands.grit` does not exist and the positive fixture yields 0 diagnostics where 5 are
   expected. The probe transcript is written to `evidence/no-duplicate-logical-operands/probe.md` in this unit.
2. `feat(no-duplicate-logical-operands): rule and manifest entry`. Files: `rules/no-duplicate-logical-operands.grit`
   with `language js;`, one expression pattern per operator family, a repeated metavariable so both operands must be
   the same node, and `register_diagnostic(span = $pair, message = "...", severity = "warn")`; plus the manifest entry
   `{"noDuplicateLogicalOperands": "./rules/no-duplicate-logical-operands.grit"}`. GREEN: the focused file 4 of 4
   passing, `npm test` at 58, `npm run lint:fixture` exiting 0.
3. `docs(no-duplicate-logical-operands): rule page, README row and false-positive budget`. Files:
   `docs/rules/no-duplicate-logical-operands.md`, the README row, `evidence/no-duplicate-logical-operands/fp-corpus.md`.
   If the budget is exceeded the shipped severity becomes `info`, posted as a comment on this issue.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin), so only this rule's diagnostics can appear.

- `npm test` exits 0 and prints `# pass 58` with `# fail 0`: 54 assertions after v1.0.0 closes, plus the 4 assertions
  this file adds.
- `node --test test/rules/no-duplicate-logical-operands.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 5 diagnostics; those diagnostics land on lines 3, 8, 16, 21 and 28; the negative
  fixture reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-duplicate-logical-operands/positive.js` exits 1 and reports
  exactly 5 diagnostics on lines 3, 8, 16, 21 and 28.
- `npx biome lint test/fixtures/no-duplicate-logical-operands/positive.js` exits 0 with the same 5 diagnostics, the
  measured `warn` row of the severity matrix.
- `npx biome lint --error-on-warnings test/fixtures/no-duplicate-logical-operands/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
  `{"noDuplicateLogicalOperands": "./rules/no-duplicate-logical-operands.grit"}` is present and its target file exists.
- `npx biome inspect plugins` exits 0, reports the plugin rule count that v1.0.0 ends at plus this rule, and contains
  the line `noDuplicateLogicalOperands (listed directly)`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code, the positive
  fixture at exit 1 and the negative fixture at exit 0.

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.

Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs, so every number is attributable to a fixed commit set: a TypeScript
ESM library, a Node CLI, a browser utility, a test-heavy project and a CommonJS-era project. Plus this package's own
source.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, a classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or
kept at `info`. It never ships at `warn`. When the budget is exceeded the shipped severity drops to `info`, and the
decision with its measured numbers is posted as a comment on this issue and mirrored in
`evidence/no-duplicate-logical-operands/fp-corpus.md`.

Concrete false positives this rule is expected to produce, each named before the measurement:

- A repeated member access whose property is a getter with a changing return value, `if (clock.now && clock.now)`: the
  two reads can differ, so the pair is not necessarily dead. The rule cannot see the getter, so this ships as a
  false positive and is the main reason the budget exists.
- A repeated access on a proxy or an object with a trap, the same shape with the same consequence.
- A duplicated guard in generated or compiled source that a build step then removes.

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noDuplicateLogicalOperands"]
}
```

The entry is the manifest key after the package name, the form proven end to end in `plan/00-discovery.md`. The
fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them. Install
with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10, the
version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

Written by the implementation, in the repository, and linked from the pull request body.

- `test/fixtures/no-duplicate-logical-operands/`: `positive.js`, `negative.js` and the fixture-local `biome.json`.
- `test/rules/no-duplicate-logical-operands.test.js`, the 4 assertions listed under Acceptance.
- `evidence/no-duplicate-logical-operands/probe.md`: the RED run output; `npx biome inspect plugins` output; positive
  and negative `biome lint` output with spans; the four exit codes; `biome lint --profile-rules` output proving no
  built-in rule reports the five spans; the exact config and manifest entries used.
- `evidence/no-duplicate-logical-operands/fp-corpus.md`: hits per file, hits per 1,000 lines, the ten classified hits
  with `path:line`, and the final severity decision.
- The pull request body: the RED commit sha, the GREEN commit sha and the CI run URL.

## Documentation

README row, appended to the table the v1.0.0 harness created:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noDuplicateLogicalOperands` | `unicorn/no-duplicate-logical-operands` | `warn` | A logical expression whose adjacent operands are the same identifier or member access. |

`docs/rules/no-duplicate-logical-operands.md`, sections in this order: what it reports; why the condition is dead;
examples (the five positive shapes next to the negative ones); severity `warn` and the exit-code matrix; known false
positives (getters, proxies); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing
note (concept reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

Named bypasses this rule will not catch. Each is deliberate.

- A repeated call expression, `f() || f()` and `get() && get()`. The two calls are not the same operand at runtime and
  the second call is reachable, so this is a different defect (a double side effect), not a dead condition.
- Computed member access, `o[key] || o[key]`, where stability depends on the value of `key`.
- Optional chains, `o?.a || o?.a`, and parenthesised variants, whose node shape is a different tree.
- A duplicate across mixed operators, `a && a || a`, where precedence makes the operands not adjacent siblings.
- A duplicate inside a conditional expression or a comparison, `flag ? a : a`, `a === a`.
- Two operands that are equal by value but different in text, `a || (a)` or `a || this.a`.
- A duplicate operand in a `??` chain, which is not one of the two operators this release covers.
- Type-aware questions: a GritQL plugin receives no type checker.

## Trace

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-no-duplicate-logical-operands"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` until then. The trace file is written to
`~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is `issue/<n>-no-duplicate-logical-operands`, and
the pull request body carries `Closes #<n>` with the default branch as base. Tracker writes happen only through
`python3 ~/.agents/skills/plan-backlog/scripts/publish_issues.py --manifest <m> --receipts <r>` (S10).
