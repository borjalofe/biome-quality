# Probe: `noLiteralCall`

Measurement record for issue #23. Every command below was run in
`/home/borjalofe/Pro/mygit/biome-quality` on 2026-12-14 with `@biomejs/biome` 2.6.10, the version pinned in
`devDependencies`. Rule under test: `rules/no-literal-call.grit`, manifest key `noLiteralCall`.

## Configuration used

Fixture-local config, `test/fixtures/no-literal-call/biome.json`, which enables the plugin through the package
manifest key and turns every built-in rule off so that only the plugin can report:

```json
{
  "$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
  "root": false,
  "plugins": ["biome-quality/noLiteralCall"],
  "linter": { "rules": { "preset": "none" } }
}
```

Manifest entry, `biome-manifest.json`:

```json
{ "noLiteralCall": "./rules/no-literal-call.grit" }
```

Dogfooding entry, the repository's own `biome.json` plugin list:

```json
"biome-quality/noLiteralCall"
```

## RED, work unit 1

Before `rules/no-literal-call.grit` existed, the fixture pair, the test file and the manifest entry were committed on
their own. Observed:

```text
$ node --test test/rules/no-literal-call.test.js
# tests 4
# pass 0
# fail 4
exit 1
```

```text
$ node --test test/manifest.test.js
not ok 14 - every manifest entry names an existing rule file and documentation page
  error: 'noLiteralCall: missing rule file ./rules/no-literal-call.grit'
# tests 2
# pass 1
# fail 1
exit 1
```

The manifest-test failure is the deliberate consequence of landing the manifest entry before its rule file, as the
issue's commit plan states.

## Dialect probe: what the callee node's text looks like

The rule is one pattern, `` `$callee($args)` ``, plus a full-match regex per literal family over the callee node's own
source text. Four scratch files in `/tmp/b23/probe` measured which texts arrive and which shapes stay silent. Each was
run with `node node_modules/@biomejs/biome/bin/biome lint --config-path=c.json --reporter=json <file>`, where `c.json`
sets `root: true`, `plugins: ["./q.grit"]` and `preset: none`.

| Shape | Callee text | Reported |
| --- | --- | --- |
| `(5)(seed)` | `(5)` | yes, the parentheses stay in the text |
| `"s"(argument)` | `"s"` | yes, no parentheses to keep |
| `("s")(argument)` | `("s")` | yes, same family, parenthesized spelling |
| `((5))(seed)` | `((5))` | yes, so the wrapper is `\(*` and not one required pair |
| `(1_000)(seed)`, `(0xFF)(seed)`, `(5n)(seed)`, `(.5)(seed)`, `(1e3)(seed)` | the literal | yes, a numeric pattern that states the digits, the exponent and the suffix separately |
| `0.00008.toFixed(3)`, `0.9.toFixed(0)`, `5..toString()` | `0.00008.toFixed`, `5..toString` | no, and a permissive class that admits letters after a dot wrongly says yes |
| `` (`a${name}b`)(name) `` | the template | yes |
| a template spanning two lines | the template | yes, one diagnostic at its first line, span to the closing line |
| `(5).toString()` | `(5).toString` | no, a member callee reads as the whole member expression |
| `new (5)()` | not a call node | no, a construct expression |
| `` handler`t` `` | not a call node | no, a tagged template |
| `Reflect.apply(5, null, [])` | `Reflect.apply` | no |
| `((value) => value + 1)(seed)` | the arrow | no |
| `handler()`, `registry[key]()` | the identifier, the member | no |

The fifth row is a measured defect, not a shape: the first revision of the numeric pattern was
`[0-9][0-9A-Za-z_.]*`, which reads `0.00008.toFixed` as a number. A corpus measurement over 376,380 lines found four
hits of that class in one bundled file and none were true positives, so the pattern was rewritten to state the digits,
the exponent and the bigint suffix separately. `evidence/no-literal-call/fp-corpus.md` carries the four hits.

Two consequences are in the rule as written. Every family needs both spellings, because a parenthesized callee keeps
its parentheses. And the member case needs no guard of its own, because there is no shape in which a member callee's
text is a bare literal.

## Plugin inventory

```text
$ node node_modules/@biomejs/biome/bin/biome inspect plugins
  i The configuration enables 18 plugin rules.
  - noLiteralCall (listed directly)
exit 0
```

## Positive fixture, human reporter

```text
$ node node_modules/@biomejs/biome/bin/biome lint test/fixtures/no-literal-call/positive.js
test/fixtures/no-literal-call/positive.js:3:10 plugin
test/fixtures/no-literal-call/positive.js:8:10 plugin
test/fixtures/no-literal-call/positive.js:13:10 plugin
test/fixtures/no-literal-call/positive.js:18:10 plugin
test/fixtures/no-literal-call/positive.js:23:10 plugin
```

Five diagnostics, one per case, on the lines the issue names. The span starts at column 10 and covers the call
expression:

```text
  > 3 |   return (5)(seed);
      |          ^^^^^^^^^
```

Exit codes, the severity pair from the acceptance list:

```text
$ node node_modules/@biomejs/biome/bin/biome lint test/fixtures/no-literal-call/positive.js ; echo $?
0

$ node node_modules/@biomejs/biome/bin/biome lint --error-on-warnings test/fixtures/no-literal-call/positive.js ; echo $?
1

$ node node_modules/@biomejs/biome/bin/biome lint --error-on-warnings test/fixtures/no-literal-call/negative.js ; echo $?
Checked 1 file in 11ms. No fixes applied.
0
```

## The plugin rule is the only rule reporting

```text
$ node node_modules/@biomejs/biome/bin/biome lint --profile-rules test/fixtures/no-literal-call/positive.js
Rule execution time (does not include any preprocessing)
  total       avg         min         max         count rule
     7.154ms     7.154ms     7.154ms     7.154ms      1  plugin/biome-quality/noLiteralCall
     6.713us   447.000ns   230.000ns     3.287us     15  correctness/noTypeOnlyImportAttributes
```

The plugin rule is the only rule above that produced diagnostics, which is the check that no renamed built-in rule
reports on the same lines.

## Built-in recheck

The verdict column of the parity row is `gap` with an empty evidence cell, so the claim is that no built-in rule
reports on these fixtures. Confirmed on copies in a clean directory, with no plugin loaded at all:

```text
$ cat /tmp/b23/builtin/biome.json
{ "root": true, "linter": { "rules": { "preset": "none" } } }

$ node node_modules/@biomejs/biome/bin/biome lint --reporter=summary /tmp/b23/builtin/files
Checked 2 files in 25ms. No fixes applied.
exit 0
```

No diagnostic from any of the 882 rule ids in the 2.6.10 configuration schema.

## Cross-check with the in-repo linter

`npm test` after the rule and its page landed: `# tests 94`, `# pass 94`, `# fail 0`, exit 0. The baseline before this
issue was 90 tests and 17 plugin rules, so the four assertions and one rule account for the whole difference.
`node test/fixture-gate.mjs`: 36 files checked, 0 failures.
