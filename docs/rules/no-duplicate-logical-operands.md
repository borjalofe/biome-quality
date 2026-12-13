# noDuplicateLogicalOperands

Parity: `unicorn/no-duplicate-logical-operands`. Severity: `warn`. Manifest key: `noDuplicateLogicalOperands`.

## What it reports

One diagnostic per `||` or `&&` expression whose two operands are the same adjacent operand. The span is the repeated
pair, so the reported line is the line where that pair starts:

```js
return user.name || user.name;
```

The operand must be an identifier, `this`, or a member access built from those and literal property names. A call, a
computed access, an optional chain and a parenthesised operand are not operands this rule accepts; the list of what
stays silent is below.

When the two operands are identical the span covers the pair only. In a longer chain the repeated pair is an inner
expression of its own:

```js
return cache.hit || cache.hit || fetchFresh(key);
```

reports `cache.hit || cache.hit`, not the whole chain.

## Why the condition is dead

A logical operator evaluates its left operand first. When that operand is falsy the right side never runs, and when it
is truthy the right side evaluates to the value the left side just produced. The condition therefore carries no
information beyond the single operand: it cannot be true in one branch and false in the other, and any code path the
author believed the second test distinguished does not exist.

Two costs follow. A reader sees a two-part guard and reasons about two cases where there is one. And when the repeated
operand is a member access, the second read runs again: a getter computes twice, and a proxy trap fires twice, so the
expression can also differ from the single read it was meant to be.

## Examples

Reported:

| Shape | Code |
| --- | --- |
| identifier on both sides | `a \|\| a`, `a && a` |
| the whole access chain repeats | `entry.enabled && entry.enabled`, `config.value \|\| config.value` |
| adjacent pair inside a longer chain | `cache.hit \|\| cache.hit \|\| load(key)` |
| loop condition | `while (queue.pending \|\| queue.pending)` |
| initializer | `const value = input.value \|\| input.value` |

Silent:

| Shape | Code | Why |
| --- | --- | --- |
| different operands | `a \|\| b` | the ordinary case |
| same property, different objects | `left.count && right.count` | the operands are not identical |
| separated by a third operand | `a \|\| b \|\| a` | the repeated operand is not adjacent |
| two comparisons | `value >= 0 && value <= 100` | not a duplicated operand |
| conditional expression | `flag ? a : a` | identical branches of `?:` are a different concept |
| repeated call | `f() \|\| f()` | a repeated call is not this defect; see Out of scope |
| computed access | `o[key] \|\| o[key]` | not accepted as an operand |
| optional chain | `o?.a \|\| o?.a` | not accepted as an operand |
| parenthesised operand | `(a) \|\| (a)` | not accepted as an operand |
| nullish coalescing | `a ?? a` | `??` is not one of the two operators this rule covers |

The fixture pair is [`test/fixtures/no-duplicate-logical-operands`](../../test/fixtures/no-duplicate-logical-operands):
five reported shapes on lines 3, 8, 16, 21 and 28 of `positive.js`, five silent shapes in `negative.js`.

## Why it is `warn`

The condition is provably dead on one side, and the fix is a deletion, but the surviving operand may still be a
deliberate read. Projects gate this with the exit-code matrix rather than with the severity:

| Invocation | Exit |
| --- | --- |
| `biome lint` | 0 |
| `biome lint --error-on-warnings` | 1 |

A project that already gates warnings gets a hard stop, and a project that does not gets a diagnostic it can act on.

## Known false positives

- A repeated member access whose property is a getter with a changing return value, `if (clock.now && clock.now)`: the
  two reads can differ, and the condition may be intended.
- A repeated access on a proxy or an object with a trap, where the second read is the point.
- A duplicated guard in generated or compiled source that a later build step removes.

These are recorded per finding, with the classification and the numbers, in
[`evidence/no-duplicate-logical-operands/fp-corpus.md`](../../evidence/no-duplicate-logical-operands/fp-corpus.md).

## Configuration

```json
{
  "plugins": ["biome-quality/noDuplicateLogicalOperands"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

The fixtures add `"linter": {"rules": {"preset": "none"}}` next to the plugin key so that only the plugin rule reports
on them.

## Evidence

- [`evidence/no-duplicate-logical-operands/probe.md`](../../evidence/no-duplicate-logical-operands/probe.md): the
  recommended preset and the closest candidate rule over the five spans, and the RED run before the rule existed.
- [`evidence/no-duplicate-logical-operands/fp-corpus.md`](../../evidence/no-duplicate-logical-operands/fp-corpus.md):
  the five-repository corpus, hits per file and per 1,000 lines, and ten hand-classified hits.

## Related Biome rules

None. The parity row records the verdict `gap`, and the closest candidate, `lint/complexity/useSimplifiedLogicExpression`,
simplifies the shape of a boolean expression instead of looking for a repeated operand: enabled explicitly as an error,
it reports nothing on the five fixture shapes. The probe in `evidence/no-duplicate-logical-operands/probe.md` records
that run.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied: the rule is an independent GritQL pattern, and the fixture pair is written for this repository.
