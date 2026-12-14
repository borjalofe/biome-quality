# noLiteralCall

Issue #23 of epic #14 (milestone v1.1.0). Parity row `sonarjs/no-literal-call`, verdict `gap`.
Branch `issue/23-no-literal-call`.

## Specs

S1. Positive fixture `test/fixtures/no-literal-call/positive.js`, byte-exact from the issue body, 24 lines, five
cases, diagnostics on lines 3, 8, 13, 18 and 23: `(5)(seed)`, `"s"(argument)`, `(true)(argument)`,
`(null)(argument)`, `` `t`(name) ``.

S2. Negative fixture `test/fixtures/no-literal-call/negative.js`, byte-exact from the issue body, 26 lines, zero
diagnostics: identifier callee, computed member callee, call result as callee, immediately invoked arrow, and
`(5).toString()`.

S3. Severity `warn`: `biome lint` exits 0 alone and 1 under `--error-on-warnings`; `--error-on-warnings` on the
negative fixture exits 0.

S4. The diagnostic span is the call expression, so the reported line is the line that carries the call.

S5. Not detected, by construction: a literal in member position (`(5).toString()`), a computed or member callee, a
call result used as a callee, an immediately invoked function or arrow expression, `new` applied to a literal, a bare
numeric literal callee (a parse error), `Reflect.apply(5, null, [])`, and any type-aware question.

S6. False-positive budget from `plan/02-scope.md`: above 3 hits per file or above 5 hits per 1,000 lines means the
rule is excluded or kept at `info`; it never ships at `warn`. Ten hand-classified hits with `path:line`, the
classification and one line of reasoning.

S7. Four assertions in `test/rules/no-literal-call.test.js`: 5 diagnostics, exact lines 3/8/13/18/23, 0 on the
negative fixture, severity `warn` on every diagnostic.

S8. Documentation: README rule row, `docs/rules/no-literal-call.md` with the sections the issue lists,
`evidence/no-literal-call/probe.md` and `evidence/no-literal-call/fp-corpus.md`.

S9. Four work units, Conventional Commits, the first observing RED:
`test(rules): expect noLiteralCall diagnostics`, `feat(rules): noLiteralCall`, `docs: document noLiteralCall`,
`test: record the false-positive budget for noLiteralCall`.

S10. Trace: branch `issue/23-no-literal-call`, pull request body carries `Closes #23`, base `main`.

## Tasks

- T1 (S1, S2, S7, S9) `test(rules): expect noLiteralCall diagnostics` -- fixtures, fixture-local `biome.json`, the
  test file and the manifest entry. Observed RED: focused file 0 of 4 passing, manifest test red on the missing rule
  file by design, as the issue records.
- T2 (S1-S4, S9) `feat(rules): noLiteralCall` -- `rules/no-literal-call.grit`, GREEN on the focused file, the full
  suite and the exit-code pair.
- T3 (S4, S8, S9) `docs: document noLiteralCall` -- README row, rule page, probe transcript.
- T4 (S6, S8, S9) `test: record the false-positive budget for noLiteralCall` -- corpus measurement and
  `evidence/no-literal-call/fp-corpus.md`; a decision to drop to `info` would be an issue comment, never a rewritten
  body.

## Log

L1. User: "mergeada, continúa" -- with the standing instruction of this epic, one issue of milestone v1.1.0 per turn,
this turn's issue is #23 `noLiteralCall`.

L2. Deviation, to be posted as an issue comment: the acceptance block was written against a suite of 90 tests and 21
plugin rules. The observed baseline before this issue is 90 tests and 17 plugins, so the same criteria read 94 and 18
after the four assertions and the rule land, and the surfaces that move are the two counts, not the criteria.

L3. Probe finding: `$callee($args)` binds a parenthesized callee with its parentheses in the node text, so
`(5)(seed)` yields the text `(5)` while `"s"(argument)` yields `"s"`. The rule therefore accepts both spellings per
literal family, and a repeated-paren wrapper (`((5))`) needs the `\(*` form rather than a single optional pair.

L4. Probe finding: numeric separators (`(1_000)`) and bigint (`(5n)`) match a leading-digit class that carries
`_`, `.` and letters; a leading-dot literal (`(.5)`) needs its own alternative.
