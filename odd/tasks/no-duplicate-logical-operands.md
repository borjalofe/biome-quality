# noDuplicateLogicalOperands (issue 15, milestone v1.1.0)

Feature document for ODD tracking. The specification is issue #15; this file quotes it and records execution.
Branch `issue/15-no-duplicate-logical-operands`, base `main` = `0d6a604`, three work units, one PR with `Closes #15`.

## Specs

S1. Context, quoted: "`if (entry.enabled && entry.enabled)` tests one condition twice. The expression evaluates to the
operand itself on both paths: when the first read is falsy the right side never runs, and when it is truthy the second
read returns the same value. The reader sees a two-part guard, the compiler cannot remove the repeat, and the second
read can run a getter or a proxy trap a second time."

S2. Scope, quoted: "Detects a binary logical expression whose two operands are the same adjacent operand:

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

Target language: JavaScript, the grammar proven with a `language js;` head in `plan/00-discovery.md`."

S3. Severity, quoted: "Severity `warn`, with the correctness argument: one branch of the condition is unreachable, so
the condition carries no information beyond the single operand. Any code path the author believed was distinguished by
the second test does not exist. Per the severity matrix in `plan/00-discovery.md`, `warn` exits 0 alone and 1 under
`--error-on-warnings`, which is the dev/prod cut: a project that did not opt in keeps the diagnostic, a project that
does gates on it."

S4. Cases, quoted: "Fixtures live at `test/fixtures/no-duplicate-logical-operands/positive.js` and
`test/fixtures/no-duplicate-logical-operands/negative.js`."

| Fixture | Code | Expected | Why (quoted) |
| --- | --- | --- | --- |
| positive, snippet line 3 | `return user.name \|\| user.name;` | reports line 3 | "the disjunction restates one member access, so the condition is the access" |
| positive, snippet line 8 | `if (record.enabled && record.enabled) {` | reports line 8 | "the guard tests the same flag twice, so a false branch and a true branch cannot both be intended" |
| positive, snippet line 16 | `return cache.hit \|\| cache.hit \|\| fetchFresh(key);` | reports line 16 | "the duplicate sits inside a chain and is adjacent, so the value is `cache.hit` whenever it is truthy" |
| positive, snippet line 21 | `while (queue.pending \|\| queue.pending) {` | reports line 21 | "a loop condition that cannot change its decision on the second read" |
| positive, snippet line 28 | `const value = input.value \|\| input.value;` | reports line 28 | "the duplicate is in an initializer, not only in an `if`" |
| negative, snippet line 3 | `return a \|\| b;` | no diagnostic | "two different operands is the ordinary case" |
| negative, snippet line 8 | `return left.count && right.count;` | no diagnostic | "the property name matches but the object differs, so the operands are not identical" |
| negative, snippet line 13 | `return a \|\| b \|\| a;` | no diagnostic | "the repeated operand is not adjacent, which is a different question about the chain" |
| negative, snippet line 18 | `return value >= 0 && value <= 100;` | no diagnostic | "two different comparisons are not a duplicated operand" |
| negative, snippet line 23 | `return flag ? a : a;` | no diagnostic | "a conditional expression with identical branches is not a logical expression and belongs to another concept" |

S5. Fixture bodies, quoted verbatim from the issue (positive: 30 lines, diagnostics on 3, 8, 16, 21, 28):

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

Negative (24 lines, zero diagnostics):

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

S6. Built-in coverage check, quoted: "The first work unit records the check rather than restating it: `biome lint` over
`test/fixtures/no-duplicate-logical-operands/positive.js` and `negative.js`, and `biome lint --profile-rules` over the
positive fixture, both written to `evidence/no-duplicate-logical-operands/probe.md`. If a built-in already reports one
of the five spans, that span moves to `## Out of scope` with the recorded output, and the move is posted as a comment on
this issue."

S7. Commit plan, quoted: "Three work units, Conventional Commits, the first observing RED."

