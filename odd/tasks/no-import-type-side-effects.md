# noImportTypeSideEffects (issue #10)

Session trace for issue #10, parity `@typescript-eslint/no-import-type-side-effects`. The issue body is the
specification and wins over this document; `## Specs` quotes it verbatim, `## Tasks` and `## Log` are session-level.

Milestone v1.0.0. Branch `issue/10-no-import-type-side-effects`, base `d52796c` (merge of PR #46).

## Specs

**S1** (Context, premise) — "`import { type A } from "mod"` is erased at the type level but not at the module level: the
statement stays in the output and loads `mod` at runtime, so a module that exists only to carry types keeps executing
its side effects, and a type-only dependency stays in the runtime graph and in the bundle. When every named specifier
already carries the inline `type` modifier, `import type { A } from "mod"` states the same thing and is erased
completely. Biome 2.6.10 reports nothing at that statement."

**S2** (Detection) — "Detects an `import` declaration whose named specifier list is non-empty and where every named
specifier carries the inline `type` modifier, so the statement is equivalent to a top-level `import type`."

**S3** (Reported shapes and span) — "Reported shapes: `import { type A, type B } from "mod";` including the multi-line
form, where the reported span starts at the `import` keyword line."

**S4** (Not reported) — "Not reported: a top-level `import type` (already correct), a list where at least one specifier
is a value, a default specifier alongside inline-type named specifiers (the default is a value binding), a namespace
import, and a bare side-effect import such as `import "./styles.css";`, which is intentional by construction."

**S5** (Target language) — "Target languages: TypeScript only. The inline `type` modifier does not exist in JavaScript,
so the fixtures are `.ts` rather than the package's default `.js`; the rule head is still `language js;`, which is what
Biome's GritQL engine uses for both JavaScript and TypeScript."

**S6** (Severity) — "Severity `info`. The defect is a runtime-graph and bundling cost, not a wrong value: converting to
`import type` is only safe if the module has no wanted side effects, and that question needs module resolution, which a
GritQL plugin does not receive (S14). The rule reports the shape and leaves the decision to the author, which is why it
does not carry a correctness argument strong enough for `warn`."

**S7** (Cases, positive fixture) — "The positive fixture is `test/fixtures/no-import-type-side-effects/positive.ts`:"
followed by the listing of 15 numbered lines and this table, quoted verbatim:

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `import { type User } from "./types";` | reports line 4, span starts at `import` | one inline-type specifier and no value specifier: the whole statement is type-only |
| the multi-line `import { type Account, type Role } from "./types-account";` | reports line 5, span starts at `import`, not at `type Account` | the diagnostic belongs to the declaration, which is where the runtime load comes from |
| `import { type Id, type Name } from "./types-id";` | reports line 10, span starts at `import` | two inline-type specifiers, still no value binding |
| `import type { User } from "./types";` | no report | the top-level qualifier is already the correct form |
| `import { type Account, loadAccount } from "./types-account";` | no report | a value specifier keeps the runtime import legitimate |
| `import defaultExport, { type Id } from "./types-mixed";` | no report | the default specifier is a value binding; converting the whole statement to `import type` would be invalid |
| `import "./side-effects";` | no report | a bare import is a deliberate side effect, nothing to convert |

**S8** (Negative fixture) — "The negative fixture is `test/fixtures/no-import-type-side-effects/negative.ts` and holds
the last four rows."

**S9** (Why 2.6.10 appeared not to cover it, and the re-check that governs the outcome) — "`plan/parity-table.tsv` row
`@typescript-eslint/no-import-type-side-effects` reads verdict `gap` and evidence `none (closest: useImportType)`. The
measurement behind that row is the 2.6.10 inventory in `plan/00-discovery.md`: 882 rule ids in
`configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs, and 13 assist `source` actions, among
them `useImportType`." Then: "Because the assist can only be credited by measurement, the first work unit runs the
`useImportType` assist over a scratch copy of the positive fixture, records the exact invocation and the resulting file
in `evidence/no-import-type-side-effects-assist.txt`, and states whether the three spans are left unchanged. If any span
is already rewritten by the assist, that span moves to `## Out of scope` with the recorded output, and the move is
posted as a comment on this issue. If all three are rewritten, the rule does not ship and this issue closes as a
measurement."

**S10** (Commit plan) — "1. `test(no-import-type-side-effects): fixtures and failing rule test`. Adds `positive.ts`,
`negative.ts`, `test/rules/no-import-type-side-effects.test.js`, and runs the assist measurement plus the GritQL probe.
Observed RED: the test asserts three diagnostics and the engine reports zero, because the rule file does not exist yet.
The probe matrix is recorded in `evidence/no-import-type-side-effects-probe.txt`, including the unbraced and
wrong-shape variants required by S4. 2. `feat(rules): noImportTypeSideEffects`. Adds
`rules/no-import-type-side-effects.grit` with `register_diagnostic(span = $import, message = "...", severity = "info")`
and the manifest entry `{"noImportTypeSideEffects": "./rules/no-import-type-side-effects.grit"}`. The test turns GREEN.
3. `docs(no-import-type-side-effects): rule page, README row and false-positive budget`. Adds
`docs/rules/no-import-type-side-effects.md`, the README row, and `evidence/no-import-type-side-effects-fp.md`."

**S11** (Acceptance) — "Run from the package root with the package `biome.json` in effect
(`"linter": {"rules": {"preset": "none"}}` plus this plugin), so only this rule's diagnostics can appear." Then the nine
bullets: `node --test test/rules/no-import-type-side-effects.test.js` prints `# pass 5` and `# fail 0`, with the five
subtests being "`positive.ts` reports exactly 3 diagnostics; the three spans start at lines 4, 5 and 10; `negative.ts`
reports 0 diagnostics"; `npx biome lint --reporter=json` on the positive fixture gives exit 0, exactly 3 diagnostics,
`location.span` lines 4, 5 and 10, every `severity` field `info`; on the negative fixture exit 0 and exactly 0
diagnostics; "`npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both
cases"; the fixture gate "overall exit 0, and inside it the positive fixture exits 1 under `--error-on-warnings`", with
the gate promoting severity in a system temp directory because "the shipped rule registers `info` and `info` exits 0
with that flag; the shipped file keeps `info`"; `node --test test/manifest.test.js` validates the manifest and the entry
`{"noImportTypeSideEffects": "./rules/no-import-type-side-effects.grit"}` is present; `npx biome inspect plugins` lists
`noImportTypeSideEffects` as "listed directly"; `npm test` gives "`# pass` equal to the value printed by the same command
on the parent commit plus 5".

**S12** (False-positive budget) — "Declared before implementation, per S7. Corpus: the five pinned OSS repositories from
`plan/02-scope.md`, with the TypeScript ESM library and the test-heavy project mandatory here because inline type
modifiers only appear in TypeScript sources that use them deliberately, plus this package's own source." Thresholds: "at
most 3 hits per file and at most 5 hits per 1,000 lines", ten hand-classified hits, expected class "a module whose
runtime side effect is wanted and that the author imports through inline type specifiers on purpose", and: "If the
budget is exceeded the rule is excluded; it cannot fall back to a lower severity, because it is already at the floor. A
rule that exceeds the budget does not get a manifest entry."

**S13** (How to use) — the `biome.json` block with `"plugins": ["biome-quality/noImportTypeSideEffects"]` and
`"preset": "none"`, plus "The rule is TypeScript-only in practice: in a JavaScript file the inline modifier cannot
appear, so it never matches and the entry costs nothing."

**S14** (Evidence) — "`evidence/no-import-type-side-effects-assist.txt`: the assist measurement over the positive
fixture, with the file content before and after"; `evidence/no-import-type-side-effects-probe.txt` with the GritQL probe
matrix; `evidence/no-import-type-side-effects-fp.md` with the corpus table, thresholds and ten classified hits; "The pull
request body carries `Closes #10`, the RED capture, the GREEN capture and the false-positive summary."

**S15** (Documentation) — README row
`| noImportTypeSideEffects | @typescript-eslint/no-import-type-side-effects | info | An import whose specifiers are all inline type keeps a runtime module load |`,
and `docs/rules/no-import-type-side-effects.md` with the outline the issue spells out.

**S16** (Out of scope) — "A list with at least one value specifier", "A default specifier alongside inline-type named
specifiers", "Namespace imports (`import * as ns from "mod"`)", "A bare side-effect import", "`import()` expressions and
`require` calls", "Whether the target module actually has side effects, which needs module resolution and is the reason
the rule is `info`", and "`export { type A } from "mod"`, which is a separate statement family and a separate gap."

**S17** (Trace) — the trace record `{"tracker": "issue", "issue": 10, "repository": "borjalofe/biome-quality",
"branch": "issue/10-no-import-type-side-effects"}`, branch `issue/10-no-import-type-side-effects`, and "pull request
body with `Closes #10`".

## Tasks

| ID | Task | Specs | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | Measure `useImportType` over the spec fixture and the negative shapes | S1, S4, S9, S14 | inline | `6348063` |
| T2 | Rule `rules/no-import-type-side-effects.grit` plus manifest entry | S2-S6 | dropped: the built-in reports all three spans | none |
| T3 | Docs page, README row, corpus false-positive evidence | S12, S15 | dropped with T2 | none |

S9 governs the outcome: all three spans are already converted by the built-in, so the rule does not ship and the issue
closes as a measurement.

## Log

L1. Human request, verbatim: "#46 mergeada, continúa con #10"

L2. Built-in measurement, run before any fixture, test or rule file existed (there are none on this branch; the scratch
fixture lived in `/tmp/b10/fx`). `lint/style/useImportType` is a lint rule in 2.6.10, not an assist action: it appears
as `$defs/Style.useImportType` in `configuration_schema.json` with the description "Promotes the use of import type for
types", and an assist-only run (`biome check --write --linter-enabled=false --formatter-enabled=false`) applies no
change to the positive fixture. Under the default preset, with a bare `{ "root": true }` configuration, `biome lint`
reports it at 4:8-4:36, 5:8-8:25 and 10:8-10:48 — the three spans S7 asks for, at the same lines — and `biome check
--write --formatter-enabled=false` rewrites all three into `import type` form, keeping the multi-line layout of the
second one. S9's clause therefore triggers in its strongest form: not "the spans move to `## Out of scope`" but "the
rule does not ship and this issue closes as a measurement".

L3. The same runs over the S8 negative shapes: `import type { User }`, `import { type Account, loadAccount }`,
`import defaultExport, { type Id }` with a value use of `defaultExport`, and `import "./side-effects";` produce no
`useImportType` diagnostic and no rewrite. One shape differs from S4 in the built-in's favour: a default specifier
alongside inline-type named specifiers whose default binding is used only in type positions is reported, because the
built-in decides from usage rather than from the specifier list. That is broader than S2, never narrower, so it does not
create a gap for a plugin to fill.
