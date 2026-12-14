# Phase 2: proposed scope for v1.0.0

## Selection criteria

A gap rule enters v1.0.0 only when all five hold:

1. It detects a defect with a plausible consequence, not a matter of taste.
2. It is decidable from the syntactic shape of one statement, expression or import in one file.
3. No Biome 2.6.10 lint rule and no assist action covers the concept (measured, `plan/parity-table.tsv`).
4. It does not collide with the security posture scope of the sibling `biome-security` package.
5. Its false-positive surface is bounded by construction, or an explicit allow-list can bound it.

## The v1.0.0 rules

| Key | Source ESLint rule | Detects | Severity | Known false positives |
| --- | --- | --- | --- | --- |
| `noEqualsInForTermination` | sonarjs/no-equals-in-for-termination | An equality operator in the termination of a `for` whose update step is not a unit step, for example `for (let i = 0; i != 12; i += 3)`: the loop never ends when the bound is stepped over | `warn` (infinite loop) | A descending step with an exact reachable bound, and a bound that is a variable the update never skips. The value-based upstream exemption is replaced by a syntactic unit-step exemption, so a reachable non-unit bound is a declared false negative. The assignment-in-termination shape belongs to the ESLint `no-cond-assign` concept and is out of scope for this rule |
| `preferPromiseShorthand` | sonarjs/prefer-promise-shorthand | `new Promise((resolve) => resolve(value))` | `info` | Executor functions that do more than forward a single value are not reported |
| `noUselessPromiseResolveReject` | unicorn/no-useless-promise-resolve-reject | `return Promise.resolve(x)` inside an `async` function | `info` | A deliberate adoption boundary when the function may later become sync-only |
| `noDuplicateModuleImports` | import-x/no-duplicates | two `import` statements naming the same module | `info` | Type-only and value imports of the same module are also flagged; the message says so |
| `noAbsoluteImportPath` | import-x/no-absolute-path | `import x from "/abs/path"` | `info` | None expected: absolute specifiers are not portable |
| `noWebpackLoaderSyntax` | import-x/no-webpack-loader-syntax | `require("style-loader!./x.css")` | `info` | Bundler-specific builds that really use inline loaders |
| `noEmptyNamedBlocks` | import-x/no-empty-named-blocks | `import {} from "mod"` | `info` | None expected |
| `noExportsAssign` | n/no-exports-assign | `exports = module.exports = ...` and `exports = value` | `warn` (broken exports) | None expected |
| `noImportTypeSideEffects` | @typescript-eslint/no-import-type-side-effects | `import { type A, B } from "mod"` where the import could be `import type` | `info` | Inline `type` modifiers are legal; the rule only reports mixed specifiers |
| `noUndefinedAssignment` | sonarjs/no-undefined-assignment | `let x = undefined` and `x = undefined` on a declared binding | `info` | Deliberate reset of a variable to `undefined` |
| `noCodeAfterDone` | sonarjs/no-code-after-done | statements after a `done()` call inside a test callback | `warn` (silently skipped assertions) | Custom callbacks that name a different function `done` |
| `paramNames` | promise/param-names | `new Promise((ok, fail) => ...)` | `info` | Deliberate naming in codebases that never use the `resolve`/`reject` pair |

Nine `info`, three `warn` with a correctness argument (`noEqualsInForTermination`, `noExportsAssign`,
`noCodeAfterDone`), zero `error`. The dev/prod cut is
`biome lint --error-on-warnings` in CI.

**Correction, issue #9.** `noExportsAssign` left v1.0.0 during implementation. Biome's default preset already ships
`lint/suspicious/noGlobalAssign`, which reports every in-scope form at the same line, resolves scope where the planned
name-based GritQL pattern could not, and runs at `error`. With the duplicate removed, v1.0.0 ships eleven rules: nine
`info` and two `warn` (`noEqualsInForTermination`, `noCodeAfterDone`). The measurement is in
[`evidence/no-exports-assign/builtin-coverage.md`](../evidence/no-exports-assign/builtin-coverage.md) and the parity row
now reads `covered`.

