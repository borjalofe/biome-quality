# noUselessPromiseResolveReject probe evidence

Branch `issue/4-no-useless-promise-resolve-reject`, `@biomejs/biome` 2.6.10, Node v22.23.2, npm 10.9.8.

## Configuration in use

Repository root `biome.json` enables the rule by manifest key, next to the two rules that already shipped:

```json
"plugins": [
  "biome-quality/noEqualsInForTermination",
  "biome-quality/preferPromiseShorthand",
  "biome-quality/noUselessPromiseResolveReject"
]
```

The fixture pair carries its own config, with `root: false` so the root config still applies and the preset
switched off so only the plugin reports:

```json
{
  "$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
  "root": false,
  "plugins": ["biome-quality/noUselessPromiseResolveReject"],
  "linter": { "rules": { "preset": "none" } }
}
```

Manifest entry:

```json
{ "noUselessPromiseResolveReject": "./rules/no-useless-promise-resolve-reject.grit" }
```

## 1. RED, before the rule file exists

The rule file moved to `/tmp`, then the two suites that depend on it:

```text
expected 5 diagnostics, got 0:
# tests 4
# pass 0
# fail 4
--- manifest:
  error: 'noUselessPromiseResolveReject: missing rule file ./rules/no-useless-promise-resolve-reject.grit'
# pass 1
# fail 1
```

## 2. GREEN

```text
$ node --test test/rules/no-useless-promise-resolve-reject.test.js
# tests 4
# pass 4
# fail 0

$ node --test test/manifest.test.js
# tests 2
# pass 2
# fail 0

$ npm test
# tests 14
# pass 14
# fail 0
```

`npm run lint:fixture` promotes `severity="info"` to `warn` in a throwaway copy of the package, so the rule is
gated on its diagnostic count while the shipped file keeps `info`:

```text
no-equals-in-for-termination/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok
no-equals-in-for-termination/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
no-useless-promise-resolve-reject/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok
no-useless-promise-resolve-reject/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
prefer-promise-shorthand/positive.js: expected exit 1, observed exit 1 (4 diagnostics): ok
prefer-promise-shorthand/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 6 files checked, 0 failures
```

## 3. Diagnostics and spans

`biome lint --reporter=json` on the positive fixture, `path:line:column` of both ends of the span:

```text
test/fixtures/no-useless-promise-resolve-reject/positive.js:3:10-3:25 info plugin
test/fixtures/no-useless-promise-resolve-reject/positive.js:9:12-9:26 info plugin
test/fixtures/no-useless-promise-resolve-reject/positive.js:15:38-15:53 info plugin
test/fixtures/no-useless-promise-resolve-reject/positive.js:20:12-20:27 info plugin
test/fixtures/no-useless-promise-resolve-reject/positive.js:27:12-27:27 info plugin
```

Each span covers exactly the member expression and nothing else: 15 characters for `Promise.resolve` and 14
for `Promise.reject`, which is the shorter name. The underline starts at the `P` and stops before the
argument, which is the member expression the issue asks for. The negative fixture reports 0 diagnostics.

## 4. Exit codes

```text
positive.js plain exit=0
positive.js --error-on-warnings exit=0
negative.js plain exit=0
negative.js --error-on-warnings exit=0
```

## 5. The plugin is resolved

```text
$ npx biome inspect plugins
  i The configuration enables 3 plugin rules.
  - noEqualsInForTermination (listed directly)
  - noUselessPromiseResolveReject (listed directly)
  - preferPromiseShorthand (listed directly)
```

## 6. Rule profile on the positive fixture

```text
total       avg         min         max         count rule      
     1.180ms     1.180ms     1.180ms     1.180ms      1  plugin/biome-quality/noUselessPromiseResolveReject
    26.189µs    26.189µs    26.189µs    26.189µs      1  correctness/noDuplicatePrivateClassMembers
     1.392µs    69.000ns    40.000ns   491.000ns     20  correctness/noTypeOnlyImportAttributes
```

Only the plugin reports; the two built-in correctness rules that also run on the file report nothing.

## 7. Presets, to re-check the parity verdict

The positive fixture linted in a scratch directory, without the plugin, under both presets:

