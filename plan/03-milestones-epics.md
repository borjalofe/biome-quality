# Phase 3: milestones and epics

Three milestones, one per release. Epics are issues prefixed `[EPIC]` with a child checklist; an epic never carries a
pull request and never has children in a different milestone. Milestones are real GitHub objects and must exist before
the manifest is published, because the publisher takes an integer milestone number.

## Implementation decisions that every issue depends on

- Package name: `biome-quality` (the npm registry returns 404 for it; the control `@biomejs/biome` returns 200).
- Repository: `borjalofe/biome-quality`, public, no mirror, MIT.
- No build step: the package ships `.grit` files plus `biome-manifest.json`; `package.json` exposes
  `"exports": {"biome": "./biome-manifest.json"}`.
- Test runner: `npm test` runs `node --test test/`. Fixtures live in `test/fixtures/<slug>/positive.<ext>` and
  `test/fixtures/<slug>/negative.<ext>`, where `<ext>` is `js`, `ts` or `cjs` per rule: `ts` where the case needs type
  syntax, `cjs` where it needs CommonJS semantics, `js` otherwise. The harness lints every fixture extension it finds;
  the test asserts the diagnostic count and the reported line.
- Manifest validation test: `ajv` against `node_modules/@biomejs/biome/manifest_schema.json`, pinned
  `@biomejs/biome` 2.6.10 as a devDependency.
- CI: GitHub Actions, Node 22, `npm test`, plus a fixture gate that runs `biome lint --error-on-warnings` and expects
  exit 1 on the positive fixture and 0 on the negative fixture. CI is part of the first work unit.
- Pre-commit: a hook running `npm test` only.
- ADR `docs/adr/0001-distribution.md`: single package, no mirror, provenance publishing, severity inside the rule.

## Milestone v1.0.0: parity pack

Epic: `[EPIC] v1.0.0 parity pack: twelve code-quality gaps Biome does not cover`

Children, in order (issue number binds to this order at publication):

1. T1 harness plus `noEqualsInForTermination` (sonarjs/no-equals-in-for-termination)
2. T2 `preferPromiseShorthand` (sonarjs/prefer-promise-shorthand)
3. T3 `noUselessPromiseResolveReject` (unicorn/no-useless-promise-resolve-reject)
4. T4 `noDuplicateModuleImports` (import-x/no-duplicates)
5. T5 `noAbsoluteImportPath` (import-x/no-absolute-path)
6. T6 `noWebpackLoaderSyntax` (import-x/no-webpack-loader-syntax)
7. T7 `noEmptyNamedBlocks` (import-x/no-empty-named-blocks)
8. T8 `noExportsAssign` (n/no-exports-assign)
9. T9 `noImportTypeSideEffects` (@typescript-eslint/no-import-type-side-effects)
10. T10 `noUndefinedAssignment` (sonarjs/no-undefined-assignment)
11. T11 `noCodeAfterDone` (sonarjs/no-code-after-done)
12. T12 `paramNames` (promise/param-names)

Closure: all twelve merged, `npm test` green, manifest validates, a v1.0.0 release publishes with provenance.

## Milestone v1.1.0: fifteen literal-shape rules admitted by argument

Epic: `[EPIC] v1.1.0 second wave: fifteen literal-shape defects`

Children: T13-T27, one issue per rule, listed in `plan/issues/epic-v1.1.0.md` and in `plan/02-scope.md` under Band A. The pool that used to live here (unicorn array and DOM, `n/prefer-global/*`, `promise/*`) moved to v1.2.0, where admission requires a corpus measurement.

Correction, issue #22: this milestone ships thirteen rules. `noUselessIncrement` left the wave because Biome 2.6.10's
GritQL cannot compare the two sides of an assignment (ADR 0003), so the concept is `not-expressible` rather than
delivered. See `plan/02-scope.md` for the corrected count.

Correction, issue #25: `noCommaOrLogicalOrCase` also left the wave. The label of a `case` clause is a position the
snippet language cannot name, because a switch matches only when every clause and consequent is spelled out (ADR
0004), so the concept is `not-expressible` as well.

Correction, issue #26: `noNewStatics` ships at `info`, not `warn`. Its corpus reports 78 hits in 503,154 lines, 71 of them
on a receiver bound to another promise library, so the per-file limit (23) and the per-1,000-line limit (5.03) are both
tripped. The wave is thirteen rules: eight `warn`, five `info`.

No child issues yet. The epic carries the named pools from `plan/gap-inventory.tsv`: unicorn array and collection rules
(`no-array-reverse`, `no-array-splice`, `prefer-array-flat`, `no-array-concat-in-loop`, `prefer-array-from-async`,
`prefer-array-from-range`), unicorn DOM rules (`prefer-dom-node-append`, `prefer-dom-node-remove`,
`prefer-dom-node-replace-children`, `prefer-dom-node-html-methods`, `doms-node-dataset`), `n/prefer-global/*` (7 rules),
`promise/*` (14 remaining) and `unicorn/prefer-number-coercion`, `unicorn/prefer-string-repeat`,
`unicorn/prefer-array-slice`, `unicorn/no-unnecessary-slice-end`.

Rule: a child issue is created only after that rule passed its own false-positive budget on the corpus. An epic child is
never a placeholder.

## Milestone v1.2.0: heuristics

Epic: `[EPIC] v1.2.0 heuristics: judgment rules at info severity only`

Named pool: `unicorn/prefer-ternary`, `unicorn/prefer-early-return`, `unicorn/prefer-switch`,
`unicorn/prefer-simple-condition-first`, `unicorn/prefer-simplified-conditions`, `unicorn/prefer-combined-guards`,
`unicorn/prefer-logical-operator-over-ternary`, `sonarjs/elseif-without-else`, `sonarjs/bool-param-default`,
`unicorn/consistent-optional-chaining`, `unicorn/consistent-conditional-object-spread`.

Gate: measured acceptance rate on the corpus, published in the issue before implementation; any rule whose acceptance
rate is below 80% of its hits stays out. Severity `info` only, never `warn`.

## Publication order

Publication is a single manifest published once; issue numbers therefore bind to the list order above. Milestones must
be created first and their integers recorded, then the manifest is generated from `plan/issues/*.md` with those
integers, then the digest is computed and presented for approval. A change to any body changes the digest and requires
renewed approval.
