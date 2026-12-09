---
key: no-import-type-side-effects
title: [UPDATE] Add noImportTypeSideEffects rule (parity: @typescript-eslint/no-import-type-side-effects)
labels: rule, parity
milestone: v1.0.0
---

# noImportTypeSideEffects

## Context

`import { type A } from "mod"` is erased at the type level but not at the module level: the statement stays in the
output and loads `mod` at runtime, so a module that exists only to carry types keeps executing its side effects, and a
type-only dependency stays in the runtime graph and in the bundle. When every named specifier already carries the
inline `type` modifier, `import type { A } from "mod"` states the same thing and is erased completely. Biome 2.6.10
reports nothing at that statement.

## Scope

Detects an `import` declaration whose named specifier list is non-empty and where every named specifier carries the
inline `type` modifier, so the statement is equivalent to a top-level `import type`.

Reported shapes: `import { type A, type B } from "mod";` including the multi-line form, where the reported span starts
at the `import` keyword line.

Not reported: a top-level `import type` (already correct), a list where at least one specifier is a value, a default
specifier alongside inline-type named specifiers (the default is a value binding), a namespace import, and a bare
side-effect import such as `import "./styles.css";`, which is intentional by construction.

Target languages: TypeScript only. The inline `type` modifier does not exist in JavaScript, so the fixtures are
`.ts` rather than the package's default `.js`; the rule head is still `language js;`, which is what Biome's GritQL
engine uses for both JavaScript and TypeScript.

Severity `info`. The defect is a runtime-graph and bundling cost, not a wrong value: converting to `import type` is
only safe if the module has no wanted side effects, and that question needs module resolution, which a GritQL plugin
does not receive (S14). The rule reports the shape and leaves the decision to the author, which is why it does not
carry a correctness argument strong enough for `warn`.

## Cases

The positive fixture is `test/fixtures/no-import-type-side-effects/positive.ts`:

```ts
1  // test/fixtures/no-import-type-side-effects/positive.ts
2  type Local = string;
3
4  import { type User } from "./types";
5  import {
6    type Account,
7    type Role,
8  } from "./types-account";
9
10 import { type Id, type Name } from "./types-id";
11
12 export function label(account: Account, role: Role, id: Id, name: Name): string {
13   const local: Local = `${id.value}${name.value}${role.value}${account.owner}`;
14   return local;
15 }
```

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `import { type User } from "./types";` | reports line 4, span starts at `import` | one inline-type specifier and no value specifier: the whole statement is type-only |
| the multi-line `import { type Account, type Role } from "./types-account";` | reports line 5, span starts at `import`, not at `type Account` | the diagnostic belongs to the declaration, which is where the runtime load comes from |
| `import { type Id, type Name } from "./types-id";` | reports line 10, span starts at `import` | two inline-type specifiers, still no value binding |
| `import type { User } from "./types";` | no report | the top-level qualifier is already the correct form |
| `import { type Account, loadAccount } from "./types-account";` | no report | a value specifier keeps the runtime import legitimate |
| `import defaultExport, { type Id } from "./types-mixed";` | no report | the default specifier is a value binding; converting the whole statement to `import type` would be invalid |
| `import "./side-effects";` | no report | a bare import is a deliberate side effect, nothing to convert |

The negative fixture is `test/fixtures/no-import-type-side-effects/negative.ts` and holds the last four rows.

## Why Biome 2.6.10 does not cover it

`plan/parity-table.tsv` row `@typescript-eslint/no-import-type-side-effects` reads verdict `gap` and evidence
`none (closest: useImportType)`. The measurement behind that row is the 2.6.10 inventory in `plan/00-discovery.md`:
882 rule ids in `configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs, and 13 assist
`source` actions, among them `useImportType`.

The closest surface named by the evidence column is the assist, and the difference is decidable and narrow: the assist
works from how a binding is used in the file and therefore needs usage analysis and a judgement about type-only use;
this rule reports a single syntactic fact about the specifier list, which already states that the import is type-only.
Because the assist can only be credited by measurement, the first work unit runs the `useImportType` assist over a
scratch copy of the positive fixture, records the exact invocation and the resulting file in
`evidence/no-import-type-side-effects-assist.txt`, and states whether the three spans are left unchanged. If any span is already rewritten by the assist, that span moves to
`## Out of scope` with the recorded output, and the move is posted as a comment on this issue. If all three are
rewritten, the rule does not ship and this issue closes as a measurement.

## Commit plan

1. `test(no-import-type-side-effects): fixtures and failing rule test`. Adds `positive.ts`, `negative.ts`,
   `test/rules/no-import-type-side-effects.test.js`, and runs the assist measurement plus the GritQL probe. Observed
   RED: the test asserts three diagnostics and the engine reports zero, because the rule file does not exist yet. The
   probe matrix is recorded in `evidence/no-import-type-side-effects-probe.txt`, including the unbraced and
   wrong-shape variants required by S4.