```text
=== preset recommended:
total diagnostics: 1  severities: ['info']
on lines 3/9/15/20/27: []
=== preset all:
total diagnostics: 9  severities: ['error', 'info', 'warning']
on lines 3/9/15/20/27: [(3, 'lint/correctness/noUndeclaredVariables'), (15, 'lint/correctness/noUndeclaredVariables'), (27, 'lint/correctness/noUndeclaredVariables')]
```

`recommended` reports nothing at all. `all` reports two other concepts, and the only overlap with the five
expected lines is `correctness/noUndeclaredVariables`: the fixture calls `cache`, `count` and `probe` without
declaring them, which a fixture designed for this rule does on purpose. No preset reports the wrapper.

## 8. Dialect probes

Five questions decided the shape of the rule. Each was answered by running a scratch rule over scratch cases in
`/tmp`, not by reading a specification.

| Question | Answer |
| --- | --- |
| Does `within` exist and work on statements? | Yes. `$statement <: within `async function $name($params) { $body }`` matched the three `return` statements of the async declarations of the case file, and left the non-async one alone. |
| Is a body pattern better than `within`? | `$body <: contains `return $call`` works too, but it names one enclosing form per pattern; `within` lets one statement pattern serve the declaration, expression and method forms. |
| Does `async function $name($params)` match an anonymous function expression? | Yes: `run: async function (value) { ... }` matched branch A. A dedicated branch for the nameless form keeps the intent readable and reports nothing twice, because `or` stops at the first match. |
| Does a method need its own shape? | Yes: `async $name($params) { $body }` matches a method and not a declaration, and the branch also carries `not within` both `async function` forms so one call yields one diagnostic. |
| Can the span stop at the member expression? | Yes: `$call <: `$member($value)`` with `$member <: or { `Promise.resolve`, `Promise.reject` }` gives a 15-character span starting at `Promise`, where spanning `$call` would underline the argument too. |

Two behaviours follow from the ancestor predicate and are documented in the rule header, the rule page and the
issue comment rather than silently accepted:

- a `return Promise.resolve(value)` inside a plain function nested in an async one is reported, because `within`
  finds any enclosing async function and does not distinguish the innermost one;
- a block-bodied `async` arrow (`async () => { return Promise.resolve(1); }`) is not reported, because the arrow
  branch binds a concise body.

Three shapes are reported although issue #4 declared them out of scope, which is a deviation recorded in the
issue comment: an arrow with several parameters, an arrow with destructured parameters and an arrow with a
default value, plus `Promise.resolve()` with no argument. None is a false positive.

## 9. Callback positions

`.then`, `.catch` and `.finally` take a callback, and whether the wrapper is reported depends on that callback,
not on the method. Four scratch cases, one file each, linted with the plugin from this checkout:

| Case | Result |
| --- | --- |
| `promise.then(async (value) => Promise.resolve(value))` | reported, `2:40-2:55`, 15 columns |
| `promise.catch(async function (error) { return Promise.resolve(error); })` | reported, `6:56-6:71` |
| `promise.finally(async () => Promise.reject(new Error("x")))` | reported, `14:31-14:45`, 14 columns |
| `promise.then(() => Promise.resolve(1))` and `promise.catch(function (e) { return Promise.reject(e); })` | 0 diagnostics |

An anonymous `async function` callback is matched: two branches cover the function-expression forms, one binding
a name and one taking the nameless `async function ($params)` shape. What the rule needs is an `async` function
or a concise `async` arrow, not a name. The last row is the bypass the rule page calls a false negative: the
non-async callback adopts nothing, so no adopting function encloses the wrapper, while the upstream concept
still counts that implicit return as an adopted position.

## 10. The boundary suite and its failure experiment

Issue #36 added `test/boundaries/no-useless-promise-resolve-reject/`, one fixture per documented boundary plus its
own `biome.json`, and `test/boundaries/no-useless-promise-resolve-reject.test.js`, which lints the directory once and
asserts one count per fixture. `npm test` reports 26 tests and 26 passes: the 14 that pin the byte-exact pair and the
12 new ones.

A boundary test is only worth its line if it fails when the behaviour moves. Two rows were broken on purpose, each
time with a copy of the rule restored from a backup and verified by `sha256sum`
(`29b090928c2ec16773f3b326c6b8db3e852cc632100fc368d93ba439cf118787` before and after).

