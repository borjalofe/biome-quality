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