1. "`test(no-duplicate-logical-operands): fixtures and failing rule test`. Files:
   `test/fixtures/no-duplicate-logical-operands/positive.js`, `test/fixtures/no-duplicate-logical-operands/negative.js`,
   `test/fixtures/no-duplicate-logical-operands/biome.json` (fixture-local config that enables only this plugin key),
   `test/rules/no-duplicate-logical-operands.test.js`. RED: `node --test
   test/rules/no-duplicate-logical-operands.test.js` exits 1 with `# pass 0`, because
   `rules/no-duplicate-logical-operands.grit` does not exist and the positive fixture yields 0 diagnostics where 5 are
   expected. The probe transcript is written to `evidence/no-duplicate-logical-operands/probe.md` in this unit."
2. "`feat(no-duplicate-logical-operands): rule and manifest entry`. Files: `rules/no-duplicate-logical-operands.grit`
   with `language js;`, one expression pattern per operator family, a repeated metavariable so both operands must be
   the same node, and `register_diagnostic(span = $pair, message = "...", severity = "warn")`; plus the manifest entry
   `{"noDuplicateLogicalOperands": "./rules/no-duplicate-logical-operands.grit"}`."
3. "`docs(no-duplicate-logical-operands): rule page, README row and false-positive budget`. Files:
   `docs/rules/no-duplicate-logical-operands.md`, the README row,
   `evidence/no-duplicate-logical-operands/fp-corpus.md`. If the budget is exceeded the shipped severity becomes
   `info`, posted as a comment on this issue."

S8. Acceptance, quoted commands and expected results:

- "`npm test` exits 0 and prints `# pass 58` with `# fail 0`: 54 assertions after v1.0.0 closes, plus the 4 assertions
  this file adds."
- "`node --test test/rules/no-duplicate-logical-operands.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 5 diagnostics; those diagnostics land on lines 3, 8, 16, 21 and 28; the negative
  fixture reports 0; every reported diagnostic carries `severity` `warn`."
- "`npx biome lint --error-on-warnings test/fixtures/no-duplicate-logical-operands/positive.js` exits 1 and reports
  exactly 5 diagnostics on lines 3, 8, 16, 21 and 28."
- "`npx biome lint test/fixtures/no-duplicate-logical-operands/positive.js` exits 0 with the same 5 diagnostics, the
  measured `warn` row of the severity matrix."
- "`npx biome lint --error-on-warnings test/fixtures/no-duplicate-logical-operands/negative.js` exits 0 with 0
  diagnostics."
- "`node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
  `{"noDuplicateLogicalOperands": "./rules/no-duplicate-logical-operands.grit"}` is present and its target file exists."
- "`npx biome inspect plugins` exits 0, reports the plugin rule count that v1.0.0 ends at plus this rule, and contains
  the line `noDuplicateLogicalOperands (listed directly)`."
- "`npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code, the positive
  fixture at exit 1 and the negative fixture at exit 0."

S9. False-positive budget, quoted: "Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`.
Corpus: five small OSS repositories at pinned commits, recorded with repository, commit sha and kind in
`evidence/corpus.md` before the measurement runs [...] a TypeScript ESM library, a Node CLI, a browser utility, a
test-heavy project and a CommonJS-era project. Plus this package's own source. Recorded per rule: hits per file, hits
per 1,000 lines [...], and ten hand-classified hits, each with `path:line`, a classification (true positive, false
positive, debatable) and one line of reasoning. Thresholds from `plan/02-scope.md`: above 3 hits per file or above 5
hits per 1,000 lines means the rule is excluded or kept at `info`. It never ships at `warn`. When the budget is exceeded
the shipped severity drops to `info`, and the decision with its measured numbers is posted as a comment on this issue
and mirrored in `evidence/no-duplicate-logical-operands/fp-corpus.md`."

Expected false positives, quoted: "A repeated member access whose property is a getter with a changing return value,
`if (clock.now && clock.now)`: the two reads can differ [...] A repeated access on a proxy or an object with a trap [...]
A duplicated guard in generated or compiled source that a build step then removes."

S10. How to use, quoted: consumer `biome.json` `{"plugins": ["biome-quality/noDuplicateLogicalOperands"]}`; "The
fixtures add `"linter": {"rules": {"preset": "none"}}` next to it so that only the plugin rule reports on them."