**Narrowing the arrow branch.** Adding `$value <: r"[\s\S]+"` to the concise-arrow branch, which is the kind of
tightening `preferPromiseShorthand` already carries, drops `async () => Promise.resolve()` from one diagnostic to
none. The suite answers:

```text
not ok 4 - no-argument.js: a wrapper with no argument is reported
    expected 1 diagnostics, got 0:
  expected: 1
  actual: 0
# tests 26
# pass 25
# fail 1
```

**Reporting a yielded wrapper.** The first attempt added a `yield $call` branch and changed nothing: this dialect does
not match the yield statement with that pattern. The working mutation adds a branch that reports any wrapper inside an
async generator, `$call <: within \`async function* $name($params) { $body }\``, which is the plausible regression of
widening the ancestor predicate. The suite answers:

```text
not ok 9 - yield.js: a wrapper yielded from an async generator is the documented false negative
    expected 0 diagnostics, got 1:
  expected: 0
  actual: 1
# tests 26
# pass 25
# fail 1
```

Both runs left the rest of the suite green: one assertion moves, nothing else. That is the property the pair could not
give, because the pair's byte-exact files cannot grow a case and the count assertion hides a boundary shift inside the
five diagnostics it already expects.

## 11. One registration site, and the two dialect limits that decide it

Branch `issue/38-single-registration`, `@biomejs/biome` 2.6.10. The rule registered its diagnostic
inside each of the four position branches, so each of the two messages appeared four times. Collapsing
that needed two answers this dialect does not document.

**Does a `where` after an `or` block see what the branches bound?** Yes, when the branches bind the
variable being constrained. A scratch rule in `/tmp` with its own `biome.json`:

```text
language js
or {
  `const $a = $b` as $site,
  `var $a = $b` as $site
} where {
  $b <: r"[0-9]+",
  register_diagnostic(span=$site, message="numeric", severity="info")
}
```

On `const a = 1; const b = "x"; var c = 2; var d = "y";` it reports exactly the two numeric
declarations, lines 1 and 3. The same shape with the member test and the registration moved into the
outer `where` reports the two members from one site:

```text
or {
  `const $a = $b` as $site,
  `var $a = $b` as $site
} where {
  $b <: `$obj.$m($v)`,
  $m <: or {
    `resolve` where register_diagnostic(span=$m, message="resolve member", severity="info"),
    `reject` where register_diagnostic(span=$m, message="reject member", severity="info")
  }
}
```

On `const e = Promise.resolve(1); var f = Promise.reject(new Error("x"));` it reports both, with the
member-specific text, from one registration site.

**Why not the shape that reads best.** Wrapping the `or` and the registration in an `and` block, with
the position branches as one alternative and the member registration as the other, does not compile:

```text
$ node node_modules/@biomejs/biome/bin/biome lint test/fixtures/no-useless-promise-resolve-reject/positive.js
plugin ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  × Error(s) during loading of plugins:
    Failed to compile the Grit plugin
```

Biome prints no further detail, so the working shape is the one the scratch probe verified, not the one
that reads best.

**Is the behaviour identical?** The `register_diagnostic` count drops from 8 to 2. The diagnostics do not
move, measured per fixture group on the rule before and after the change:

```text
positive fixture    5 diagnostics, lines 3, 9, 15, 20, 27, columns 10/12/38/12/12 to 25/26/53/27/27, info
negative fixture    0 diagnostics
boundary fixtures   9 diagnostics across 7 of the 11 files, same files, lines, columns and severity
```

**Does the suite still guard the structure?** Deleting the async-method branch, which is the branch a
future fold is most likely to break, fails three tests:

```text
not ok 19 - the positive fixture reports exactly 5 diagnostics
not ok 20 - the 5 diagnostics land on lines 3, 9, 15, 20 and 27
not ok 22 - the resolve member reports the value message on lines 3, 15, 20 and 27
# tests 28
# pass 25
# fail 3
```

**Why the position branches stay four.** `within` is the dialect's only ancestor predicate and it cannot
pick the innermost enclosing function, so a declaration, an expression, a method and a concise arrow need
one branch each, and the method branch needs two `not within` guards to avoid a second diagnostic on the
same call. Merging them is a different change with a different candidate; folding the registration is the
one this branch could make without moving a diagnostic.