2. `feat(rules): noImportTypeSideEffects`. Adds `rules/no-import-type-side-effects.grit` with
   `register_diagnostic(span = $import, message = "...", severity = "info")` and the manifest entry
   `{"noImportTypeSideEffects": "./rules/no-import-type-side-effects.grit"}`. The test turns GREEN.
3. `docs(no-import-type-side-effects): rule page, README row and false-positive budget`. Adds
   `docs/rules/no-import-type-side-effects.md`, the README row, and `evidence/no-import-type-side-effects-fp.md`.

## Acceptance

Run from the package root with the package `biome.json` in effect (`"linter": {"rules": {"preset": "none"}}` plus
this plugin), so only this rule's diagnostics can appear.

- `node --test test/rules/no-import-type-side-effects.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five
  subtests are: `positive.ts` reports exactly 3 diagnostics; the three spans start at lines 4, 5 and 10;
  `negative.ts` reports 0 diagnostics.
- `npx biome lint --reporter=json test/fixtures/no-import-type-side-effects/positive.ts`: exit 0, exactly 3
  diagnostics, `location.span` lines 4, 5 and 10, and every `severity` field `info`.
- `npx biome lint --reporter=json test/fixtures/no-import-type-side-effects/negative.ts`: exit 0, exactly 0
  diagnostics.
- `npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture: exit 0 in both cases.
  That is the measured `info` behaviour in the severity matrix of `plan/00-discovery.md`, not a tolerated gap.
- Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`. The gate lints a severity-promoted copy of the rule file built in a system temp
  directory, because the shipped rule registers `info` and `info` exits 0 with that flag; the shipped file keeps
  `info`.
- `node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{"noImportTypeSideEffects": "./rules/no-import-type-side-effects.grit"}` is present.
- `npx biome inspect plugins`: the output lists `noImportTypeSideEffects` as "listed directly".
- `npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run.

## False-positive budget

Declared before implementation, per S7. Corpus: the five pinned OSS repositories from `plan/02-scope.md`, with the
TypeScript ESM library and the test-heavy project mandatory here because inline type modifiers only appear in
TypeScript sources that use them deliberately, plus this package's own source. Repositories and commit hashes are
recorded in `evidence/no-import-type-side-effects-fp.md` at measurement time.

Thresholds: at most 3 hits per file and at most 5 hits per 1,000 lines. The file reports hits per file, hits per 1,000
lines, and ten hand-classified hits with file, line and classification.

Expected false-positive class: a module whose runtime side effect is wanted and that the author imports through inline
type specifiers on purpose. That case is a real behaviour change if rewritten, which is exactly why the rule stays at
`info`. If the budget is exceeded the rule is excluded; it cannot fall back to a lower severity, because it is already
at the floor. A rule that exceeds the budget does not get a manifest entry.

## How to use

```json
{
  "plugins": ["biome-quality/noImportTypeSideEffects"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

The rule is TypeScript-only in practice: in a JavaScript file the inline modifier cannot appear, so it never matches
and the entry costs nothing.

## Evidence

- `evidence/no-import-type-side-effects-assist.txt`: the assist measurement over the positive fixture, with the file
  content before and after.
- `evidence/no-import-type-side-effects-probe.txt`: the GritQL probe matrix per S4, including the variant that matches
  `type` in a single-specifier list and the variant that must not match a mixed list.
- `evidence/no-import-type-side-effects-fp.md`: corpus table, thresholds, ten classified hits.
- The pull request body carries `Closes #<n>`, the RED capture, the GREEN capture and the false-positive summary.

## Documentation

README row:
`| noImportTypeSideEffects | @typescript-eslint/no-import-type-side-effects | info | An import whose specifiers are all inline type keeps a runtime module load |`.

`docs/rules/no-import-type-side-effects.md` outline: what the rule detects; the runtime-graph consequence of an import
that survives erasure; the reported shapes next to the two correct forms (`import type`, and a mixed list); why the
rule is `info` and needs a human decision about wanted side effects; configuration, which is none; known false
positives; out of scope.

## Out of scope

- A list with at least one value specifier. The conversion would drop that binding or become invalid, so the rule stays
  silent by construction.
- A default specifier alongside inline-type named specifiers. There is no `import type` form that keeps a default
  value binding.
- Namespace imports (`import * as ns from "mod"`), which have no specifier-level modifier.
- A bare side-effect import. Nothing in the statement is type-only.
- `import()` expressions and `require` calls.
- Whether the target module actually has side effects, which needs module resolution and is the reason the rule is
  `info`: it reports the shape, not the wrong runtime behaviour.
- `export { type A } from "mod"`, which is a separate statement family and a separate gap.

## Trace

Per S10:

```json
{
  "tracker": "issue",
  "issue": "<n>",
  "repository": "borjalofe/biome-quality",
  "branch": "issue/<n>-no-import-type-side-effects"
}
```

`<n>` is `TBD at publication`, as is `<sha>` in `~/.gentle-shell/agent/trace/<sha>.json`, where `<sha>` is the head
commit of the branch when the record is written. Branch `issue/<n>-no-import-type-side-effects`, pull request body with
`Closes #<n>`. The trace record is written through the publisher script; this document authorizes no tracker write.
