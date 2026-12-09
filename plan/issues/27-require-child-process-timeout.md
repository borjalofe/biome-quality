---
key: require-child-process-timeout
title: [UPDATE] Add requireChildProcessTimeout rule (parity: n/require-child-process-timeout)
labels: rule, parity
milestone: v1.1.0
---

# requireChildProcessTimeout

## Context

`spawn`, `exec` and `execFile` return a process that outlives the call that started it. Without a timeout or an abort
signal the child runs until it exits on its own, so a hung command, a blocked network call inside a shell pipeline, or
a prompt waiting for input holds the parent, its worker slot and its file descriptors indefinitely. The failure is not
in the code being read: the same line runs correctly for months and hangs during a deploy. Biome 2.6.10 reports nothing
at these call sites.

## Scope

Detects a child process spawned through `spawn`, `exec` or `execFile` when the call supplies no timeout and no abort
signal:

- `spawn(command, args)` and `spawn(command, args, options)` where `options` has neither `timeout` nor `signal`.
- `exec(command, callback)` and `exec(command, options, callback)` where `options` has neither key.
- `execFile(file, args, callback)` and `execFile(file, args, options, callback)` where `options` has neither key.

Accepted escape hatches, both of which end the case with no diagnostic:

- an options object with a `timeout` property, `{ timeout: 5000 }`;
- an options object with a `signal` property, `{ signal: controller.signal }`.

An options object that exists but carries neither key is still reported, because it is the case that looks protected
and is not.

Not detected: `spawnSync`, `execSync` and `execFileSync`, which block the caller and have no child to supervise; the
`fork` family, which takes a module path rather than a command line; and any callee that is not named `spawn`, `exec` or
`execFile`.

Target language: JavaScript. The fixtures use `.js`, the extension the harness lints for every rule that needs no type
syntax.

Severity `info`, and the reason is the scope of the claim: this is an operational robustness rule, not a defect rule.
The detected call is correct JavaScript and the process it starts usually finishes, so no correctness argument holds
for every hit. The cost of the missing timeout is paid at the operational layer, under conditions the file cannot see,
which is why the rule informs rather than gates. A project that supervises its own workers may never need the guard,
and that project must be able to run the rule without failing its build.

## Cases

Fixture files live at `test/fixtures/require-child-process-timeout/positive.js` and
`test/fixtures/require-child-process-timeout/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 5 | `return exec(command, (error, stdout) => report(error, stdout));` | reports file line 5, span covers the call | no options object, so no timeout and no signal |
| positive, file line 9 | `return execFile(file, args, (error, stdout) => report(error, stdout));` | reports file line 9, span covers the call | the callback form skips the options slot entirely |
| positive, file line 13 | `const child = spawn(binary, args);` | reports file line 13, span covers the call | a long-lived child with no bound |
| positive, file line 19 | `return spawn(line, { shell: true });` | reports file line 19, span covers the call | the options object carries neither `timeout` nor `signal`, which is the case that looks protected |
| negative, file line 5 | `return exec(command, { timeout: 5000 }, (error, stdout) => report(error, stdout));` | no diagnostic | `timeout` is the accepted escape hatch for `exec` |
| negative, file line 9 | `return execFile(file, args, { timeout: 2000 }, (error, stdout) => report(error, stdout));` | no diagnostic | `timeout` in the options slot of `execFile` |
| negative, file line 13 | `return spawn(binary, args, { signal: controller.signal });` | no diagnostic | `signal` cancels the child, which is the other accepted hatch |
| negative, file line 17 | `return exec(command, { timeout: 1000 });` | no diagnostic | the options-only form keeps its timeout |
| negative, file line 21 | `return spawnSync(binary, ["-v"]);` | no diagnostic | the synchronous family blocks the caller and is outside this rule's shape |

`test/fixtures/require-child-process-timeout/positive.js` (20 lines, diagnostics on lines 5, 9, 13 and 19):

```js
// test/fixtures/require-child-process-timeout/positive.js
import { exec, execFile, spawn } from "node:child_process";

export function run(command) {
  return exec(command, (error, stdout) => report(error, stdout));
}

export function runFile(file, args) {
  return execFile(file, args, (error, stdout) => report(error, stdout));
}

export function start(binary, args) {
  const child = spawn(binary, args);
  child.on("exit", () => {});
  return child;
}

export function startShell(line) {
  return spawn(line, { shell: true });
}
```

`test/fixtures/require-child-process-timeout/negative.js` (22 lines, zero diagnostics):

```js
// test/fixtures/require-child-process-timeout/negative.js
import { exec, execFile, spawn, spawnSync } from "node:child_process";

