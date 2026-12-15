# noArrayReverse (issue 32, epic v1.2.0)

Specification: issue 32 `[UPDATE] Add noArrayReverse rule (parity: unicorn/no-array-reverse)`. The issue body is the
spec and is never rewritten; deviations are comments on the issue.

## Specs

- S1. Rule name `noArrayReverse`, parity row `unicorn/no-array-reverse`, verdict `gap`, severity `warn`.
- S2. "Detects a zero-argument call to a member named `reverse`, in statement or expression position". Fixtures are
  `test/fixtures/no-array-reverse/positive.js` (28 lines, diagnostics on lines 3, 9, 15, 20, 26) and
  `test/fixtures/no-array-reverse/negative.js` (24 lines, zero diagnostics), byte-exact from the issue, plus the
  fixture-local `biome.json` with `biome-quality/noArrayReverse` and `"linter": {"rules": {"preset": "none"}}`.
- S3. "The diagnostic span is the call expression". Message not fixed by the issue; the rule page and the test use the
  message the rule registers.
- S4. Not detected by construction: "a call with an argument (`store.reverse(true)`, a non-array method that takes an
  argument), the method reached through the prototype (`Array.prototype.reverse.call(rows)`), a standalone function
  named `reverse`, a reference to the method instead of a call (`Array.from(rows).reverse`), and an optional call
  (`rows?.reverse()`)".
- S5. `test/rules/no-array-reverse.test.js` carries four assertions: the positive fixture reports exactly 5
  diagnostics; those 5 land on lines 3, 9, 15, 20 and 26; the negative fixture reports 0; every reported diagnostic
  carries severity `warn`.
- S6. Acceptance commands, from the package root: `npm test` exits 0 with `# fail 0`; `node --test
  test/rules/no-array-reverse.test.js` exits 0 with `# pass 4`; `npx biome lint --error-on-warnings
  test/fixtures/no-array-reverse/positive.js` exits 1 with 5 diagnostics on lines 3, 9, 15, 20, 26; `npx biome lint
  test/fixtures/no-array-reverse/positive.js` exits 0 with the same 5; `npx biome lint --error-on-warnings
  test/fixtures/no-array-reverse/negative.js` exits 0 with 0 diagnostics; `node --test test/manifest.test.js` exits 0
  and `biome-manifest.json` validates against `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`;
  `npm run lint:fixture` exits 0; `npx biome inspect plugins` exits 0 and lists `noArrayReverse` as "listed directly".
- S7. README row, appended to the existing rule table, verbatim:
  `| \`noArrayReverse\` | \`unicorn/no-array-reverse\` | \`warn\` | A zero-argument \`reverse()\` call, which reorders the receiver and returns it instead of building a reversed copy. |`
- S8. `docs/rules/no-array-reverse.md`, sections in this order: what it reports; why `reverse()` aliases the caller's
  array and where the corruption surfaces; examples, the positive and negative fixture shapes; severity `warn` and the
  exit-code matrix; the forms it cannot resolve (an optional call, a member reached through the prototype, a receiver
  it cannot type); known false positives, the user-defined method and the private copy; what it does not catch, the
  `## Out of scope` list; how to enable it; evidence links; the parity row `gap` and that no built-in rule inspects the
  call; licensing note.
- S9. Evidence files: `evidence/no-array-reverse-probe.txt` (RED run of work unit 1, `biome inspect plugins` output,
  positive and negative lint output with spans and exit codes), `evidence/no-array-reverse-builtin.txt` (`biome lint`
  on both case files with the plugin disabled, plus `biome lint --profile-rules` over the positive fixture),
  `evidence/no-array-reverse/fp-corpus.md` (re-measured counts per file and per 1,000 lines, every classified hit with
  `path:line`, the real share against the 2-of-2 baseline, the severity decision).
- S10. Trace: `{"tracker":"issue","issue":32,"repository":"borjalofe/biome-quality","branch":"issue/32-no-array-reverse"}`,
  PR body carries `Closes #32` and base is the default branch.
- S11. False-positive budget: baseline 2 hits over 69 files and 7,864 lines, both in one file, 0.0290 per file, 0.2543
  per 1,000 lines, 2 of 2 real. Thresholds: no worse than the observed rate; at most 3 hits per file and at most 5 per
  1,000 lines; at least 7 of 10 classified hits real. Consequence of exceeding: excluded, or held at `info`, never
  shipped at `warn`; the decision is a comment on the issue.

## Tasks

- T1 (S2, S3, S5): `test(no-array-reverse): fixtures and failing rule test` - inline - `15bba20`
- T2 (S1, S3, S4, S6): `feat(rules): noArrayReverse` - inline - `c105999`
- T3 (S7, S8, S9): `docs(no-array-reverse): rule page and README row` - inline - `68af295`
- T4 (S9, S11): `test(no-array-reverse): record the false-positive budget` - inline - commit holding this line

## Slice boundary

T1 through T3 reached 563 authored changed lines, past the ~400-line review slice. The boundary is after `68af295`:
T1 and T2 are the rule with fixtures, tests, manifest entry and root plugin entry (156 lines), T3 is the rule page,
the README row and both transcripts, and T4 is the corpus evidence. Delivery shape: one pull request, four commits.

## Log

L1. User request verbatim: "lanzada a publicar. mientras esperamos, continúa con #32" (the publish of 1.1.0 is in the
maintainer's hands; continue with issue 32).

L2. Acceptance arithmetic. The issue states `npm test` prints `# pass 122`, reasoning from 114 + 4 (issue 28) + 4.
`main` after PR #72 is at 123 tests (issue 69 added 5, issue 31 added 4), so the branch total is 127. The fixture gate
goes from 48 to 50 files. Both differences are posted as a comment on the issue, never edited into the body.

L3. Severity stays `warn`. The plan baseline is 2 hits, 2 of 2 real, 0 false positives, worst file 1 hit, 0.2543 per
1,000 lines; every threshold holds on the re-measurement, so neither budget consequence applies.

L4. Re-measured corpus against the shipped pattern: 2 hits, both in `express/lib/request.js` at lines 363 and 390,
over 69 files and 7,864 lines, 0.0290 per file, 0.2543 per 1,000 lines. Identical to `plan/evidence/no-array-reverse.md`.
Severity stays `warn`. Both receivers are arrays the line itself just built (a `proxyaddr.all()` result and a
`split()` result), which is the debatable class the issue's `## Out of scope` names; the plan classified both real
because `toReversed()` is a behaviour-identical replacement that removes a mutation, and that reading is kept, with
the tension recorded in the evidence file and as a comment on the issue.
