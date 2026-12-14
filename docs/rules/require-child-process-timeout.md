# requireChildProcessTimeout

Reports a child process started through `spawn`, `exec` or `execFile` with neither a `timeout` nor an abort `signal`.

Parity: `n/require-child-process-timeout`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule that reads
the options object of a child process call; `biome lint` on both fixtures with this plugin disabled reports nothing and
`--profile-rules` executes a single rule that reports nothing there.

## What it reports

A call to `spawn`, `exec` or `execFile` whose arguments carry no `timeout` and no `signal`:

- `spawn(command)`, `spawn(command, args)` and `spawn(command, args, options)` where `options` has neither key;
- `exec(command)`, `exec(command, callback)` and `exec(command, options, callback)` where `options` has neither key;
- `execFile(file, callback)`, `execFile(file, args, callback)` and `execFile(file, args, options, callback)` where
  `options` has neither key.

The span is the whole call.

## Why an unbounded child outlives the call

`spawn`, `exec` and `execFile` return a handle to a process that keeps running on its own. Without a `timeout` or an
abort `signal`, nothing in the parent bounds it: a hung command, a shell pipeline blocked on a network call or a prompt
waiting for input holds the parent, its worker slot and its file descriptors until the child decides to exit. The call
site reads correctly, the same line runs fine for months, and the hang arrives during a deploy. Biome 2.6.10 reports
nothing at these call sites.

## Reported shapes next to the accepted escape hatches

```js
// Reported: no options slot, so neither key can be there.
return exec(command, (error, stdout) => report(error, stdout));
return execFile(file, args, (error, stdout) => report(error, stdout));
const child = spawn(binary, args);

// Reported: the options object exists and carries neither key, which is the case
// that looks protected and is not.
return spawn(line, { shell: true });

// Accepted: a timeout bounds the child.
return exec(command, { timeout: 5000 }, (error, stdout) => report(error, stdout));
return execFile(file, args, { timeout: 2000 }, (error, stdout) => report(error, stdout));
return exec(command, { timeout: 1000 });

// Accepted: an abort signal cancels the child.
return spawn(binary, args, { signal: controller.signal });
```

Both keys are read anywhere in the call, so `{ ...base, timeout: 5000 }` and `{ timeout: 5000, cwd }` are accepted too.

## Why it is `info`

This is an operational robustness rule, not a defect rule. The detected call is correct JavaScript, the child usually
finishes, and no correctness argument holds for every hit: the cost of the missing bound is paid at the operational
layer, under conditions the file cannot see. A project that supervises its own workers (a container timeout, a job
runner, a process supervisor) may never need the guard, and that project must be able to leave the rule on without
failing its build. `info` never changes an exit code, with or without `--error-on-warnings`.

## Forms it cannot resolve

The dialect has no variadic call pattern and no object pattern that accepts an empty or unknown property list, so the
rule cannot ask whether the options argument is an object literal. It enumerates the three callee names with their
arities and reports when the call carries neither key. That is why a `timeout` supplied through a variable, a spread
base or a wrapper is invisible to it, and why the accepted escape hatch has to be written in the call.

## Known false positives

- Options taken from a variable or a spread: `spawn(cmd, args, options)` and `exec(cmd, { ...base }, callback)` are
  reported even when `options` or `base` carries a timeout. The rule does not resolve the binding.
- A local helper, or a parameter, named `spawn`, `exec` or `execFile` that is not the Node builtin. The rule matches the
  three names as written and does not check what they are bound to, which is how a bundled copy of another library's
  `exec` gets reported.
- A deliberately unbounded long-lived child, such as a watcher or a dev server, where the process is meant to run until
  the parent stops it. The hit is real and the code is correct, which is the class that keeps this rule at `info`.

## What it does not catch

- Options built elsewhere: `spawn(cmd, args, options)`, `exec(cmd, { ...base, env }, callback)`, and any call whose
  options argument is not an object literal.
- A callee reached through an alias, a namespace import (`childProcess.spawn(cmd)`), a destructured local, or
  `require("node:child_process").spawn`. The rule matches the three names as written.
- Options supplied through a helper that adds a timeout: `runBounded(cmd)`.
- Process supervision elsewhere: worker pools, queue runners and container timeouts.
- Whether a specific command needs a bound. Watchers, dev servers and REPLs are legitimately unbounded.
- The synchronous family (`spawnSync`, `execSync`, `execFileSync`), `fork`, and `dgram` or `net` sockets.
- No autofix: this release ships diagnostics only, so a consumer adds the bound by hand.

## How to enable it

```json
{
  "plugins": ["biome-quality/requireChildProcessTimeout"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it, which is what
`test/fixtures/require-child-process-timeout/biome.json` does.

## Evidence

- `evidence/require-child-process-timeout/probe.md`: the RED run, the dialect probes, the two candidate designs
  measured side by side, the shape file, the member-call file and the measured spans.
- `evidence/require-child-process-timeout/builtin-coverage.md`: `biome lint` on both fixtures with the plugin disabled,
  and the executed rule ids for the positive fixture.
- `evidence/require-child-process-timeout/fp-corpus.md`: corpus shas, hits per file, hits per 1,000 lines, the
  classified hits and the severity decision.
- `evidence/corpus.md`: the repository list with pinned commit shas for the measurement.

## Related rules

None in this package covers process supervision. `noCodeAfterDone` and `noUselessPromiseResolveReject` read callback and
promise shapes, which is a different question from the options object of a child process call.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
