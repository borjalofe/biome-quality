# prefer-then-catch: probe

Measured on `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`, from the package root.

## Built-in coverage

The parity row is `unicorn/prefer-then-catch`, verdict `gap`, evidence `none`. Measured rather than restated: with the
built-in `recommended` preset and no plugin loaded, neither fixture produces a diagnostic.

```console
$ cat /tmp/b18/probe/builtin/cfg.json
{
  "root": true,
  "linter": { "rules": { "preset": "recommended" } }
}

$ biome lint --reporter=summary --config-path=/tmp/b18/probe/builtin/cfg.json test/fixtures/prefer-then-catch/positive.js
Checked 1 file in 15ms. No fixes applied.
exit=0

$ biome lint --reporter=summary --config-path=/tmp/b18/probe/builtin/cfg.json test/fixtures/prefer-then-catch/negative.js
Checked 1 file in 4ms. No fixes applied.
exit=0
```

`biome lint --profile-rules` over the positive fixture shows the built-in rules that ran, none of them on the two-argument
`then` form; the tail of the profile is `style/useExponentiationOperator`, `complexity/noExtraBooleanCast`,
`complexity/noArguments`, `complexity/useIndexOf`, `suspicious/noPrototypeBuiltins`,
`performance/useDomNodeTextContent`, `correctness/noConstructorReturn`, `suspicious/noProto`,
`performance/noAccumulatingSpread`, `correctness/noVoidTypeReturn`, `correctness/noTypeOnlyImportAttributes`,
`correctness/noUnreachableSuper`, `suspicious/useGetterReturn`, `complexity/noUselessEmptyExport`,
`correctness/noUnsafeFinally`, `complexity/useArrowFunction`, `correctness/noSetterReturn`, `complexity/noUselessLabel`
and `correctness/noInnerDeclarations`, all with zero hits on these fixtures.

No span moves to `## Out of scope`: the four reported shapes are uncovered today.

## The shape the dialect accepts

A parameter default cannot be expressed as a snippet, and neither can this call. The shape that compiles is one
snippet over the whole call expression, with the member name spelled literally and both arguments left as
metavariables, so the snippet only matches a call with exactly two arguments:

```grit
language js

or {
  `$recv.then($a, $b)` as $call where {
    $b <: not or { `null`, `undefined` },
    register_diagnostic(span = $call, message = "probe", severity = "info")
  }
}
```

Probed against the fixture bodies in a scratch directory (`/tmp/b18/probe/rule/draft.grit`), with a config that loads
only that file:

- four hits on the positive body, one per case, spanning the whole call expression including its receiver;
- the single-argument call, the `then().catch()` chain, the `finally` call and the `await` form stay silent;
- `.then(onLoaded, null)` and `.then(onLoaded, undefined)` stay silent through the `not or` branch;
- a three-argument `then`, a computed `p["then"](a, b)` and a detached `const settle = promise.then` stay silent;
- as expected by the declared false-positive class, `p.then(a, b)` on a non-promise receiver reports, and so does
  `p.then(a, makeHandler(b))`; `.then(a, b).then(c, d)` reports twice, once per two-argument call.

The diagnostic span is therefore the call expression, receiver included, and the reported line is the line where the
call starts. For the inline-handler case the call opens on line 8 and closes on line 11; the span reports `8:10` to
`11:3`, and the line is 8.

## RED

`test/rules/prefer-then-catch.test.js` ran before `rules/prefer-then-catch.grit` existed and before the manifest entry
was written:

```console
$ node --test test/rules/prefer-then-catch.test.js
not ok 1 - the positive fixture reports exactly 4 diagnostics
...
1..4
# tests 4
# suites 0
# pass 0
# fail 4
```

The fixture declares `"plugins": ["biome-quality/preferThenCatch"]` and the manifest has no such entry yet, so no
plugin rule reports and every assertion fails on the empty diagnostic list.

## GREEN

With `rules/prefer-then-catch.grit` and its manifest entry in place, the package `biome.json` loads 14 plugin rules and
`biome inspect plugins` lists `preferThenCatch (listed directly)`.

```console
$ biome lint test/fixtures/prefer-then-catch/positive.js
test/fixtures/prefer-then-catch/positive.js:3:10 plugin ...
test/fixtures/prefer-then-catch/positive.js:8:10 plugin ...
test/fixtures/prefer-then-catch/positive.js:16:10 plugin ...
test/fixtures/prefer-then-catch/positive.js:21:10 plugin ...
Found 4 infos.
exit=0

$ biome lint --error-on-warnings test/fixtures/prefer-then-catch/positive.js
Found 4 infos.
exit=0

$ biome lint --error-on-warnings test/fixtures/prefer-then-catch/negative.js
Checked 1 file in 5ms. No fixes applied.
exit=0
```

The four spans are `3:10` to `3:49`, `8:10` to `11:3`, `16:10` to `16:58` and `21:10` to `21:52`: the call expression
including its receiver, as predicted above. The inline-handler case underlines four lines and reports the first.

```console
$ npm test
# pass 78
# fail 0

$ node --test test/manifest.test.js
# pass 2
# fail 0

$ npm run lint:fixture
prefer-then-catch/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 28 files checked, 0 failures
```

The fixture gate promotes the rule to `error` in a temporary copy, so the positive fixture is proven to exit 1 there
while the shipped severity stays `info`.

## The empty slot, in either position

The first version of the rule guarded only the second argument, which is what S3 names. The corpus measurement found the
other half: `pr.then(null, () => { ... })` is `.catch(handler)` spelled as a `then`, there is no first handler that could
throw, and 18 of the 60 hits across the measured trees were that shape. Both slots are guarded now.

Probed with `guard.js`, five one-line functions, against the shipped rule file:

```js
export function nullFirst(p, h) { return p.then(null, h); }
export function undefFirst(p, h) { return p.then(undefined, h); }
export function nullSecond(p, h) { return p.then(h, null); }
export function bothNull(p) { return p.then(null, null); }
export function bothHandlers(p, a, b) { return p.then(a, b); }
```

```console
$ biome lint --reporter=json --config-path=/tmp/b18/probe/cfg2.json guard.js
[(5, 48)]
```

One diagnostic, on the last line: a `null` or `undefined` in either slot keeps the call silent, including both, and two
handlers still report.
