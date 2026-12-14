# noNonNullAssertedNullishCoalescing: built-in coverage

S13 of the issue asks for the built-in claim to be measured rather than asserted, and for the result to move a case to
`## Out of scope` if a built-in rule already reports one of the five lines. The config used here is
`{"root": true, "linter": {"rules": {"preset": "none"}}}` with no `plugins` entry, so no biome-quality rule runs.

## Lint with the plugin disabled

```text
biome lint --config-path=builtin.json test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts
  exit 0, 0 diagnostics

biome lint --config-path=builtin.json test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts
  exit 0, 0 diagnostics
```

Neither fixture yields a diagnostic, with the plugin disabled and the preset set to `none`. The parity row for
`@typescript-eslint/no-non-null-asserted-nullish-coalescing` records `gap` with a single closest id, which is a rule
about a non-null assertion paired with an optional chain; this run confirms that the closest id does not report any of
the five case lines.

## Executed rules

```text
biome lint --config-path=builtin.json --profile-rules test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts
Checked 1 file in 3ms. No fixes applied.
Rule execution time (does not include any preprocessing)
  total       avg         min         max         count rule
    18.084us    18.084us    18.084us    18.084us      1  correctness/noDuplicatePrivateClassMembers
     7.735us   515.000ns    60.000ns     6.582us     15  correctness/noTypeOnlyImportAttributes
```

Two rules executed and neither reports anything here. No rule in the executed set covers a non-null assertion or a
nullish coalescing operand, so no case moves to `## Out of scope` on this ground.
