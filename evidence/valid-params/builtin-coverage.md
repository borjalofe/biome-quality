# validParams: built-in coverage

Issue #27 asks for the claim "Biome 2.6.10 reports nothing at these call sites" to be recorded rather than asserted. The
config used here is `{"root": true, "linter": {"rules": {"preset": "none"}}}` with no `plugins` entry, so no
biome-quality rule runs.

## Lint with the plugin disabled

```text
biome lint --config-path=builtin.json test/fixtures/valid-params/positive.js
  exit 0, 0 diagnostics

biome lint --config-path=builtin.json test/fixtures/valid-params/negative.js
  exit 0, 0 diagnostics
```

No built-in rule reports on either fixture, with the entire recommended preset disabled and with `preset: none`. The
parity row for `promise/valid-params` records `gap` with no evidence column, which is what this run confirms for the six
shapes the fixtures pin.

## Executed rules

```text
biome lint --config-path=builtin.json --profile-rules test/fixtures/valid-params/positive.js
Checked 1 file in 3ms. No fixes applied.
Rule execution time (does not include any preprocessing)
  total       avg         min         max         count rule
     1.121us    70.000ns    30.000ns    611.000ns     16  correctness/noTypeOnlyImportAttributes
```

One rule executed, `correctness/noTypeOnlyImportAttributes`, sixteen times, and it reports nothing here. No rule in the
executed set covers an argument count or an executor parameter list, so the five reported lines have no built-in
overlap and nothing moves to `## Out of scope` on that ground.
