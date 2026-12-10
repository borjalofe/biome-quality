# Boundary suite for noUselessPromiseResolveReject (issue #36)

Session trace for issue #36: a test suite that pins every behaviour the rule page documents, over its own
fixtures, leaving the byte-exact pair untouched. The git issue is the canonical specification; this file records
the session plan and evidence.

## Specs

S1. Layout, quoted from issue #36: "Layout: `test/boundaries/no-useless-promise-resolve-reject/` holding one
fixture per boundary, and `test/boundaries/no-useless-promise-resolve-reject.test.js` reading them through
`test/helpers/lint.mjs`, so the suite runs under the existing `node --test 'test/**/*.test.js'` script and the
existing CI job."

S2. Cases, quoted from issue #36: "| Boundary | Fixture | Expected |" with `multi-param.js` reported,
`destructured.js` reported, `defaulted.js` reported, `no-argument.js` reported, `block-arrow.js` 0, `yield.js` 0,
`then-nonasync.js` 0, `then-async.js` reported, `nested-plain.js` reported with the test name saying false
positive, `reject-try.js` reported, `no-adopt.js` 0.

S3. "`npm test` reports the new tests plus the existing 14, all passing."

S4. "Each new test fails when its boundary breaks. Prove it for two rows and record the failure text: the
narrowing constraint `$value <: r"[\s\S]+"` on the arrow branch, and a `yield`-excluding guard."

S5. "`npm run lint:fixture` still reports `6 files checked, 0 failures`."

S6. "`npx biome lint .` reports no new diagnostics for the new files."

S7. "`git diff --stat` shows no change under `test/fixtures/no-useless-promise-resolve-reject/`."

S8. Commit plan, quoted: "1. `test(boundaries): pin the documented edges of noUselessPromiseResolveReject` —
fixtures and the suite. 2. `docs(evidence): record the boundary suite and its failure experiment` — the rule page
links the suite from its false-positive and false-negative sections; the probe records the narrowing experiment."

S9. Documentation: "`docs/rules/no-useless-promise-resolve-reject.md` and
`evidence/no-useless-promise-resolve-reject/probe.md`."

S10. Out of scope: "Changing the rule, its messages, the byte-exact fixture pair, or `evidence/.../fp-corpus.md`."

## Tasks

| Id | Task | Specs | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | Eleven boundary fixtures, their own `biome.json`, and the suite reading them in one lint run | S1, S2 | inline | `test(boundaries): pin the documented edges of noUselessPromiseResolveReject` |
| T2 | Rule page links the suite from its false-positive and false-negative sections; probe records the suite and both failure experiments | S9, S8 | inline | `docs(evidence): record the boundary suite and its failure experiment` |
| T3 | Acceptance: suite totals, fixture gate, self-lint delta, pair untouched, both failure experiments | S3-S7 | inline | evidence in this file |
| T4 | Push, pull request with `Closes #36`, CI, issue comment | S8, S10 | inline | - |

## Verification

| Spec | Check | Result |
| --- | --- | --- |
| S1 | `npm test` picks the suite up under `test/**/*.test.js` | passes: 26 tests, 26 pass, 0 fail |
| S2 | Every fixture reports the documented count | passes: 1, 1, 1, 1, 3, 1, 1 reported and 0 for `block-arrow.js`, `yield.js`, `then-nonasync.js` and `no-adopt.js` |
| S3 | `npm test` totals | passes: `# tests 26 / # pass 26 / # fail 0`, the 14 existing plus 12 new |
| S4 | Two recorded failures with the rule mutated and restored by checksum | passes: `no-argument.js` fails under the narrowing constraint, `yield.js` fails under an async-generator branch, rule restored to `29b090928c2ec16773f3b326c6b8db3e852cc632100fc368d93ba439cf118787` |
| S5 | `npm run lint:fixture` | passes: `fixture gate: 6 files checked, 0 failures` |
| S6 | `npx biome lint .` before and after | deviation 2: 90 files / 5 warnings / 9 infos became 104 files / 5 warnings / 18 infos, the 9 new infos being the intended boundary reports |
| S7 | `git diff --stat` on the pair directory | passes: no change under `test/fixtures/` |
| S10 | `git diff --stat` shows no change to the rule file, the pair or `fp-corpus.md` | passes: the rule file is restored, the pair and the budget file are untouched |

## Deviations

1. S4 named a "`yield`-excluding guard" as the second broken boundary. A `yield $call` branch reports nothing in
   this dialect, so the recorded mutation instead adds a branch that reports any wrapper inside an async generator
   (`$call <: within \`async function* $name($params) { $body }\``), which is the plausible widening of the
   ancestor predicate. The test fails exactly as required; the first attempt is recorded in the probe so nobody
   repeats it.
2. S6 asked for no new diagnostics from the new files, which cannot hold: the boundary fixtures exist to be
   reported, and the byte-exact pair already contributes its 5 infos to the same count. Measured instead: 0 new
   warnings, and 9 new infos that match the 9 expected reports one to one.

## Log

L1 (user, verbatim): "sigue con #36"
L2 (agent, evidence): the eleven fixtures measured before any assertion was written: 1, 1, 1, 1, 3, 1 and 1
reported, 0 for `block-arrow.js`, `yield.js`, `then-nonasync.js` and `no-adopt.js`, all at severity `info`, exit 0.
L3 (agent, evidence): the first mutation attempt, a `yield $call` branch, reported nothing; the async-generator
ancestor branch is what breaks the `yield.js` boundary, so the suite pins the widening path that is actually
reachable in this dialect.
