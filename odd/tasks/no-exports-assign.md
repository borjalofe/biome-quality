# noExportsAssign — session trace

Issue [borjalofe/biome-quality#9](https://github.com/borjalofe/biome-quality/issues/9) is the specification and wins on
disagreement. Branch `issue/9-no-exports-assign`, base `0dc6cd1` (merge of PR #45).

## Specs

S1. Scope, verbatim: "Detects an assignment whose target is the bare identifier `exports`:" and the four bullet forms:

- "`exports = $value;`"
- "the chained form `exports = module.exports = $value;`"
- "the compound forms `exports += $value;`, `exports ||= $value;`, `exports &&= $value;`, `exports ??= $value;`"

S2. Narrowing, verbatim: "It does not detect member writes (`exports.foo = ...`) or `module.exports = ...`, which are the
correct forms."

S3. Targets, verbatim: "Target languages: JavaScript in every module format (`.js`, `.cjs`, `.mjs`) and TypeScript
source that uses CommonJS. The fixture for this rule is `.cjs` rather than the package's default `positive.js`: the
package sets `"type": "module"`, and a CommonJS fixture must not be parsed as ESM."

S4. Severity, verbatim: "Severity `warn`. Correctness argument: the reassignment silently decouples the module's
published surface from the code that keeps adding to it, and no runtime or compiler check catches it. Per S3, `warn`
fails a build only where the project runs `biome lint --error-on-warnings`."

S5. Positive fixture `test/fixtures/no-exports-assign/positive.cjs`, verbatim:

```js
1  // test/fixtures/no-exports-assign/positive.cjs
2  const fs = require("node:fs");
3
4  exports = module.exports = fs;
5
6  exports.readAll = function readAll(path) {
7    return fs.readFileSync(path, "utf8");
8  };
9
10 function reset() {
11   exports = {};
12 }
13
14 function extension() {
15   exports = module.exports = {};
16   exports.name = "extension";
17 }
```

S6. Cases table, verbatim:

| Fixture code | Expected result | Why |
| --- | --- | --- |
| `exports = module.exports = fs;` | reports line 4, span covers the statement | the chained assignment reads `module.exports` first and then rebinds `exports`; the two are no longer the same object |
| `exports = {};` inside `reset` | reports line 11, span covers the statement | a bare rebind inside a function is the same defect with no `module.exports` involved |
| `exports = module.exports = {};` inside `extension` | reports line 15, span covers the statement | the following `exports.name` writes to the object that `require` will never return |
| `exports.readAll = function readAll() {}` | no report | property write on the live binding, the correct CommonJS form |
| `module.exports = fs;` | no report | the supported way to replace the module surface |
| `Object.assign(exports, { reset() {} });` | no report | mutation of the exported object, not a rebind |
| `api.exports = 2;` on a plain object | no report | a member named `exports` on another object is not the CommonJS binding |

S7. Negative fixture, verbatim: "The negative fixture is `test/fixtures/no-exports-assign/negative.cjs` and holds the
last four rows only, so that `biome lint` over it must report zero diagnostics."

S8. Acceptance, verbatim:

- "`node --test test/rules/no-exports-assign.test.js`: exit 0, prints `# pass 5` and `# fail 0`. The five subtests are:
  `positive.cjs` reports exactly 3 diagnostics; the three spans start at lines 4, 11 and 15; `negative.cjs` reports 0
  diagnostics."
- "`npx biome lint --reporter=json test/fixtures/no-exports-assign/positive.cjs`: exit 0, exactly 3 diagnostics,
  `location.span` lines 4, 11 and 15, and every `severity` field `warn`."
- "`npx biome lint --error-on-warnings test/fixtures/no-exports-assign/positive.cjs`: exit 1."
- "`npx biome lint --reporter=json test/fixtures/no-exports-assign/negative.cjs`: exit 0, exactly 0 diagnostics."
- "`npx biome lint --error-on-warnings test/fixtures/no-exports-assign/negative.cjs`: exit 0."
- "Fixture gate inherited from T1 (`npm run lint:fixture`): overall exit 0, and inside it the positive fixture exits 1
  under `--error-on-warnings`."
- "`node --test test/manifest.test.js`: exit 0, `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, and the entry
  `{\"noExportsAssign\": \"./rules/no-exports-assign.grit\"}` is present."
- "`npx biome inspect plugins`: the output lists `noExportsAssign` as \"listed directly\"."
- "`npm test`: exit 0 with `# fail 0`, and `# pass` equal to the value printed by the same command on the parent commit
  plus 5, the number of assertions this issue adds. The parent-commit count is quoted in the PR body from the RED run."

S9. False-positive budget, verbatim:

- "Corpus: the five pinned OSS repositories described in `plan/02-scope.md` (TypeScript ESM library, Node CLI, browser
  utility, test-heavy project, CommonJS-era project), with the CommonJS-era project mandatory for this rule, plus this
  package's own source once it exists."
- "Thresholds: at most 3 hits per file and at most 5 hits per 1,000 lines across the corpus. The evidence file reports
  hits per file, hits per 1,000 lines, and ten hand-classified hits (true positive, false positive, debatable), each
  with file, line and the classification reason."
- "Expected false-positive class: a local variable or function parameter that happens to be named `exports`, which the
  name-based pattern cannot distinguish from the CommonJS binding. If the budget is exceeded, the rule drops to `info`
  and the correctness argument is withdrawn from the rule file; it never ships at `warn` with an exceeded budget."

S10. Commit plan, verbatim (three work units, one branch, "No unit here names a high-risk item, so the three land as
one branch with three commits per S9."):

1. "`test(no-exports-assign): fixtures and failing rule test`. Adds `positive.cjs`, `negative.cjs`,
   `test/rules/no-exports-assign.test.js` and the GritQL probe script `evidence/probe/no-exports-assign.grit`. Runs the
   test and captures RED (the rule does not exist yet, so zero diagnostics are reported where the test asserts three).
   Runs the probe and records the matched-count matrix in `evidence/no-exports-assign-probe.txt`. This unit carries no
   rule file and no manifest entry, which is what makes the RED observation honest."
2. "`feat(rules): noExportsAssign`. Adds `rules/no-exports-assign.grit` with
   `register_diagnostic(span = $assign, message = \"...\", severity = \"warn\")`, the manifest entry
   `{\"noExportsAssign\": \"./rules/no-exports-assign.grit\"}`, and the test turns GREEN."
3. "`docs(no-exports-assign): rule page, README row and false-positive budget`. Adds `docs/rules/no-exports-assign.md`,
   the README table row, and `evidence/no-exports-assign-fp.md` with the corpus measurement."

S11. Documentation, verbatim: "README: one row in the rule table,
`| noExportsAssign | n/no-exports-assign | warn | Reassigning exports disconnects the published module surface |`,
and the footer note that severity lives in the rule file." and
"`docs/rules/no-exports-assign.md` outline: what the rule detects; why the rebind is a bug (`require` returns
`module.exports`, the two identifiers stop being the same object); the reported shapes next to the two correct ones;
the severity rationale and the `--error-on-warnings` cut; configuration, which is none; known false positives (a
shadowing binding named `exports`); out of scope, copied from the section below."

S12. Out of scope, verbatim:

- "Aliasing through another name: `const e = exports; e = {};` and `const e = module.exports; e = {};`. The binding is
  not named `exports`, so a name-based pattern misses it."
- "`module.exports = ...`, which is the supported replacement of the module surface."
- "Property and mutation writes: `exports.foo = ...`, `Object.assign(exports, ...)`,
  `Object.defineProperty(exports, ...)`, `delete exports.foo`."
- "Computed and dynamic targets: `this[\"ex\" + \"ports\"] = ...`, `globalThis.exports = ...`, `eval`-produced
  assignment."
- "A local variable, parameter or import that shadows `exports`. GritQL matches the identifier name; it resolves no
  scope."
- "ESM modules where assigning `exports` is a runtime `ReferenceError` rather than a silent defect."

S13. Evidence, verbatim: "`evidence/no-exports-assign-probe.txt`: the GritQL probe matrix required by S4, with each
variant and its matched count, including the braced and unbraced forms and the wrong-arity and wrong-target variants."
and "`evidence/no-exports-assign-profile.txt`: the `biome lint --profile-rules` output over the positive fixture." and
"`evidence/no-exports-assign-fp.md`: the corpus table, thresholds and the ten classified hits." and "The pull request
body carries `Closes #9`, the captured RED output, the GREEN output, and the false-positive summary line from
`no-exports-assign-fp.md`."

S14. Built-in re-check, verbatim: "The first work unit re-checks with `biome lint --profile-rules` over `positive.cjs`
and records the executed rule set in `evidence/no-exports-assign-profile.txt`; if a built-in already reports one of the
three spans, that span moves to `## Out of scope` with the recorded output and the move is posted as a comment on this
issue (the issue body keeps the original specification)."

S15. Trace, verbatim: "The branch is `issue/9-no-exports-assign`, and the pull request body carries `Closes #9`. The
trace file is written through the publisher script; nothing in this document authorizes a tracker write."

S16. How to use, verbatim:

```json
{
  "plugins": ["biome-quality/noExportsAssign"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

"Severity comes from `register_diagnostic` inside the rule (S3). A consumer that wants the default Biome preset keeps it
and adds only the `plugins` entry; no `overrides` and no severity entry are needed in `biome.json`."

## Tasks

| ID | Task | Specs | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | Measure built-in coverage over the spec fixture and the compound forms | S1, S5, S8, S13, S14 | inline | `d17e059` |
| T2 | Rule `rules/no-exports-assign.grit` plus manifest entry | S1-S4, S8 | dropped: a built-in covers every in-scope form | none |
| T3 | Docs page, README row, corpus false-positive evidence | S9, S11, S13 | dropped with T2 | none |

S14 governs the outcome: the three specified spans are already reported by a built-in, so they leave `## Scope`, none
remain, and the rule does not ship. T1's measurement, the parity-table correction and the ADR carry the result.

## Log

L1. Human request, verbatim: "[UPDATE] Add noExportsAssign rule (parity: n/no-exports-assign)" — the issue body of
#9 is the specification read for this feature.

L2. Publication and trace: issue #9 carries `gate-key: no-exports-assign`, milestone v1.0.0, labels `parity` and
`rule`. The trace record declares `{"tracker":"issue","issue":9,"repository":"borjalofe/biome-quality","branch":
"issue/9-no-exports-assign"}` and the branch is cut from `0dc6cd1`.

L3. Dialect probes before the first fixture commit, recorded in `evidence/no-exports-assign-probe.txt`: the plain
pattern `` `exports = $value` `` compiles and matches both the chained form and the bare rebind with a statement-level
span, and matches neither member writes nor `module.exports = ...`. The compound operators are not expressible as
assignment snippets — `` `$left += $right` ``, `` `$left ||= $right` ``, `` `$left &&= $right` `` and
`` `$left ??= $right` `` all fail to compile the plugin — so the compound branch is a statement anchor constrained by
statement text, and the assignment operators are spelled as a non-capturing group because a capturing group makes the
dialect report `regex pattern matched 1 variables, but expected 0`.

L4. Built-in re-check, the first work unit required by S14, run before any rule file existed. With a bare
`{ "root": true }` configuration, `biome lint` over the S5 fixture reports `lint/suspicious/noGlobalAssign` at 4:1,
11:3 and 15:3 — the three spans S6 asks the rule to report — and `biome lint --profile-rules` lists
`suspicious/noGlobalAssign` with a run count of 3. The same run over the compound forms reports `+= -= *= ||= &&= ??=`
and the plain rebind, one diagnostic each, and stays silent on `module.exports += 1`, `other.exports += 1` and
`exports.foo += 1`. Over a file whose `exports` is a function parameter the built-in reports nothing, while the planned
GritQL shape reports two false positives.

L5. Dialect findings before the decision, kept because they are knowledge rather than rule evidence: `` `exports =
$value` `` compiles and matches the bare rebind and the chained form once each with a statement span; the compound
operators are not expressible as assignment snippets, since `` `$left += $right` ``, `` `$left ||= $right` ``,
`` `$left &&= $right` `` and `` `$left ??= $right` `` all fail to compile the plugin; the statement anchor that covers
them needs a non-capturing operator group, because a capturing group makes the engine report `regex pattern matched 1
variables, but expected 0`, and it needs the `` `$expression;` `` shape, because a bare statement metavariable matches
the expression statement and the assignment expression and reports every compound line twice.

L6. Human decision, asked with the measurement on the table: **close #9 as covered, do not ship the rule**. Consequence
recorded here and in `docs/adr/0002-built-in-coverage-wins.md`: the T1 scaffolding (fixtures, the five-subtest suite and
the `.cjs` extension of `test/fixture-gate.mjs`) was reverted, since no rule ships and the gate change exists only for a
CommonJS fixture pair; T2 and T3 are dropped. The tracing change is the parity-table verdict `gap` → `covered`, the
`plan/gap-inventory.md` entry removal, the correction note in `plan/02-scope.md`, the ADR and
`evidence/no-exports-assign/builtin-coverage.md`.
