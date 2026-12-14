# requireChildProcessTimeout (issue #29, epic v1.1.0 T27)

Concept: a child process started through `spawn`, `exec` or `execFile` with neither a `timeout` nor an abort `signal`
runs until it exits on its own, holding the parent and its file descriptors. Specification: the `[UPDATE]` body of issue
#29, quoted verbatim below. Where this document and the issue disagree, the issue wins.

## Specs

- S1. "Detects a child process spawned through `spawn`, `exec` or `execFile` when the call supplies no timeout and no
  abort signal": `spawn(command, args)` and `spawn(command, args, options)` where `options` has neither key,
  `exec(command, callback)` and `exec(command, options, callback)` where `options` has neither key, and
  `execFile(file, args, callback)` and `execFile(file, args, options, callback)` where `options` has neither key.
- S2. "Accepted escape hatches, both of which end the case with no diagnostic: an options object with a `timeout`
  property, `{ timeout: 5000 }`; an options object with a `signal` property, `{ signal: controller.signal }`." An
  options object that exists but carries neither key is still reported.
- S3. "Not detected: `spawnSync`, `execSync` and `execFileSync` ...; the `fork` family ...; and any callee that is not
  named `spawn`, `exec` or `execFile`."
- S4. "Target language: JavaScript. The fixtures use `.js`, the extension the harness lints for every rule that needs no
  type syntax."
- S5. "Severity `info`", with the argument: "this is an operational robustness rule, not a defect rule ... a project that
  supervises its own workers may never need the guard, and that project must be able to run the rule without failing its
  build."
- S6. Positive cases, each reporting the named line with "span covers the call": line 5
  `return exec(command, (error, stdout) => report(error, stdout));`; line 9
  `return execFile(file, args, (error, stdout) => report(error, stdout));`; line 13 `const child = spawn(binary, args);`;
  line 19 `return spawn(line, { shell: true });`.
- S7. Negative cases, no diagnostic: line 5 `exec(command, { timeout: 5000 }, ...)`; line 9
  `execFile(file, args, { timeout: 2000 }, ...)`; line 13 `spawn(binary, args, { signal: controller.signal })`; line 17
  `exec(command, { timeout: 1000 })`; line 21 `spawnSync(binary, ["-v"])`.
- S8. Acceptance: "`node --test test/rules/require-child-process-timeout.test.js` exits 0 with `# pass 4`": 4
  diagnostics, the lines 5, 9, 13 and 19, 0 on the negative fixture, severity `info` on every one.
- S9. "`npx biome lint --reporter=json test/fixtures/require-child-process-timeout/positive.js` exits 0 with exactly 4
  diagnostics whose `location.span` lines are 5, 9, 13 and 19", and "`npx biome lint --error-on-warnings` on the positive
  fixture and on the negative fixture exits 0 in both cases".
- S10. "`npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code; inside it
  the positive fixture exits 1 under `--error-on-warnings` because the gate lints a severity-promoted copy", and
  "`node --test test/manifest.test.js` exits 0 and `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`", and "`npx biome inspect plugins` exits 0 and lists
  `requireChildProcessTimeout` as "listed directly"".
- S11. "`npm test` exits 0 and prints `# pass 114` with `# fail 0`."
- S12. False-positive budget: "Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this package's own
  source", recorded per rule as hits per file, hits per 1,000 lines, and ten hand-classified hits. "Thresholds: more than
  3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded. The shipped severity is already
  `info`, which is the floor, so there is no lower severity to fall back to and no path to `warn`." Named classes:
  options taken from a variable or a spread, a local helper named `spawn` or `exec`, and a deliberately unbounded
  long-lived child.
- S13. "Built-in coverage is recorded, not asserted: `biome lint` on both case files with this plugin disabled reports
  nothing, and that transcript becomes `evidence/require-child-process-timeout-builtin.txt` in work unit 1. The same unit
  runs `npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids."
- S14. Documentation: the README row with the exact text in the issue, and
  `docs/rules/require-child-process-timeout.md` with the sections listed, in that order.
- S15. "Out of scope": options built elsewhere (`spawn(cmd, args, options)`, `exec(cmd, { ...base, env }, callback)`, and
  any call whose options argument is not an object literal), a callee reached through an alias, a namespace import, a
  destructured local or `require("node:child_process").spawn`, options supplied through a helper, process supervision
  elsewhere, whether a specific command needs a bound, and the synchronous family, `fork`, `dgram` or `net`.
- S16. Trace: `{"tracker":"issue","issue":29,"repository":"borjalofe/biome-quality","branch":"issue/29-require-child-process-timeout"}`,
  and the pull request body carries `Closes #29` against the default branch. The budget decision is a comment on the
  issue, never a rewritten body.

