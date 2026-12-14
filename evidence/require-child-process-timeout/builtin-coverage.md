# requireChildProcessTimeout: built-in coverage

Issue #29, S13. Measured with the pinned Biome 2.6.10 before the rule existed, so no plugin was loaded.

## Configuration

`/tmp/b29/builtin.json` holds `{"root": true, "linter": {"rules": {"preset": "none"}}}` and no `plugins` entry.

## Transcript

```text
biome lint --config-path=/tmp/b29/builtin.json --reporter=json test/fixtures/require-child-process-timeout/positive.js
  exit 0, 0 diagnostics
biome lint --config-path=/tmp/b29/builtin.json --reporter=json test/fixtures/require-child-process-timeout/negative.js
  exit 0, 0 diagnostics
biome lint --config-path=/tmp/b29/builtin.json --profile-rules test/fixtures/require-child-process-timeout/positive.js
  exit 0
  Checked 1 file in 5ms. No fixes applied.
  Rule execution time (does not include any preprocessing)
    total       avg         min         max         count rule
       1.745us   116.000ns    70.000ns   711.000ns     15  correctness/noTypeOnlyImportAttributes
```

The profile records one executed rule, `correctness/noTypeOnlyImportAttributes`, which reports nothing on the fixture.
No built-in rule covers the case, so no case moves to `## Out of scope`. The `us` spelling stands in for the micro sign
the profile prints.