S11. Documentation, quoted: README row
`| `noDuplicateLogicalOperands` | `unicorn/no-duplicate-logical-operands` | `warn` | A logical expression whose adjacent operands are the same identifier or member access. |`
and `docs/rules/no-duplicate-logical-operands.md` "sections in this order: what it reports; why the condition is dead;
examples (the five positive shapes next to the negative ones); severity `warn` and the exit-code matrix; known false
positives (getters, proxies); how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing
note (concept reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied)."

S12. Out of scope, quoted: "A repeated call expression, `f() || f()` and `get() && get()` [...] Computed member
access, `o[key] || o[key]` [...] Optional chains, `o?.a || o?.a`, and parenthesised variants [...] A duplicate across
mixed operators, `a && a || a` [...] A duplicate inside a conditional expression or a comparison, `flag ? a : a`,
`a === a`. Two operands that are equal by value but different in text, `a || (a)` or `a || this.a`. A duplicate operand
in a `??` chain, which is not one of the two operators this release covers. Type-aware questions: a GritQL plugin
receives no type checker."

S13. Trace, quoted: `{"tracker":"issue","issue":15,"repository":"borjalofe/biome-quality","branch":"issue/15-no-duplicate-logical-operands"}`,
pull request body carries `Closes #15` with the default branch as base.

## Tasks

| ID | Spec | Route | Commit | Status |
| --- | --- | --- | --- | --- |
| T1 | S4, S5, S6, S7.1 | inline: fixtures byte-exact, fixture config, RED test, probe transcript | `563ee08` | done |
| T2 | S2, S3, S7.2, S11 page | inline: rule plus manifest entry plus package `biome.json` plus the rule page | see Log | pending |
| T3 | S11 README row, S9 | inline: README row, corpus measurement | see Log | done |
| T4 | S8, S13 | inline: acceptance battery, push, PR, issue comment | see Log | pending |

## Log

L1 (user request, verbatim): "con qué continuamos?" then, on the offered choice, "start-issue-15".

L2 (evidence, T1 start): the issue's acceptance S8 states `# pass 58` with "54 assertions after v1.0.0 closes". That
count is stale: `main` at `0d6a604` runs 62 tests, not 54, because v1.0.0 closed with ten rules whose suites exceed the
number the issue author predicted. The requirement is "the suite that v1.0.0 ends at plus the assertions this file
adds", so the number moves to 62 + the file's own count. Recorded on the issue as a comment, not by editing the body.

L3 (deviation, T2): the issue puts the rule page in unit 3, but `test/manifest.test.js` asserts that every manifest entry
names an existing documentation page, so unit 2 alone leaves `npm test` red. The page moved into unit 2 and the README
row and the corpus stay in unit 3. Recorded on the issue as a comment.

L4 (T1 evidence): RED observed before the rule existed: `node --test
test/rules/no-duplicate-logical-operands.test.js` gave `# tests 4`, `# pass 0`, `# fail 4`, and the fixture config gave
exit 1 with `Biome manifest does not export rule noDuplicateLogicalOperands.` The built-in probe found no report on the
five spans under the recommended preset, and none under `complexity/useSimplifiedLogicExpression` enabled as an error.

L5 (T2 evidence): the rule as written reports the seven scoped shapes and none of the eight excluded ones in a scratch
probe, and the fixture pair lands 5 diagnostics on lines 3, 8, 16, 21 and 28. `npm test` at the unit boundary: 66 tests,
66 pass, 0 fail. `npx biome inspect plugins` lists `noDuplicateLogicalOperands (listed directly)`.

L6 (T3 evidence): the corpus measurement is 0 hits over the five declared repositories (127 files, 37,513 lines) and 0
over the sixteen supplementary ones (1,695 files, 338,867 lines). The harness check is the package's own source: 5 hits,
all in the positive fixture, so the rule was loaded and a zero is a produced zero. The three declared false-positive
classes report on a three-case probe at lines 3, 8 and 13, which is why the severity stays `warn`; the corpus itself
contains none of them, so there is no hand-classified hit to record and the table says so. Budget: 0 per file against 3,
0.00 per 1,000 lines against 5.