export function run(command) {
  return exec(command, { timeout: 5000 }, (error, stdout) => report(error, stdout));
}

export function runFile(file, args) {
  return execFile(file, args, { timeout: 2000 }, (error, stdout) => report(error, stdout));
}

export function start(binary, args, controller) {
  return spawn(binary, args, { signal: controller.signal });
}

export function settings(command) {
  return exec(command, { timeout: 1000 });
}

export function version(binary) {
  return spawnSync(binary, ["-v"]);
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^n/require-child-process-timeout\t' plan/parity-table.tsv`:

```text
n/require-child-process-timeout	require a timeout or signal for child processes	gap	none		problem
```

Verdict column: `gap`. Evidence column: `none`. Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and
no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from matching
the 1,231 ESLint rules by concept against the 2.6.10 inventory measured in `plan/00-discovery.md`: 882 rule ids in
`configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs, and 13 assist `source` actions. No
rule among those 882 ids covers the options object of a child process call.

The measurement is recorded rather than asserted: `biome lint` on both case files with this plugin disabled reports
nothing, and that transcript becomes `evidence/require-child-process-timeout-builtin.txt` in work unit 1. The same unit
runs `npx biome lint --profile-rules` over the positive fixture and appends the executed rule ids; if a built-in
already reports one of the four lines, that case moves to `## Out of scope` with the recorded output and the move is
posted as a comment on this issue.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED.

1. `test(require-child-process-timeout): fixtures and failing rule test`. Adds `positive.js`, `negative.js`, the
   fixture-local `biome.json` that enables only this plugin key, and `test/rules/require-child-process-timeout.test.js`
   with the four assertions. RED: `node --test test/rules/require-child-process-timeout.test.js` exits 1 with 0
   passing, because `rules/require-child-process-timeout.grit` does not exist and the positive fixture yields 0
   diagnostics where 4 are expected. The probe matrix, including the options-with-a-key form and the synchronous form
   that must not match, goes into `evidence/require-child-process-timeout-probe.txt` here.
2. `feat(rules): requireChildProcessTimeout`. Adds `rules/require-child-process-timeout.grit` with `language js;`, one
   pattern per callee name, the argument positions bound so the options slot can be inspected, and
   `register_diagnostic(span = $call, message = "...", severity = "info")`; the manifest gains
   `{"requireChildProcessTimeout": "./rules/require-child-process-timeout.grit"}`. GREEN: the focused file 4 of 4
   passing, `npm run lint:fixture` exiting 0, and the exit codes below.
3. `docs(require-child-process-timeout): rule page and README row`. Adds `docs/rules/require-child-process-timeout.md`,
   the README row, and the `biome inspect plugins` transcript.
4. `test(require-child-process-timeout): record the false-positive budget`. Adds
   `evidence/require-child-process-timeout/fp-corpus.md` with corpus commits, per-file and per-1,000-line counts, the
   ten classified hits and the final severity decision. Exceeding the budget excludes the rule, since `info` is the
   shipped floor; the decision is a comment on this issue, not a rewritten body.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the fixture-local config that
enables only this plugin key and `"linter": {"rules": {"preset": "none"}}`.

- `npm test` exits 0 and prints `# pass 114` with `# fail 0`. The arithmetic is cumulative in file order: the closed
  v1.0.0 set leaves 54 passing assertions, and each rule issue adds four, so the fifteen rules from T13 through T27
  bring the suite to 54 plus 60.
- `node --test test/rules/require-child-process-timeout.test.js` exits 0 with `# pass 4`. The four assertions are: the
  positive fixture reports exactly 4 diagnostics; those 4 land on lines 5, 9, 13 and 19; the negative fixture reports
  0; every reported diagnostic carries severity `info`.
- `npx biome lint --reporter=json test/fixtures/require-child-process-timeout/positive.js` exits 0 with exactly 4
  diagnostics whose `location.span` lines are 5, 9, 13 and 19.
- `npx biome lint --reporter=json test/fixtures/require-child-process-timeout/negative.js` exits 0 with exactly 0
  diagnostics.
- `npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture exits 0 in both cases, the
  measured `info` row of the severity matrix in `plan/00-discovery.md`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code; inside it
  the positive fixture exits 1 under `--error-on-warnings` because the gate lints a severity-promoted copy of
  `rules/require-child-process-timeout.grit` built in a system temp directory, and the temp directory is removed when
  the gate ends. The shipped file keeps `info`.
- `node --test test/manifest.test.js` exits 0 and `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry named in work unit 2.
- `npx biome inspect plugins` exits 0 and lists `requireChildProcessTimeout` as "listed directly".

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`, and measured in work unit 4.

Corpus: the five pinned OSS repositories from `plan/02-scope.md` plus this package's own source. The Node CLI is the
mandatory slot, because child process calls concentrate in command wrappers; the test-heavy project is the secondary
slot, where fixtures and helpers spawn processes. Repository URLs and pinned commit shas go into `evidence/corpus.md`
before the measurement runs.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning.

Thresholds: more than 3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded. The shipped
severity is already `info`, which is the floor, so there is no lower severity to fall back to and no path to `warn`.

Known false-positive classes, named concretely:

- Options taken from a variable or a spread: `spawn(cmd, args, options)`, `exec(cmd, { ...base }, callback)`. The
  pattern cannot read the object's properties, and the call is reported even when `base` carries a timeout. The rule
  does not attempt to resolve the binding.
- A local helper named `spawn` or `exec` that wraps the builtin and applies a timeout inside its own body, so every
  call site looks unbounded.
- A deliberately unbounded long-lived child, such as a watcher or a dev server, where the process is meant to run until
  the parent stops it. The hit is real and the code is correct, which is the class that keeps this rule at `info`.

Expected classification classes: a command with no bound (true positive), an unbounded watcher (debatable), and a
timeout supplied through a shared options constant (false positive).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/requireChildProcessTimeout"]
}
```

The `plugins` entry is the manifest key after the package name. The fixtures add
`"linter": {"rules": {"preset": "none"}}` next to it so only this rule reports on them. Install with
`npm i -D biome-quality` next to `@biomejs/biome` 2.6.10, the pinned version; other 2.x versions are untested in this
release. Because the severity is `info`, the entry never fails a build on its own.

## Evidence

- `test/fixtures/require-child-process-timeout/`: `positive.js`, `negative.js` and the fixture-local `biome.json` that
  enables `biome-quality/requireChildProcessTimeout` and nothing else.
- `test/rules/require-child-process-timeout.test.js`: the four assertions listed under Acceptance.
- `evidence/require-child-process-timeout-probe.txt`: the RED run output and the probe matrix, with the accepted
  options forms and the synchronous form measured separately.
- `evidence/require-child-process-timeout-builtin.txt`: `biome lint` output on both case files with the plugin
  disabled, plus `biome lint --profile-rules` over the positive fixture.
- `evidence/require-child-process-timeout-profile.txt`: the `npx biome inspect plugins` output containing the direct
  listing.
- `evidence/require-child-process-timeout/fp-corpus.md`: corpus shas, counts per file and per 1,000 lines, the ten
  classified hits and the severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

README row, appended to the table created by the first v1.0.0 issue:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `requireChildProcessTimeout` | `n/require-child-process-timeout` | `info` | A child process spawned through `spawn`, `exec` or `execFile` with neither a `timeout` nor a `signal`. |

`docs/rules/require-child-process-timeout.md`, sections in this order: what it reports; why an unbounded child outlives
the call and holds the parent; the reported shapes next to the two accepted escape hatches (`timeout`, `signal`); why
it is `info`, stated as an operational guard rather than a defect; the forms it cannot resolve (options from a
variable, a local wrapper); known false positives (the list above); what it does not catch (the `## Out of scope`
list); how to enable it; evidence links; related rules (none in this package covers process supervision); licensing
note (concept reused from the ESLint ecosystem documentation, no rule text, message string or implementation copied).

## Out of scope

- Options built elsewhere: `spawn(cmd, args, options)`, `exec(cmd, { ...base, env }, callback)`, and any call whose
  options argument is not an object literal. Reading the properties needs the binding, which is a different analysis.
- A callee reached through an alias, a namespace import (`childProcess.spawn(cmd)`), a destructured local, or
  `require("node:child_process").spawn`. The rule matches the three names as written.
- Options supplied through a helper that adds a timeout: `runBounded(cmd)`. The rule cannot see through the wrapper.
- Process supervision elsewhere: worker pools, queue runners and container timeouts, which are where the guard usually
  belongs in a large system.
- Whether a specific command needs a bound. Watchers, dev servers and REPLs are legitimately unbounded, and the rule
  does not try to tell them apart.
- The synchronous family (`spawnSync`, `execSync`, `execFileSync`), `fork`, and `dgram` or `net` sockets.

## Trace

Trace JSON, per S10:

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-require-child-process-timeout"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` here and in the trace file until then.
The trace file is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-require-child-process-timeout`, and the pull request body carries `Closes #<n>` with the default branch as
base. Tracker writes happen only through the publisher script, never from this document.
