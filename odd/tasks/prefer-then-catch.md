# prefer-then-catch (issue 18)

Feature: the `preferThenCatch` rule, parity `unicorn/prefer-then-catch`, severity `info`. Source of truth is issue #18;
the specs below quote it and the log records what this session observed.

## Specs

- S1. Detects "a call to a member named `then` with exactly two arguments, where the second argument is a handler rather
  than an explicit empty slot". The four shapes: "two function references: `load(id).then(onLoaded, onFailed)`"; "two
  inline handlers, arrow or `function` expression: `.then((response) => response.json(), (error) => report(error))`";
  "the same shape anywhere in a longer chain, and on any receiver, `store.read(key).then(onValue, onStoreError)`".
- S2. "The diagnostic span is the `then` call, and the reported line is the line where that call starts."
- S3. Not detected, by construction: "a single-argument `then`", "the recommended `.then(handle).catch(handleError)`
  chain", "`.catch` and `.finally` calls", "a two-argument call whose second argument is `null` or `undefined`, which
  states that no error handler is attached", "a two-argument `then` spread across a variable, `const settle =
  promise.then; settle(a, b)`", "a `then` reached through a computed member, `promise["then"](a, b)`".
- S4. "Severity `info`. The pattern is a real gap, but it cannot be separated from its false positive class: a receiver
  that is not a promise, such as a task queue or an event source with a two-argument `then(handlerA, handlerB)` method,
  is indistinguishable from a promise at the syntax level, and a plugin receives no type checker." and "it exits 0 with
  and without `--error-on-warnings`, so it never gates a build."
- S5. Fixture contract: "`test/fixtures/prefer-then-catch/positive.js` (22 lines, diagnostics on lines 3, 8, 16 and
  21)" and "`test/fixtures/prefer-then-catch/negative.js` (25 lines, zero diagnostics)". Both files are byte-exact from
  the issue body.
- S6. Acceptance commands, quoted verbatim:
  - "`npm test` exits 0 and prints `# pass 70` with `# fail 0`: 66 after the previous rule in this milestone closes, plus
    the 4 assertions this file adds."
  - "`node --test test/rules/prefer-then-catch.test.js` exits 0 with `# pass 4`. The four assertions are: the positive
    fixture reports exactly 4 diagnostics; those diagnostics land on lines 3, 8, 16 and 21; the negative fixture reports
    0; every reported diagnostic carries `severity` `info`."
  - "`npx biome lint test/fixtures/prefer-then-catch/positive.js` exits 0 and reports exactly 4 diagnostics on lines 3,
    8, 16 and 21."
  - "`npx biome lint --error-on-warnings test/fixtures/prefer-then-catch/positive.js` exits 0".
  - "`npx biome lint --error-on-warnings test/fixtures/prefer-then-catch/negative.js` exits 0 with 0 diagnostics."
  - "`node --test test/manifest.test.js` exits 0 with `# pass 2`, validating `biome-manifest.json` against
    `node_modules/@biomejs/biome/manifest_schema.json` with `ajv` and asserting the entry
    `{\"preferThenCatch\": \"./rules/prefer-then-catch.grit\"}` is present and its target file exists."
  - "`npx biome inspect plugins` exits 0 and contains the line `preferThenCatch (listed directly)`."
- S7. False-positive budget: "above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded or kept at
  `info`. It never ships at `warn`. This rule already ships at `info`, so exceeding the budget removes it from the
  manifest rather than lowering its severity, and the decision with its measured numbers is posted as a comment on this
  issue and mirrored in `evidence/prefer-then-catch/fp-corpus.md`." Corpus: "five small OSS repositories at pinned
  commits ... Plus this package's own source", with "ten hand-classified hits, each with `path:line`, a classification
  (true positive, false positive, debatable) and one line of reasoning".
- S8. Pre-named false positives: "A thenable that is not a promise, such as a task queue or a state machine whose
  `then(handlerA, handlerB)` runs both handlers on success.", "A two-argument `then` on a promise wrapper that already
  routes the handler's rejection to the second argument, which some libraries implement.", "A two-argument call whose
  second argument is a handler produced by a factory, `then(a, makeHandler(b))`, where the intent is the same as
  `.catch` and the shape differs only in spelling. Debatable, not false positive."
- S9. Documentation: README row "`preferThenCatch` | `unicorn/prefer-then-catch` | `info` | A two-argument
  `.then(onOk, onErr)` call, where a thrown handler leaves the chain uncovered."; the page
  `docs/rules/prefer-then-catch.md` in this order: "what it reports; why the second argument does not cover a throw
  inside the first handler; examples with the `.then().catch()` replacement; severity `info` and the exit-code matrix,
  including why the rule cannot be `warn` without the receiver's type; known false positives (non-promise thenables);
  how to enable it; evidence links; related Biome rules (none, parity row `gap`); licensing note (concept reused from the
  ESLint ecosystem documentation, no rule text, message string or implementation copied)."
