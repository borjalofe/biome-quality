# preferNumberCoercion

Specification: GitHub issue #31, "[UPDATE] Add preferNumberCoercion rule (parity: unicorn/prefer-number-coercion)".
Milestone v1.2.0. Four work units, Conventional Commits, the first one observing RED.

## Specs

S1. Positive fixture `test/fixtures/prefer-number-coercion/positive.js` is 29 lines and reports on lines 3, 9, 14, 20 and
26. The five expected lines pair with these verbatim statements from the issue:

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `const quantity = parseInt(field.value, 10);` | reports line 3 | a field value with a trailing unit is truncated to its digits |
| positive, file line 9 | `return Number.parseInt(settings.port, 10);` | reports line 9 | the namespace spelling is the same prefix parse |
| positive, file line 14 | `const price = parseFloat(raw);` | reports line 14 | `parseFloat` keeps the leading number and drops the rest |
| positive, file line 20 | `return Number.parseFloat(entry.ratio);` | reports line 20 | a ratio of `"0.5 of 1"` converts as `0.5` with no signal |
| positive, file line 26 | `const unit = Number.parseInt(line.units, 10);` | reports line 26 | the shape is not limited to top-level functions |

S2. Negative fixture `test/fixtures/prefer-number-coercion/negative.js` is 23 lines and reports nothing:

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| negative, file line 3 | `return Number(field.value);` | no diagnostic | the whole-value conversion the rule asks for |
| negative, file line 8 | `return parseInt(raw, 16);` | no diagnostic | a hexadecimal radix is a different conversion |
| negative, file line 13 | `return parseInt(raw);` | no diagnostic | no radix argument, outside this shape and a different defect |
| negative, file line 17 | `export const parseDecimal = parseFloat;` | no diagnostic | a function used as a value is not a call |
| negative, file line 22 | `return parseInt(raw, DECIMAL);` | no diagnostic | a radix held in a constant is not resolved, a declared false negative |

S3. The diagnostic message is `Prefer \`Number()\` over \`parseInt()\` with radix 10 or \`parseFloat()\`.`, as carried by
the measured pattern in `plan/evidence/prefer-number-coercion.md`; the span is the call expression.

S4. Severity is `warn` ("Severity `warn`, with the correctness argument").

S5. Acceptance, each a command with an observed result:

- `npm test` exits 0 and prints `# fail 0`; the issue states `# pass 118` on the arithmetic 114 existing plus 4 new.
  The suite reached 119 in issue #69 (`test/publish-workflow.test.js`), so the expected total on this branch is 123 and
  the arithmetic is recorded as a comment on the issue.
- `node --test test/rules/prefer-number-coercion.test.js` exits 0 with `# pass 4`: the positive fixture reports exactly
  5 diagnostics; those 5 land on lines 3, 9, 14, 20 and 26; the negative fixture reports 0; every reported diagnostic
  carries severity `warn`.
- `npx biome lint --error-on-warnings test/fixtures/prefer-number-coercion/positive.js` exits 1 and reports exactly 5
  diagnostics whose `location.span` lines are 3, 9, 14, 20 and 26.
- `npx biome lint test/fixtures/prefer-number-coercion/positive.js` exits 0 and reports the same 5 diagnostics.
- `npx biome lint --error-on-warnings test/fixtures/prefer-number-coercion/negative.js` exits 0 with 0 diagnostics.
- `node --test test/manifest.test.js` exits 0; `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code.
- `npx biome inspect plugins` exits 0 and lists `preferNumberCoercion` as "listed directly".

S6. README row, appended to the existing rule table, verbatim:

`| \`preferNumberCoercion\` | \`unicorn/prefer-number-coercion\` | \`warn\` | A base-10 \`parseInt\` or a \`parseFloat\` call where \`Number()\` states the whole-value conversion. |`

