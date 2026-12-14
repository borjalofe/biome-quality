# Probe: noSameArgumentAssert

Recorded while writing `rules/no-same-argument-assert.grit`. Biome 2.6.10, the version pinned in `devDependencies`.

## Configuration

The shape probe ran from `/tmp/b24/probe` with a root config naming the probe rule by relative path, so a scratch rule
could be swapped per revision:

```json
{
  "$schema": "/home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/configuration_schema.json",
  "root": true,
  "plugins": ["./q.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

The shape file, 20 lines, one shape per line. Line 20 is the multi-line spelling, closed on the next line:

```js
assert.strictEqual(actual, actual);
assert.equal(record.id, record.id);
assert.deepEqual(payload, payload);
assert.deepStrictEqual(config, config);
assert.strictDeepEqual(config, config);
assert.equal(value, value, "the same value twice");
assert.equal(strict.actual, strict.actual);
assert.equal(list[index], list[index]);
assert.equal(a + 1, a + 1);
assert.equal((a), a);
assert.strictEqual(actual, expected);
assert.equal(record.id, record.value);
expect(total).toBe(total + 1);
assert.ok(isReady);
assert.throws(() => run(seed, seed));
strict.equal(a, a);
assert.equal(a, a, b);
assert.equal(a, a, b, c);
assert.notEqual(value, value);
assert.equal(actual, actual
);
```

Command for every revision, from `/tmp/b24/probe`:

```sh
node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome \
  lint --config-path=c.json --reporter=json p.js
```

## The seven revisions

| Revision | Shape tried | Reported lines | Verdict |
| --- | --- | --- | --- |
| q1 | `` `assert.equal($a, $a)` ``, literal method | 2, 7, 8, 9, 20 | the repeated metavariable unifies text; one method only |
| q2 | `` `assert.$m($a, $a)` ``, no constraint on the method | 1, 2, 3, 4, 5, 7, 8, 9, 19, 20 | matches any method, `assert.notEqual` included, so the name needs a constraint |
| q3 | q2 plus `$m <: r"^(?:equal\|strictEqual\|deepEqual\|deepStrictEqual\|strictDeepEqual)$"` | 1, 2, 3, 4, 5, 7, 8, 9, 20 | the method family is selected and the arity stays at two |
| q4 | q3 plus a second top-level pattern for the three-argument form | load failure | `Error(s) during loading of plugins: Failed to compile the Grit plugin` |
| q5 | same as q4 with fresh metavariable names | load failure | the names are not the cause; two top-level patterns are |
| q6 | one `or` with both arities, bare `$message` | 1-9, 17, 20 | line 17 `assert.equal(a, a, b)` is a false positive |
| q7 | one `or`, `$message <: or { r"^\".*\"$", r"^'.*'$", r"^`.*`$" }` | 1-9, 20 | the shipped shape: every positive, no negative |

The shipped rule is q7. Expected positives are lines 1 to 9 and 20; expected negatives are 10 to 19. Line 19
(`assert.notEqual`) is silent, line 10 (`assert.equal((a), a)`) is silent because the two texts differ, line 16
(`strict.equal(a, a)`) is silent because the receiver is matched by name, and lines 17 and 18 are silent because the
message position requires a string or a template.

## What the probe established

- Two top-level patterns do not compile in one plugin file, so a rule with two arities needs one `or`. This is the
  first rule here that hit the limit with two independent forms rather than with branches that already shared a node.
- `assert.$method(...)` binds the method identifier, and a full-match regex over its text selects the family. Without
  the constraint the pattern reports every method on the receiver, so the constraint is load-bearing.
- A bare metavariable in the message position binds any expression. The out-of-scope form `assert.equal(a, a, b)`
  matched until the message was constrained to a string or a template node, which is the only measured false positive
  this issue produced.
- The repeated metavariable unifies source text, so a semantically equal but textually different pair stays silent
  (`assert.equal((a), a)`) and a semantically vacuous but textually identical pair reports (`assert.equal(a + 1, a +
  1)`). The second is a superset of the operand shapes the specification names, and every case in it is vacuous by the
  same argument, so the scope is wider than written without being wrong.
- The multi-line spelling reports on the line that opens the call, because the span is the call expression.

## Manifest and dogfooding entries

`biome-manifest.json`, last entry of `plugins.rules`:

```json
{
  "noSameArgumentAssert": "./rules/no-same-argument-assert.grit"
}
```

Root `biome.json`, last element of `plugins`:

```json
"biome-quality/noSameArgumentAssert"
```

The fixture-local `test/fixtures/no-same-argument-assert/biome.json` enables
`biome-quality/noSameArgumentAssert` with `"root": false` and `linter.rules.preset: "none"`.

## RED, before the rule file existed

`node --test test/rules/no-same-argument-assert.test.js`, exit 1:

```text
# tests 4
# pass 0
# fail 4
```

`node --test test/manifest.test.js`, exit 1:

```text
error: 'noSameArgumentAssert: missing rule file ./rules/no-same-argument-assert.grit'
# pass 1
# fail 1
```

## Plugin inventory

`node_modules/@biomejs/biome/bin/biome inspect plugins`, exit 0:

```text
i The configuration enables 19 plugin rules.
- noSameArgumentAssert (listed directly)
```

## Positive fixture, human reporter

`biome lint test/fixtures/no-same-argument-assert/positive.js`, exit 0, five diagnostics. The span is the whole call:

```text
test/fixtures/no-same-argument-assert/positive.js:3:3 plugin

  ! This assertion compares an expression with itself, so it can never fail and proves nothing about the code under test.

    1 | // Case 1: the same binding on both sides of a strict equality.
    2 | export function strict(actual) {
  > 3 |   assert.strictEqual(actual, actual);
      |   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    4 | }