- S10. Trace: `{"tracker":"issue","issue":18,"repository":"borjalofe/biome-quality","branch":"issue/18-prefer-then-catch"}`,
  branch `issue/18-prefer-then-catch`, PR body `Closes #18` against the default branch.

## Tasks

- T1 `S5 S6` RED: fixtures, fixture-local `biome.json`, failing test, probe evidence. Commit `test(...)`.
- T2 `S1 S2 S3 S4 S6` rule `rules/prefer-then-catch.grit`, manifest entry, docs page, GREEN. Commit `feat(...)`.
- T3 `S7 S8 S9` false-positive corpus measurement, budget decision, README row. Commit `docs(...)`.
- T4 `S6` acceptance battery on the final tree, PR with `Closes #18`, issue comment with deviations.

## Log

L1 (user request, verbatim): "#55 mergeada, continúa"

L2. Baseline on `main` after the merge of #55: `2bb395a`, `npm test` 74 pass 0 fail, `npm run lint:fixture` 26 files 0
failures. Issue #18 opened too early to know that count: S6 quotes `# pass 70` and "66 after the previous rule", while the
suite is at 74 before this rule, so the expected total here is 78. The deviation is recorded on the issue, not by editing
the issue body.

L3. Built-in coverage confirmed by measurement, not by the parity row alone: with the `recommended` preset and no plugin,
both fixtures report nothing and exit 0; `--profile-rules` lists 19 built-in rules over the positive fixture, none of them
on the two-argument `then`. Recorded in `evidence/prefer-then-catch/probe.md`.

L4. The dialect shape: one snippet over the whole call, `$recv.then($a, $b)` bound `as $call`, with the member name
literal so only `then` matches and exactly two arguments so the single-argument form cannot. The `null`/`undefined` slot
is excluded by the `not or` guard on `$b`, which lists the `null` and `undefined` snippets. Probed shapes that stay silent as S3 requires: single argument,
`then().catch()`, `finally`, `await`, three arguments, computed `p["then"](a, b)`, detached reference.

L5. Span decision: the snippet spans the call expression from its receiver to its closing parenthesis, so the diagnostic
underlines `fetchRecord(id).then(onLoaded, onFailed)` rather than only `.then(onLoaded, onFailed)`. The dialect has no
node for a member call without its receiver. S2 says the span is "the `then` call" and the line is the line where it
starts, which this satisfies; the choice is written into the rule page so a reader is not surprised by an underlined
receiver.

L6. Slice: T2 ended at 497 authored changed lines in two commits, past the ~400-line review slice. The boundary is
recorded here rather than by splitting one rule across pull requests, since the RED test, the rule, the manifest entry
and the page are one story a reviewer reads top to bottom.

L7. Greened before the measurement: focused test 4 pass 0 fail, `npm test` 78 pass 0 fail, `test/manifest.test.js` 2 pass
0 fail, `biome inspect plugins` reports "The configuration enables 14 plugin rules" and lists
`preferThenCatch (listed directly)`, `npm run lint:fixture` 28 files 0 failures, positive plain lint exit 0 with 4 infos
at `3:10`, `8:10`, `16:10` and `21:10`, `--error-on-warnings` exit 0 on both fixtures.

L8. Corpus, first run with both fixtures green and only the second slot guarded: 60 hits over 1,822 files and 376,380
lines. The declared five gave one hit (`supertest/test/supertest.js:96`), so the ten classified hits in S7 draw nine
from the supplementary trees, as the previous rule in this milestone also had to.

L9. The measurement found a defect the spec did not name. Eighteen of the 60 hits had a `null` first argument,
`pr.then(null, handler)`, which is `.catch(handler)` spelled as a `then`: no first handler exists, so no rejection is
left uncovered. The rule now guards both slots, `$a` and `$b`, with the same `not or` of `null` and `undefined`. Hits
fell 60 to 42; ractive lost 13 (nine in `tests/browser/await.js`), jail lost both its jQuery hits and the taskjs bundle
lost three, which also emptied the only two per-file breaches outside a polyfill. The shape is probed in
`evidence/prefer-then-catch/probe.md` under "The empty slot, in either position", and the tightening is described in the
rule comment and in the page's "not reported" list. This is a deviation from S3, which names only the second argument;
it is recorded on the issue rather than by editing the issue body.

L10. Decision on S7: the rule ships at `info`, its floor, and stays in the manifest. Declared corpus 1 hit at 0.03 per
1,000 lines with a maximum of 1 per file; whole corpus 42 hits at 0.11. The per-file threshold trips in three files, all
of them a promise polyfill or a vendored bundle, which is the false-positive class S8 named before the run. Recorded in
`evidence/prefer-then-catch/fp-corpus.md` with the ten classified hits.

L11. Deviations from the issue body, all reported as issue comments: the suite total is 78 rather than the quoted 70,
because 74 tests existed on `main` after #55; the diagnostic span covers the receiver as well as the `.then(...)` call,
because the dialect has no node for a member call without its receiver; the page ships in the rule commit, because
`test/manifest.test.js` fails without it, while the README row lands with the budget as the commit plan says.
