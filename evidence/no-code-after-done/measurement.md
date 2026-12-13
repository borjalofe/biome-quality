# noCodeAfterDone: built-in coverage

ADR 0002 makes this measurement a precondition: a rule ships only where no built-in reports the same spans. The issue
calls the parity row a `gap` with evidence `none`; this document is the evidence.

Biome `2.6.10`, Node `v22.23.2`. Scratch directory `/tmp/b12/fx`, never inside the repository, holding the two fixtures
from `test/fixtures/no-code-after-done/` copied byte for byte and a configuration file.

## Under the default preset

Configuration `/tmp/b12/fx/biome.json` is `{ "root": true }`, so the library defaults apply and no plugin is loaded:

```console
$ node node_modules/@biomejs/biome/bin/biome lint --reporter=json positive.js negative.js
```

Exit 0. Two diagnostics, neither on a reported statement:

| File | Line | Diagnostic | Span |
| --- | --- | --- | --- |
| `positive.js` | 8 | `lint/complexity/useArrowFunction` | 8-15, the function expression used as a callback |
| `negative.js` | 25 | `lint/correctness/noUnusedVariables` | 25, the unused `plain` function |

The two statements the rule exists for, `positive.js:5` and `positive.js:12`, are silent under the default preset.

## With every group enabled

A project can also turn every group on, which is the widest surface a built-in could reach. Configuration
`/tmp/b12/fx/biome-all.json` sets `preset: none` and every group `"on"` (`a11y`, `complexity`, `correctness`, `nursery`,
`performance`, `security`, `style`, `suspicious`):

```console
$ node node_modules/@biomejs/biome/bin/biome lint --config-path=biome-all.json --reporter=json positive.js negative.js
```

Exit 1. Of the 32 diagnostics, three land on the two target lines, and none of them reports the statement:

| Diagnostic | Line | What its span is | Why it is not this concept |
| --- | --- | --- | --- |
| `lint/correctness/noUndeclaredVariables` | 5, 12 | the identifiers `expect`, `saved`, `data` | the fixture declares no ambient test globals; any real project resolves them, and the diagnostic points at the identifier, not at the statement after the call |
| `lint/style/noMagicNumbers` | 12 | the literal `3` inside `toHaveLength(3)` | a number-literal rule, unrelated to the call |
| `lint/style/noDoneCallback` | 2, 8 (and `negative.js` 2, 7, 20) | the `done` parameter itself | it asks for promises instead of callbacks; it does not read what follows the call, and it is off under the default preset |

`lint/style/noDoneCallback` is worth naming: it is the closest built-in and it fires on the callback header, so a
project that enables it gets a diagnostics on the parameter, not on the dead statement. The two are complementary, not
duplicates, and this rule stays silent on the header.

## Conclusion

No built-in and no assist action reports a statement that follows a `done()` call. The parity row stays a `gap` on the
evidence of both runs, and the rule is not disqualified under ADR 0002.
