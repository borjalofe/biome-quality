# noNewStatics (issue #26, epic v1.1.0 T24)

Concept: `new` applied to a `Promise` static, which throws `TypeError: Promise.resolve is not a constructor`.
Target: thirteen rules in the wave after #22 and #25 left it; this is the eleventh to ship.

## Specs

- S1. The rule reports a `new` expression whose callee is a member of the `Promise` identifier named `resolve` or
  `reject`.
- S2. The same holds for `all`, `allSettled`, `race`, `any` and `withResolvers`.
- S3. The diagnostic span is the `new` expression, on the line that carries it.
- S4. The real constructor is not reported: `new Promise((resolve) => resolve(run()))`.
- S5. A static called without `new` is not reported: `Promise.resolve(value)`.
- S6. A static on another class is not reported: `new Custom.all(items)`.
- S7. A built-in constructor that is not a promise static is not reported: `new Map(entries)`,
  `new AggregateError(errors, "several failures")`.
- S8. Target language is JavaScript, the grammar proven by `language js;` in the probe.
- S9. Severity is `warn`: exits 0 alone, 1 under `--error-on-warnings`.
- S10. Consumer usage is `"plugins": ["biome-quality/noNewStatics"]` in `biome.json`.

## Tasks

- T1. Probe the GritQL shape against the pinned dialect. Route: parent inline.
- T2. Fixtures, failing rule test, manifest entry. Route: parent inline.
- T3. Rule file. Route: parent inline.
- T4. Docs page, README row, evidence probe. Route: parent inline.
- T5. False-positive corpus and severity decision. Route: parent inline.

## Log

- L1 (user, verbatim): "mergeada, continúa". Authorization to open the next tracked task of epic v1.1.0, T24 / issue #26,
  after PR #63 merged.
- L2 (user, verbatim, previous turn): "mergeada, continúa" opened #25, which closed `not-expressible`. `main` is
  `271e21d` at the start of this task.
- L3. Issue body read with `gh issue view 26 --json title,body`. Requirements as S1-S10, fixtures of 24 lines each,
  severity `warn`. The issue's arithmetic assumes 23 rules before this one and 24 after, which matches the repository
  state: 19 manifest entries, 19 rule files, 19 docs pages, 19 test files, and 98 tests of which 6 are manifest tests.
- L4. Probe A is the shipped shape and it worked on the first attempt: `` `new Promise.$static($args)` as $new ``
  with `$static <: r"^(?:resolve|reject|all|allSettled|race|any|withResolvers)$"` reports exactly the five positive
  lines 3, 8, 13, 18 and 23 and nothing on the negative fixture.
- L5. Probe B reports `span=$static` and shows the metavariable binds the property identifier alone, not the whole
  member expression: `any` spans three columns, `withResolvers` thirteen.
- L6. Shape file `s.js` with the forms the fixtures do not carry: `new Promise.any(tasks)`, `new Promise.withResolvers()`
  and a no-argument `new Promise.resolve()` all report; `new Promise["resolve"](value)`, `new Custom.all(all)`,
  `Promise.resolve(value)`, `new Task.all(value)` and `new (Promise.resolve(value))()` all stay silent. One branch and
  one regex covers S1 and S2, so no per-static alternative is needed.
- L7. Deviation from the issue's acceptance: it expects `biome inspect plugins` to report 24 rules, and it expects
  `npm test` to print 102 tests. The suite figure holds (98 plus 4 new), the plugin figure does not: this package ships
  19 rules today, so the count becomes 20. Recorded in the PR body and the issue comment.