**Correction, issue #10.** `noImportTypeSideEffects` left v1.0.0 for the same reason, one step stronger: its premise
treated `useImportType` as an assist action, and in 2.6.10 it is the recommended lint rule `lint/style/useImportType`,
which reports the three specified spans and rewrites all of them with `biome check --write`. v1.0.0 ships ten rules:
eight `info` and two `warn`. The measurement is in
[`evidence/no-import-type-side-effects/builtin-coverage.md`](../evidence/no-import-type-side-effects/builtin-coverage.md).

## Band A, v1.1.0: fifteen literal-shape rules

Admitted on the same argument as v1.0.0, without a corpus measurement, because the detected form is literal and no
legitimate code matches it. Triage behind the selection: of the 291 gaps, 76 are upstream `problem` rules and 215 are
`suggestion` rules; about 30 of the 78 are security posture and belong to `biome-security`; of what remains, these
fifteen need no member-name knowledge, no call-arity semantics and no judgment.

| Key | Source ESLint rule | Detects | Severity |
| --- | --- | --- | --- |
| `noDuplicateLogicalOperands` | unicorn/no-duplicate-logical-operands | `a \|\| a`, `a && a` with the same adjacent operand | `warn` (dead condition) |
| `noImpossibleLengthComparison` | unicorn/no-impossible-length-comparison | `.length < 0`, `.size === -1`, `.length >= 0` | `warn` (branch is dead or always taken) |
| `noObjectAsDefaultParameter` | unicorn/no-object-as-default-parameter | `= {}` or `= []` as a parameter default | `warn` (the default is rebuilt per call, so writes into it are silently discarded; a named constant is where cross-call sharing actually happens) |
| `preferThenCatch` | unicorn/prefer-then-catch | `.then(onOk, onErr)` | `info` |
| `noArrayFillWithReferenceType` | unicorn/no-array-fill-with-reference-type | `arr.fill([])`, `fill({})`, `fill(new X())` | `warn` (every slot aliases one object) |
| `noUrlInSearchParams` | unicorn/no-url-in-search-params | `new URLSearchParams("http://x")` | `info` |
| `noNonExistentOperator` | sonarjs/non-existent-operator | `=+`, `=-`, `=!` | `warn` (assignment where a compound assignment was meant) |
| `noUselessIncrement` | sonarjs/no-useless-increment | `i = i++`, `i = i--` | `warn` (the increment is discarded) |
| `noLiteralCall` | sonarjs/no-literal-call | `(5)()`, `"s"()` | `warn` (runtime TypeError) |
| `noSameArgumentAssert` | sonarjs/no-same-argument-assert | `assert.equal(x, x)` | `warn` (asserts nothing) |
| `noCommaOrLogicalOrCase` | sonarjs/comma-or-logical-or-case | `case a, b:` and `case a \|\| b:` | `warn` (only one value is matched) |
| `noNewStatics` | promise/no-new-statics | `new Promise.resolve()` | `info` (the corpus finds a majority of hits on a receiver bound to another promise library) |
| `validParams` | promise/valid-params | wrong arity for `then`, `catch`, `finally`, executor | `info` |
| `noNonNullAssertedNullishCoalescing` | @typescript-eslint/no-non-null-asserted-nullish-coalescing | `a! ?? b` | `warn` (the assertion defeats the operator) |
| `requireChildProcessTimeout` | n/require-child-process-timeout | `spawn` or `exec` with no timeout and no signal | `info` |

Eleven `warn`, four `info`, zero `error`. The false-positive budget stays a work unit inside each issue: a rule that
exceeds it is excluded or held at `info`, and the deviation goes to the issue as a comment.

**Correction, issue #22.** `noUselessIncrement` left v1.1.0 with no rule file. Deciding `i = i++` needs the same text on
both sides of the assignment, and Biome 2.6.10's GritQL cannot state that: an assignment snippet with a metavariable
target matches nothing, the postfix update expression is unreachable from a snippet or a node pattern, and the only
remaining anchor, a full-match regex over the statement text, cannot repeat a capture (no backreferences, no capturing
groups). The concept is now `not-expressible` in `plan/parity-table.tsv` under
[ADR 0003](../docs/adr/0003-a-rule-that-compares-two-subtrees-does-not-ship.md).