S7. `docs/rules/prefer-number-coercion.md`, sections in this order: what it reports; why the prefix parse and the
whole-value conversion differ on real input (`"1.5px"`, `"4:3"`, `parseInt(1e21, 10)`); examples, the positive and
negative fixture shapes; severity `warn` and the exit-code matrix; the forms it cannot resolve (a radix from a
constant, `parseInt` with no radix, `new Number`); known false positives, the composite-code receiver in full; what it
does not catch, the `## Out of scope` list; how to enable it; evidence links; the parity row `gap` and that no
built-in rule inspects the call; licensing note.

S8. Evidence, in the repository and linked from the pull request body: `evidence/prefer-number-coercion-probe.txt`
(RED run of unit 1, `biome inspect plugins` output, positive and negative lint output with spans and exit codes);
`evidence/prefer-number-coercion-builtin.txt` (`biome lint` on both case files with the plugin disabled, plus
`biome lint --profile-rules` over the positive fixture); `evidence/prefer-number-coercion/fp-corpus.md` (re-measured
counts per file and per 1,000 lines, every classified hit with `path:line`, the real share against the 7-of-8
baseline, and the severity decision).

S9. False-positive budget on the four pinned repositories: 8 hits over 69 files and 7,864 lines; the thresholds are at
most 3 hits per file and at most 5 hits per 1,000 lines, at least 7 of the 10 classified hits real and no worse than
the observed 7-of-8; consequence of exceeding it: "the rule is excluded, or held at `info`; it never ships at `warn`",
posted as a comment on the issue.

S10. Trace JSON: `{"tracker":"issue","issue":31,"repository":"borjalofe/biome-quality","branch":"issue/31-prefer-number-coercion"}`.

S11. Out of scope, unmatched by construction: a radix held in a constant or a variable; a radix that is not `10`;
`parseInt(raw)` with no radix; `new Number(raw)`, `new String(raw)` and `new Boolean(raw)`; a function reference
rather than a call; a callee reached through a destructured import, an alias, or a shadowing local function named
`parseInt`; whether the prefix behavior is what the code wants; type-aware questions of any kind.

## Tasks

- T1 (S1-S5): `test(prefer-number-coercion): fixtures and failing rule test` - inline - `e7be958`
- T2 (S3-S5, S11): `feat(rules): preferNumberCoercion` - inline - `eeed205`
- T3 (S6, S7, S8): `docs(prefer-number-coercion): rule page and README row` - inline - `e0edc8e`
- T4 (S8, S9): `test(prefer-number-coercion): record the false-positive budget` - inline - commit holding this line

## Slice boundary

T1 through T3 reached 601 authored changed lines, past the ~400-line review slice. The boundary is after `e0edc8e`:
T1 and T2 are the rule with its fixtures and tests (182 lines), T3 is the documentation page, the README row and the two
transcripts, and T4 is this evidence file. The delivery shape is one pull request carrying the four commits; no commit
is a high-risk unit of its own, so no commit is split out.

## Log

L1. `lanzada a publicar. mientras esperamos, continúa con #31`

L2. Issue #31 body read as the specification. The severity is `warn` per the issue; the measured pattern in
`plan/evidence/prefer-number-coercion.md` carries `severity = "info"`, a difference from the pre-implementation probe
that the issue resolves explicitly.

L3. Acceptance arithmetic note (recorded as an issue comment, not a body rewrite): the issue states `# pass 118`
(114 + 4), the suite is at 119 after issue #69, so the expected total is 123.

L4. Acceptance arithmetic (S5): `npm test` reports `# tests 123 # pass 123 # fail 0`, not the `# pass 118` the issue
states, because issue #69 added 5 tests to the 114 of v1.1.0. The fixture gate reports 48 files instead of 46 because
this issue adds two fixtures. Both differences are posted as a comment on the issue.

L5. Re-measured corpus against the shipped pattern: 8 hits, 5 files with a hit, 69 files, 7,864 lines, 0.1159 hits per
file, 1.0173 per 1,000 lines, 7 of 8 real. Identical to `plan/evidence/prefer-number-coercion.md`. Severity stays
`warn`.
