# requireChildProcessTimeout: probe

Issue #29, epic v1.1.0 T27. Every command ran with the pinned Biome 2.6.10 binary at
`node_modules/@biomejs/biome/bin/biome`, in a scratch directory whose `c.json` holds `"root": true`,
`"linter": {"rules": {"preset": "none"}}` and a single `plugins` entry.

## RED

```text
node --test test/rules/require-child-process-timeout.test.js   exit 1   # tests 4  # pass 0  # fail 4
node --test test/manifest.test.js                              exit 1   # tests 2  # pass 1  # fail 1
  error: 'requireChildProcessTimeout: missing rule file ./rules/require-child-process-timeout.grit'
```

The rule file does not exist yet, so the positive fixture reports 0 diagnostics where 4 are expected, and the manifest
test refuses the entry. The two fixtures, the fixture-local `biome.json` and the four assertions are already in place.

## Probe matrix

The dialect decides the shape. Four syntactic probes established what this GritQL implementation accepts before the
rule was written:

| Probe | Pattern | Result |
| --- | --- | --- |
| variadic call | `` `spawn($$$args)` `` | no match: a call snippet fixes the argument count |
| object literal | `` $opts <: `{ $$$props }` ``, `` `{ $$$ }` ``, `` `{}` `` | no match: an object pattern needs named pairs, and `{}` parses as a block |
| named pair | `` $opts <: `{ $key: $value }` `` | matches a one-property object literal only; `$$$rest` and `$$$` inside an object pattern do not exist here |
| pair through `contains` | `` $opts <: contains `$key: $value` `` | matches any object literal with at least one pair, of any arity |
| key through `contains` | `` $call <: not contains `timeout` `` | matches and negates a property key anywhere in the call |

Because an object literal cannot be recognised by arity or by an empty pattern, the rule cannot branch on "the options
slot is or is not an object literal". Two designs follow:

| Design | Predicate | Positive | Negative | Shape file |
| --- | --- | --- | --- | --- |
| A, literal-aware | report unless the options argument is an object literal carrying `timeout` or `signal` | 4, lines 5, 9, 13, 19 | 0 | 9 of 22 |
| B, shipped | report when the call carries neither key | 4, lines 5, 9, 13, 19 | 0 | 13 of 22 |

Design A needs the options slot located per callee per arity, and the slots are ambiguous: `exec(cmd, x)` takes a
callback or an options object, `execFile(file, x, y)` takes an args array, an options object or a callback. An
identifier in that slot cannot be told from a callback, so Design A would have to silence `exec(cmd, cb)`, which is the
most common unbounded call in real code and the shape line 5 of the positive fixture carries. Design A also misses the
spread form `exec(cmd, { ...base }, cb)` because a spread-only object carries no pair. Design B was chosen: the callee
names and the arity are matched, and the two keys are looked for anywhere in the call.

## Shipped shape

```grit
language js

or {
  `spawn($a)`, `spawn($a, $b)`, `spawn($a, $b, $c)`,
  `exec($a)`, `exec($a, $b)`, `exec($a, $b, $c)`,
  `execFile($a, $b)`, `execFile($a, $b, $c)`, `execFile($a, $b, $c, $d)`,
} as $call where {
  $call <: not contains `timeout`,
  $call <: not contains `signal`,
  register_diagnostic(span = $call, message = "...", severity = "info"),
}
```

## Measured shapes

A 22-call shape file ran beside the two fixtures. Reported: 4 `exec(cmd, cb)`, 7 `exec(cmd, { env: {} }, cb)`,
8 `exec(cmd, { ...base }, cb)`, 9 `exec(cmd, opts, cb)`, 10 `exec(cmd, { env: {} })`, 11 `spawn(cmd)`, 12
`spawn(cmd, args)`, 13 `spawn(cmd, { shell: true })`, 15 `spawn(cmd, args, opts)`, 16 `spawn(cmd, args, { stdio: ... })`,
19 `execFile(cmd, args, cb)`, 20 `execFile(cmd, args, { env: {} }, cb)`, 22 `execFile(cmd, cb)`. Silent: 5 and 6 and 14
and 17 and 18 and 21, the calls carrying `timeout` or `signal`, and 23, 24, 25, the `execSync` and `spawnSync` family.

A member-call file confirmed the callee names are read as written: `cp.spawn(cmd, args)`, `cp.exec(cmd, cb)`,
`cp.execFile(cmd, args, cb)` and `obj.exec(cmd, cb)` are silent, the bare `spawn(cmd, args)` on its line is reported.

## Spans

`$call` binds the call expression. Measured columns on the positive fixture: 5:10-65, 9:10-72, 13:17-36 and 19:10-38,
which are the four whole calls when the lines are sliced.

## Severity spelling

The JSON reporter prints its severity enum, where a plugin `warn` arrives as `warning` and a plugin `info` as `info`.
The shipped severity is `info`, which is what the fourth assertion expects.