**Correction, issue #25.** `noCommaOrLogicalOrCase` left v1.1.0 with no rule file. The concept is decidable from
the file, but the pattern language cannot name the position: a `case` label is reachable only through a switch pattern
that spells out every clause and every consequent, `$$$` has no meaning in either position, and the `case` node kinds
fail the plugin load (ADR 0004). The concept is now `not-expressible` in `plan/parity-table.tsv`.

**Correction, issue #26.** `noNewStatics` ships at `info` instead of the declared `warn`. The corpus measures 78 hits in
503,154 lines with 71 of them on a receiver bound to another promise library (`require('bluebird')`, a project-local
module named `Promise`), which trips both declared limits: 23 hits in `silexlabs/unifile` `test/index.js` and 5.03 hits
per 1,000 lines in `fahad19/firenze`. v1.1.0 ships thirteen rules: eight `warn` and five `info`.

Two candidates were considered and refused from Band A: `unicorn/no-incorrect-template-string-interpolation` needs a
model of how an escaping mistake renders, and `unicorn/consistent-assert` needs a configurable convention.

## Named exclusions

| Excluded | Count | Reason |
| --- | --- | --- |
| Formatting and layout | 210 rules | The formatter owns layout; `biome migrate eslint` reports 95 as obsolete or covered by a formatter option |
| Type-aware rules | 94 | A GritQL plugin receives no type checker |
| Regex AST analysis | 241 | A plugin matches syntax-tree snippets and cannot parse a regex literal into a regex AST |
| Semantic, dataflow and metric rules | part of the 241 | Counting, reachability and taint analysis are not expressible |
| Module resolution, filesystem, file path, comments, ordering | part of the 241 | Not exposed to a plugin |
| JSDoc, perfectionist, `@stylistic` families | 198 | Documentation lint, sorting and formatting scopes |
| Dead families | 2 | `eslint-plugin-deprecation` archived and unloadable; `eslint-plugin-redundant-undefined` frozen in 2023 |
| Security posture rules | about 30 candidates | The sibling `biome-security` package owns that scope: `sonarjs/no-os-command-from-path`, cookie flags, CSP, HSTS, clear-text protocols, weak ciphers |
| `promise/no-multiple-resolved` | 1 | Needs counting resolutions inside a function body; GritQL has no counting primitive |

Remaining gap pool for later releases: 289 concepts in `plan/gap-inventory.md`.

## False-positive budget

Corpus: five small OSS repositories cloned at a pinned commit, plus this package's own source once it exists. Chosen for
language and stack spread: a TypeScript ESM library, a Node CLI, a browser utility, a test-heavy project and a
CommonJS-era project. For each rule the issue records: hits per file, hits per 1,000 lines, and ten hand-classified
hits. A rule above three hits per file or above five per 1,000 lines on the corpus is excluded or kept at `info`;
it never ships at `warn`.

## Release plan

| Release | Content | Gate |
| --- | --- | --- |
| v1.0.0 | The twelve rules above plus the harness in the first issue | Parity table, FP budget, manifest schema validation, CI green |
| v1.1.0 | Band A: the fifteen literal-shape rules admitted by argument | Each rule carries its budget as a work unit; over budget means excluded or `info` |
| v1.2.0 | Measured wave: unicorn array and DOM, the fourteen remaining `promise/*` gaps, and heuristics | Every admitted rule has `plan/evidence/<slug>.md` with corpus shas, raw counts and ten classified hits |

No issue is created for a rule that has not passed its own budget measurement. That is why v1.1.0 and v1.2.0 are epics
with named candidate pools rather than issue lists.

## Risks

- False positives on real code are the main failure mode; the budget is the control, and the review of the tenth
  classified hit is where a rule usually dies.
- The gap verdicts were produced by concept search against a corpus of 723 rule descriptions. A wrong `gap` verdict
  ships a rule that duplicates Biome behavior; the FP probe and `biome lint --profile-rules` catch that during
  implementation, and the issue body must record the check.
- Distribution is unproven at registry level: publishing with provenance requires the repository to exist first.
