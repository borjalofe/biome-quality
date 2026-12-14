# noSameArgumentAssert

Reports a call to a `node:assert` equality assertion whose first two arguments are the same expression.

Parity: `sonarjs/no-same-argument-assert`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule for the
form.

## What it reports

A call to `assert.equal`, `assert.strictEqual`, `assert.deepEqual`, `assert.deepStrictEqual` or
`assert.strictDeepEqual` where the first two arguments are textually the same expression. The message argument is
irrelevant, so the three-argument form is reported too. The span is the whole call expression.

The methods are matched by name against the literal receiver `assert`. The rule does no binding resolution: a local
binding named `assert`, a re-exported helper and a test framework global with that name all look the same to it.

`deepStrictEqual` is Node's actual name for the strict deep form. `strictDeepEqual` is accepted as well, because the
specification of this rule and its fixture pin that spelling.

## Why it matters

`assert.strictEqual(actual, actual)` compares a value with itself. The comparison holds for every value the expression
can produce, and a deep comparison between one expression and the same expression is equally vacuous, so the assertion
can never fail and proves nothing about the code under test.

The defect is silent by construction. The line has the shape of a test, it passes, and the coverage report counts it. A
suite that reads as a guard over a behavior is not one, and the gap only surfaces when the bug the assertion should have
caught reaches production. The usual cause is a paste where the second operand kept the first one.

## Examples

```js
// Reported: the same binding on both sides.
assert.strictEqual(actual, actual);

// Reported: the same member path on both sides.
assert.equal(record.id, record.id);

// Reported: a message does not make the comparison meaningful.
assert.equal(value, value, "the same value twice");

// Not reported: two distinct expressions, a real assertion.
assert.strictEqual(actual, expected);

// Not reported: the same object, two different members.
assert.equal(record.id, record.value);

// Not reported: a matcher chain from another assertion library.
expect(total).toBe(total + 1);
```

The fixtures pin these shapes: `test/fixtures/no-same-argument-assert/positive.js` (five cases, diagnostics on lines 3,
8, 13, 18 and 23) and `test/fixtures/no-same-argument-assert/negative.js` (five cases, zero diagnostics).

## Severity and exit codes

Severity is `warn`. The assertion can never fail, so a test that reads as a guard is not one, which justifies more than
`info`; and a project that has not opted into strict warnings is not broken by an existing suite, which is why it is not
`error`.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 1 |
| `biome lint --error-on-warnings <file-with-no-hit>` | 0 |

That is the dev/prod cut described in `plan/00-discovery.md`: `warn` fails only a project that opted into
`--error-on-warnings` in its own CI.

## Known false negatives and bypasses

Each of these is deliberate.

- Text identity is the whole test: `assert.equal(state.count, state.size)` is semantically equal and not reported.
- The parentheses matter: `assert.equal((a), a)` stays silent because the two texts differ, even though the two values
  cannot.
- The negated forms, `assert.notEqual(value, value)` and `assert.notStrictEqual(value, value)`, are the inverse defect
  and belong to a separate rule.
- Assertion libraries other than `node:assert` are out of scope, including the matcher style.
- A different receiver is out of scope: `strict.equal(a, a)` from `node:assert/strict`, and any destructured form such
  as `const { equal } = assert`.
- A third value in the message position is out of scope: `assert.equal(a, a, b)` is not reported, because the message
  position is constrained to a string or a template literal.
- A repeated argument inside a callback passed to the assertion is not a comparison: `assert.throws(() => run(seed,
  seed))` is not reported.
- Nothing type-aware: the rule cannot tell a getter read from a field read, so `assert.equal(state.next, state.next)`
  where `next` advances on each read is a known false positive. So is `assert.equal(counter, counter)` written to
  document that two reads agree, which is debatable rather than wrong.

## How to enable it

```json
{
  "plugins": ["biome-quality/noSameArgumentAssert"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it.

## Evidence

- `evidence/no-same-argument-assert/probe.md`: the RED run, the shape probe behind the two `or` branches, the plugin
  inventory, the spans, and the exit codes with and without `--error-on-warnings`.
- `evidence/no-same-argument-assert/fp-corpus.md`: hits per file, hits per 1,000 lines, the classified hits with
  `path:line`, and the severity decision.

## Related Biome rules

None. The parity row records `gap`: no Biome 2.6.10 lint rule and no assist action carries the concept, and no built-in
rule reports on the fixtures with `preset: "none"`.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
