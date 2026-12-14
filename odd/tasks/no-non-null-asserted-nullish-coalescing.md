# noNonNullAssertedNullishCoalescing (issue #28, epic v1.1.0 T26)

Concept: a TypeScript non-null assertion as the left operand of `??` denies the only case the operator exists to handle.
Specification: the `[UPDATE]` body of issue #28, quoted verbatim below. Where this document and the issue disagree, the
issue wins.

## Specs

- S1. "Detects a TypeScript non-null assertion that is the left operand of a nullish coalescing expression,
  `left! ?? right`. The assertion may sit on an identifier, on a member expression, or on a call result; the rule matches
  the assertion itself, in any expression position (return, argument, assignment, class method)."
- S2. Positive cases, each reporting the line named with a span that "covers" the assertion: line 3
  `return input! ?? "untitled";`; line 7 `return value! ?? 0;`; line 11
  `return config! ?? defaultSettings;`; line 15 `return items.find((item) => item !== "")! ?? "none";`; line 22
  `return this.label! ?? fallback;`.
- S3. Negative cases, no diagnostic: line 3 `return input ?? "untitled";`; line 7
  `return input?.trim() ?? "untitled";`; line 11 `return input!.trim();`; line 15
  `return (input ?? "untitled")!.toUpperCase();`; line 22 `return input!.trim();` after an explicit null check.
- S4. "Target language: TypeScript. The fixtures use `.ts`, the extension the harness lints for every rule that needs
  type syntax."
- S5. "Severity `warn`, with the correctness argument: the two halves contradict each other, so at least one of them is
  wrong in every hit." The issue keeps the path to `info` open: "the rule still ships `info` if the false-positive budget
  in work unit 4 is exceeded."
- S6. Acceptance: "`node --test test/rules/no-non-null-asserted-nullish-coalescing.test.js` exits 0 with `# pass 4`" —
  5 diagnostics, the lines 3, 7, 11, 15 and 22, 0 on the negative fixture, severity `warn` on every one.
- S7. "`npx biome lint --error-on-warnings test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts` exits 1 with
  exactly 5 diagnostics on lines 3, 7, 11, 15 and 22", and "`npx biome lint --reporter=json` ... exits 0 with exactly 5
  diagnostics at those span lines".
- S8. "`npx biome lint --error-on-warnings test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts` exits 0 with
  0 diagnostics", and "`npm run lint:fixture` exits 0 and prints one line per fixture".
- S9. "`node --test test/manifest.test.js` exits 0 and `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry named in work unit 2", and
  "`npx biome inspect plugins` exits 0 and lists `noNonNullAssertedNullishCoalescing` as "listed directly"".
- S10. "`npm test` exits 0 and prints `# pass 110` with `# fail 0`."
- S11. False-positive budget: "more than 3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded,
  or held at `info` when the hits are real but not defects. It is never shipped at `warn` after exceeding the budget."
  Corpus: "the five pinned OSS repositories from `plan/02-scope.md` plus this package's own source", with the TypeScript
  ESM library as the mandatory slot, and the named false-positive classes: a leftover assertion after a narrowed
  signature, a boundary guard on untrusted input, and a generated file excluded by the file list.
- S12. Documentation: README row with the exact text in the issue, and
  `docs/rules/no-non-null-asserted-nullish-coalescing.md` with the sections listed, in that order, including the limit
  that "the harness parses and lints the case files, it does not compile them".
- S13. "Built-in coverage is recorded, not asserted: `biome lint` on both case files with this plugin disabled reports
  nothing, and that transcript becomes `evidence/no-non-null-asserted-nullish-coalescing-builtin.txt` in work unit 1. The
  same unit runs `npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids; if a
  built-in already reports one of the five lines, that case moves to `## Out of scope` with the recorded output and the
  move is posted as a comment on this issue."
- S14. "Out of scope": a type assertion (`(input as string) ?? x`), an assertion inside the left operand
  (`input!.label ?? fallback`), an assertion on the whole coalescing (`(input ?? fallback)!`), an optional chain paired
  with an assertion (`value?.prop!`), whether the value is really non-nullish at run time, and definite-assignment
  assertions on declarations or in signatures.
- S15. Trace: `{"tracker":"issue","issue":28,"repository":"borjalofe/biome-quality","branch":"issue/28-no-non-null-asserted-nullish-coalescing"}`,
  and the pull request body carries `Closes #28` against the default branch. The severity decision is a comment on the
  issue, never a rewritten body.
- S16. The four work units of the commit plan: RED fixtures and test, the rule with the manifest entry, the rule page
  with the README row, and the corpus with its decision.

## Tasks

- T1. `test(no-non-null-asserted-nullish-coalescing): fixtures and failing rule test` — the two `.ts` fixtures, the
  fixture-local `biome.json`, the four assertions, the manifest entry, this document and the probe transcript. Route:
  parent, inline.
- T2. `feat(rules): noNonNullAssertedNullishCoalescing` — `rules/no-non-null-asserted-nullish-coalescing.grit`, the root
  `biome.json` plugin key, and `docs/rules/no-non-null-asserted-nullish-coalescing.md`, which has to land with the
  manifest entry because `test/manifest.test.js` refuses an entry without a page. Route: parent, inline.
- T3. `docs(no-non-null-asserted-nullish-coalescing): README row and evidence` — the README row and the three evidence
  files. Route: parent, inline.
- T4. `test(no-non-null-asserted-nullish-coalescing): record the false-positive budget` — `evidence/corpus.md` (shas
  first, then the measurement) and `evidence/no-non-null-asserted-nullish-coalescing/fp-corpus.md`. Route: parent,
  inline.

## Log

- L1. "mergeada, continúa" — the author's instruction after PR #65 merged, which authorizes the next child of epic #14,
  this one being issue #28. The issue body is the specification and its text is quoted above.
- L2. Probe, first attempt: `` `$asserted ?? $right` where { $asserted <: `$inner!`, ... } `` produces exactly the five
  expected diagnostics on the positive fixture, none on the negative fixture, and one on a seven-function shape file.
  The shape file adds `input!.label ?? "x"` (assertion inside the left operand), `(input ?? "x")!.toUpperCase()`
  (assertion on the whole coalescing), `input?.trim() ?? "x"` and `input!.trim()` — all four silent, so the nested
  snippet constraint is what excludes the two forms the issue calls out, not the outer pattern.
- L3. Span: `$asserted` binds the assertion node, and the reported span covers the assertion including its `!`. Measured
  columns on the positive fixture: 3:10-16, 7:10-16, 11:10-17, 15:10-44 and 22:12-23, which are `input!`, `value!`,
  `config!`, `items.find((item) => item !== "")!` and `this.label!` when the line is sliced. That is the span S2 asks
  for, on the first attempt and with no deviation.
- L4. `language js` parses `positive.ts`, so the TypeScript grammar is available to a plugin that declares the
  JavaScript language; the fixture set uses `.ts` per S4 and the rule file declares `language js` per work unit 2.
- L5. The JSON reporter prints the severity enum, where a plugin `warn` arrives as `warning` and a plugin `info` as
  `info`. The fourth assertion therefore expects `warning`, which is the reporter's spelling of the `warn` severity S6
  names; recorded here so the difference between the issue wording and the assertion is not read as a severity change.
