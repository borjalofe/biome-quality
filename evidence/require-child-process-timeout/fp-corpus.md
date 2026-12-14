# False positives: `requireChildProcessTimeout`

The declared corpus, the five pinned repositories of `evidence/corpus.md` plus this package's own source, reports 8
hits over 213 files and 31,961 lines: 4.0 per 1,000 lines overall, 0.14 for the five pins alone. Four of the eight sit in
one file, the rule's own positive fixture, which carries four reported calls by construction; the largest count inside a
pinned repository is 1. Both volume budgets hold: 1 hit per file against a limit of 3, and 0.14 hits per 1,000 lines
against a limit of 5.

The thirteen supplementary repositories already cloned for the earlier rules report 2 more hits over 1,669 files and
318,237 lines, 0.006 per 1,000 lines, never more than 1 in a file. Both are genuine unbounded child processes.

The shipped severity stays `info`, as issue #29 declares it and as `plan/02-scope.md` sets as the floor: there is no
lower severity to fall back to and no path to `warn`.

- Rule: `rules/require-child-process-timeout.grit`
- Config: `/tmp/b29/fp/cfg/biome.json`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b29/fp/cfg/biome.json <counted files>`, run from each repository root
- Biome version: 2.6.10
- Driver: `/tmp/b29/fp/measure-setB.py`, raw records `/tmp/b29/fp/rows-setB.json`

The config sets `root: true`, loads the rule by absolute path and turns every non-plugin rule off, so a diagnostic with
`category: "plugin"` is a hit and nothing else is:

```json
{
  "root": true,
  "plugins": ["/tmp/b29/fp/rule.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

## Method

Counted files follow `evidence/corpus-lines.py`: the file list comes from `git ls-files`, the extensions are `.js`,
`.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx`, and the generated and vendored entries that script drops stay
out of both the hits and the denominator. The line count is `bytes.splitlines()` per file. Hits per 1,000 lines divide
the hit count by the counted lines of the same scope. The package itself was counted from its tracked files plus the
untracked ones this branch adds, so the new rule and its fixtures are in scope.

## Declared corpus

| Repository | Pinned commit | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| `unjs/ofetch` | `d61b2fc` | 19 | 1,461 | 0 | 0 | 0.00 |
| `http-party/http-server` | `af0ac3e` | 52 | 3,937 | 2 | 1 | 0.51 |
| `cure53/DOMPurify` | `64db587` | 37 | 18,025 | 2 | 1 | 0.11 |
| `forwardemail/supertest` | `aff97e7` | 11 | 4,570 | 0 | 0 | 0.00 |
| `debug-js/debug` | `6b2c5fb` | 7 | 1,074 | 0 | 0 | 0.00 |
| **five pins** | | 126 | 29,067 | 4 | 1 | 0.14 |
| `biome-quality`, own source | working tree | 87 | 2,894 | 4 | 4 | 1.38 |
| **declared total** | | 213 | 31,961 | 8 | 4 | 0.25 |

The four hits in the package are the four reported calls of
`test/fixtures/require-child-process-timeout/positive.js`, the fixture the rule is tested against. No other tracked file
in the package carries a call the rule reports.

## Supplement

The thirteen repositories the earlier rules measured from `/tmp/b12/fp/corpus`, unchanged and at the commits below.

| Repository | Pinned commit | Files | Lines | Hits | Worst file | Per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| `cannon.js` | `569730f` | 98 | 51,426 | 0 | 0 | 0.00 |
| `cash` | `3e28dae` | 155 | 7,436 | 1 | 1 | 0.13 |
| `express` | `1faf228` | 152 | 23,474 | 0 | 0 | 0.00 |
| `gulp` | `61f22dc` | 9 | 755 | 0 | 0 | 0.00 |
| `jail` | `d6f712d` | 11 | 12,090 | 0 | 0 | 0.00 |
| `jasmine-node` | `9d138cc` | 26 | 5,113 | 0 | 0 | 0.00 |
| `johnny-five` | `094bf6c` | 512 | 84,424 | 0 | 0 | 0.00 |
| `madge` | `456057b` | 110 | 2,274 | 1 | 1 | 0.44 |
| `ractive` | `ea195e1` | 390 | 75,574 | 0 | 0 | 0.00 |
| `remarkable` | `7c5e433` | 83 | 8,919 | 0 | 0 | 0.00 |
| `snap.svg` | `c8e483c` | 53 | 31,607 | 0 | 0 | 0.00 |
| `taskjs` | `34832e7` | 20 | 1,708 | 0 | 0 | 0.00 |
| `transparency` | `92149b8` | 50 | 13,437 | 0 | 0 | 0.00 |
| **supplement total** | | 1,669 | 318,237 | 2 | 1 | 0.006 |

Measured together, the twenty-one graphs and the package come to 1,882 files, 350,198 lines and 10 hits.

## Excluded output carries a false-positive class of its own

`evidence/corpus-lines.py` drops file names containing `.bundle.`, so `taskjs/spec/client/.index.bundle.js` is outside
the counted set. Linting that file anyway adds 8 hits, every one of them a false positive: the bundled copy of
`core-js` uses `exec` as a local parameter and variable name, as in
`module.exports = function (exec) { return !!exec(); }`. That is a name collision, not a child process, and it is the
second false-positive class the issue names, a local helper or parameter called `spawn`, `exec` or `execFile`. The rule
page records it and the severity it stays at, `info`, is what keeps it harmless. A future revision could add an import
check to remove the class; this release matches the three names as written, as the issue scopes it.

## Ten classified hits

Line numbers are 1-based as Biome reports them.

| # | Hit | Class | Reasoning |
| --- | --- | --- | --- |
| 1 | `cash/src/windows.js:76` | true positive | `spawn('cmd', argus)`, required from `child_process` inside the same function at line 32, with no timeout and no signal. |
| 2 | `DOMPurify/test/browser/legacy-runner.js:86` | debatable | A test HTTP server started with `stdio: 'ignore'` and stopped through `child.kill()` in the returned `stop`. The process is meant to live until the test ends, so the hit is real and the code is correct. |
| 3 | `DOMPurify/typescript/verify.js:18` | true positive | `exec('npm ci --ignore-scripts', { cwd: __dirname }, ...)` destructured from `child_process`. A package install with no bound can hold a CI job until the runner kills it. |
| 4 | `http-server/test/cli.test.js:15` | debatable | `spawn(node, [require.resolve('../bin/http-server')].concat(args))` in a `startServer(args)` helper. The server is the subject of the test, and a timeout would race the assertions. |
| 5 | `http-server/test/process-env-port.test.js:31` | debatable | `spawn(process.execPath, [require.resolve('../bin/http-server')], { env: { PORT: String(port) } })` in a `startServer(url, port, t)` helper. The options object exists and carries neither key; same reasoning as the previous row. |
| 6 | `madge/lib/graph.js:30` | true positive | `await exec(cmd, ['-V'])` where `exec` is `promisify(require('child_process').execFile)` from line 8. A Graphviz probe with no bound; the alias is why a reader cannot see the call as a child process. |
| 7 | `taskjs/spec/client/.index.bundle.js:8356` | false positive | `return !!exec();` inside `module.exports = function (exec)`, a bundled `core-js` helper. Not a child process. Located in generated output, which the counted set excludes. |
| 8 | `taskjs/spec/client/.index.bundle.js:8457` | false positive | `exec(defined, SYMBOL, ...)` in the same bundle, a local variable named `exec`. |
| 9 | `taskjs/spec/client/.index.bundle.js:9087` | false positive | `exec(arr)` in the same bundle, again a local binding. |
| 10 | `taskjs/spec/client/.index.bundle.js:14164` | false positive | `exec(empty, empty)` inside a `FakePromise` constructor parameter named `exec`, in the same bundle. |

The four hits in the package's own positive fixture are true positives by construction and are not listed as separate
rows.

## Decision

Both budgets hold on the declared corpus and on the supplement, and the only file above three hits is the rule's own
positive fixture. The rule ships at `info`, which is the severity issue #29 declares and the floor
`plan/02-scope.md` sets, so no severity change is needed. The measurement is recorded as a comment on issue #29.