## Tasks

- T1. `test(require-child-process-timeout): fixtures and failing rule test`: the two `.js` fixtures, the fixture-local
  `biome.json`, the four assertions, the manifest entry, this document, the probe transcript and the built-in coverage.
  Route: parent, inline. Commit `2b50236`.
- T2. `feat(rules): requireChildProcessTimeout`: `rules/require-child-process-timeout.grit`, the root `biome.json`
  plugin key and `docs/rules/require-child-process-timeout.md`, which lands with the rule because
  `test/manifest.test.js` refuses an entry without a page. Route: parent, inline.
- T3. `docs(require-child-process-timeout): README row and evidence`: the README row and the `biome inspect plugins`
  transcript. Route: parent, inline. Commit `600df84`.
- T4. `test(require-child-process-timeout): record the false-positive budget`:
  `evidence/require-child-process-timeout/fp-corpus.md`. Route: parent, inline.

## Slice boundary

The rule page is the largest file of the change, so T1 to T3 crossed the ~400 authored-line slice. Recorded here rather
than split: the rule page must land with the rule, because `test/manifest.test.js` refuses a manifest entry without a
page, and the README row belongs with the rule it documents. The delivery shape is one pull request whose body states the
slice.

## Log

- L1. "mergeada, continúa": the author's instruction after PR #66 merged, which authorizes the next child of epic #14,
  this one being issue #29, the last child of the epic. The issue body is the specification and its text is quoted above.
- L2. Probe: the dialect has no variadic call pattern (`$$$args` in a call snippet matches nothing), no empty or
  variadic object pattern (`{ $$$ }` and `{}` match no object literal), and object patterns with `$$$rest` do not exist.
  Only `contains $key: $value` recognises an object literal of any arity, and only `not contains timeout` negates a
  key, so the rule cannot branch on whether the options slot is an object literal (L3).
- L3. Shape decision: the shipped pattern enumerates the callee names with their arities and reports when the call
  carries neither `timeout` nor `signal`. The rejected alternative, branching on the options slot, would have to silence
  `exec(cmd, cb)` because an identifier in that slot cannot be told from a callback, and would miss `{ ...base }`. The
  accepted cost is a reported `spawn(cmd, args, options)` whose options variable carries a timeout, which is the
  false-positive class S12 names first. Measured spans cover the whole call: 5:10-65, 9:10-72, 13:17-36, 19:10-38.
- L4. Built-in coverage: `biome lint` with `preset: none` and no plugin reports 0 diagnostics on both fixtures, and
  `--profile-rules` executes one rule, `correctness/noTypeOnlyImportAttributes`, which reports nothing there. No case
  moves to `## Out of scope`.
- L5. Deviation, evidence file names: S13 names `evidence/require-child-process-timeout-builtin.txt`; the package layout
  uses `evidence/<slug>/builtin-coverage.md` and `evidence/<slug>/probe.md`, and those are the files written.
- L6. Budget, measured over the counted set of `evidence/corpus-lines.py`: the five pins report 126 files, 29,067 lines
  and 4 hits at 0.14 per 1,000 lines with at most 1 in a file; the package adds 87 files, 2,894 lines and 4 hits, all of
  them the reported calls of the rule's own positive fixture. Total 213 files, 31,961 lines, 8 hits, 0.25 per 1,000
  lines. The thirteen supplementary repositories already on disk add 1,669 files, 318,237 lines and 2 hits, both genuine
  unbounded children (`cash/src/windows.js:76`, `madge/lib/graph.js:30`), 0.006 per 1,000 lines, at most 1 in a file. Both
  budgets hold and the severity stays `info`, which is the declared severity and the floor, so there is no decision to
  escalate. Linting the generated `taskjs/spec/client/.index.bundle.js` outside the counted set adds 8 false positives
  from a bundled `core-js` helper whose parameter is named `exec`; that is the name-collision class S12 names, recorded in
  the evidence and in the rule page.
- L7. Verification on the complete branch: focused file 4 pass 0 fail; `npm test` 114 pass 0 fail; `node
  test/fixture-gate.mjs` 46 files checked, 0 failures; `biome lint .` exit 0; `biome inspect plugins` 23 plugin rules with
  `requireChildProcessTimeout` listed directly; `biome-manifest.json` validates against the manifest schema with
  `ajv/dist/2020` and holds 23 rules.
