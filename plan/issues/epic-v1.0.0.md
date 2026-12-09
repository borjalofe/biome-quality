---
key: epic-v1-0-0
title: [EPIC] v1.0.0 parity pack: twelve code-quality gaps Biome does not cover
labels: epic, parity
milestone: v1.0.0
---

# v1.0.0 parity pack

## Context

Biome 2.6.10 covers 351 of the 1,231 ESLint rules measured in `plan/parity-table.tsv` (28.5%). Of the remaining
concepts, 293 are expressible from syntax alone. This milestone ships the twelve with the tightest false-positive
surface plus the harness every later rule reuses.

## What this epic owns

- The package itself: `biome-quality`, manifest, rule files, fixtures, CI, pre-commit hook, distribution ADR.
- The twelve rule issues listed below, each one issue and one pull request.
- The v1.0.0 release published with provenance once all twelve are merged.

## Children

- [ ] T1 harness plus `noEqualsInForTermination` (sonarjs/no-equals-in-for-termination)
- [ ] T2 `preferPromiseShorthand` (sonarjs/prefer-promise-shorthand)
- [ ] T3 `noUselessPromiseResolveReject` (unicorn/no-useless-promise-resolve-reject)
- [ ] T4 `noDuplicateModuleImports` (import-x/no-duplicates)
- [ ] T5 `noAbsoluteImportPath` (import-x/no-absolute-path)
- [ ] T6 `noWebpackLoaderSyntax` (import-x/no-webpack-loader-syntax)
- [ ] T7 `noEmptyNamedBlocks` (import-x/no-empty-named-blocks)
- [ ] T8 `noExportsAssign` (n/no-exports-assign)
- [ ] T9 `noImportTypeSideEffects` (@typescript-eslint/no-import-type-side-effects)
- [ ] T10 `noUndefinedAssignment` (sonarjs/no-undefined-assignment)
- [ ] T11 `noCodeAfterDone` (sonarjs/no-code-after-done)
- [ ] T12 `paramNames` (promise/param-names)

Issue numbers bind to this order because publication is a single manifest.

## Done when

- Every child is merged on the default branch with its test, its `docs/rules/<slug>.md` and its README row.
- `npm test` is green on CI, the manifest validates against `manifest_schema.json`, and the fixture gate exits 1 on
  every positive fixture and 0 on every negative fixture.
- v1.0.0 is published to the npm registry with provenance and the tag points at the merged default branch.

## Out of scope

No security posture rules (the sibling `biome-security` package owns that scope), no formatting or layout rules, no
type-aware rules, and no rule that has not passed its own false-positive budget. This epic carries no pull request.