```

The other four are lines 8, 13, 18 and 23. The JSON reporter gives the columns: `3-37`, `3-37`, `3-37`, `3-41`,
`3-53`, each starting at the `a` of `assert` and ending past the closing parenthesis.

## Exit codes

| Command | Exit | Diagnostics |
| --- | --- | --- |
| `biome lint test/fixtures/no-same-argument-assert/positive.js` | 0 | 5, severity `warning` |
| `biome lint --error-on-warnings test/fixtures/no-same-argument-assert/positive.js` | 1 | 5 |
| `biome lint --error-on-warnings test/fixtures/no-same-argument-assert/negative.js` | 0 | 0 |

The JSON reporter prints the severity enum, where a plugin `warn` arrives as `warning`; the human reporter prints `warn`
as `!`.

## Rule profile

`biome lint --profile-rules test/fixtures/no-same-argument-assert/positive.js`, exit 0:

```text
Rule execution time (does not include any preprocessing)
(the times are microseconds, written as us)
  total       avg         min         max         count rule
   908.950us   908.950us   908.950us   908.950us      1  plugin/biome-quality/noSameArgumentAssert
     1.041us    69.000ns    40.000ns   411.000ns     15  correctness/noTypeOnlyImportAttributes
```

## Built-in recheck

Copies of both fixtures in `/tmp/b24/builtin` with a root config that has `linter.rules.preset: "none"` and no plugin
entry, `biome lint positive.js negative.js`, exit 0:

```text
Checked 2 files in 3ms. No fixes applied.
```

No built-in rule reports on either fixture, which is the coverage claim the parity row makes.

## Suite cross-check

- `node --test test/rules/no-same-argument-assert.test.js`: 4 tests, 4 pass, exit 0.
- `npm test`: 98 tests, 98 pass, 0 fail, exit 0.
- `node test/fixture-gate.mjs`: 38 files checked, 0 failures, exit 0. This rule's pair reads
  `no-same-argument-assert/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok` and
  `no-same-argument-assert/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok`.
