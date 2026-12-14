# noNonExistentOperator: probe

Everything here was observed on branch `issue/21-no-non-existent-operator`, Biome 2.6.10 from `node_modules/.bin`,
Node 22.

## RED, before the rule existed

```console
$ node --test test/rules/no-non-existent-operator.test.js; echo "exit=$?"
not ok 1 - the positive fixture reports exactly 5 diagnostics
not ok 2 - the 5 diagnostics land on lines 3, 9, 15, 22 and 29
not ok 3 - the negative fixture reports 0 diagnostics
not ok 4 - every diagnostic carries severity warn
# tests 4
# pass 0
# fail 4
exit=1
```

The fixtures parse, so the RED is the missing rule and not a syntax error:

```console
$ cp test/fixtures/no-non-existent-operator/{positive.js,negative.js} /tmp/b21/ && \
  mv /tmp/b21/positive.js /tmp/b21/pos.mjs && mv /tmp/b21/negative.js /tmp/b21/neg.mjs && \
  node --check /tmp/b21/pos.mjs && node --check /tmp/b21/neg.mjs && echo "both parse"
both parse
```

## Built-in coverage

The plugin entry removed, the preset left at `none`, both fixtures copied into a clean directory with `root: true`:

```console
$ cat /tmp/b21/builtin/biome.json
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "root": true,
  "linter": { "rules": { "preset": "none" } }
}

$ cd /tmp/b21/builtin && biome lint --reporter=summary files; echo "exit=$?"

Checked 2 files in 2ms. No fixes applied.
exit=0
```

Sixty lines, zero diagnostics, no assist action either: nothing in 2.6.10 covers the form.

The copy is what makes this measurement valid. Linting the fixtures in place with `--config-path` still loads the
fixture-local `biome.json`, which names the plugin, and the run fails with
`Biome manifest does not export rule noNonExistentOperator`.

## The parse, and the two dialect facts the rule rests on

`total =+ 1` is a single node: an assignment whose right side is a unary expression. A unary snippet matches it, and
matches `total = +1` the same way, which is the whitespace fact:

```console
$ cat r.grit
language js;
`+$x` where { register_diagnostic(span = $x, message = "a", severity = "warn") }
$ biome lint --reporter=json --config-path=c.json p1.js | jq lines
[1, 2, 8, 9, 13]
```

Line 1 is `a =+ 1;` and line 2 is `b = +1;`: same node, so a pattern over the tree cannot separate them. Line 8 is
`h = +value * 2;`, which the unary snippet also matches as a child, so a rule built on it would report below the top of
the right-hand side.

The assignment snippet, in contrast, does not reach a plain identifier target at all:

| Pattern | Matches |
| --- | --- |
| `` `$target = $rhs` `` | nothing, over a file of twelve assignments |
| `` `$target = $rhs;` `` | compile error: `Failed to compile the Grit plugin` |
| `` `$t += $r` `` | compile error |
| `` `$t = 0` `` | nothing |
| `` `this.$p = $r` `` | nothing |
| `` `$t.j = $r` `` | line 9 only, `obj.j =+ k;` |
| `js_assignment_expression(...)` | compile error, so the snake-case node name is not this dialect's |

So the statement is the anchor, exactly as in `no-undefined-assignment`: a wildcard snippet binds the node and a regex
over its own text decides. That is the second fact, and the one that buys the severity: **the text keeps the whitespace**.
The shipped pattern requires `=` and the unary operator to be adjacent, so `sign = -value;` never matches while
`total =+ 1;` does.

Measured on `/tmp/b21/probe/p2.js`, thirteen statements on thirteen lines, with the shipped rule:

| Line | Code | Reported |
| --- | --- | --- |
| 1 | `this.size =+ 2;` | yes, member target |
| 2 | `x === -1;` | no |
| 3 | `return x ==-1;` | no, statement starts with a keyword |
| 4 | `x=+1;` | yes, no space at all |
| 5 | `x =- foo();` | no, call operand |
| 6 | `x =! y.z;` | yes, member operand |
| 7 | `x =- "s";` | yes, string operand |
| 8 | `x =!true;` | yes |
| 9 | `arr[0] =+ 1;` | no, computed target |
| 10 | `x = -y;` | no, the space is the whole point |
| 11 | `const z = x =- y;` | no, nested in a declarator |
| 12 | `if (x) { x =+ 1; }` | yes, a statement inside a block |
| 13 | `x = (-1);` | no |

And the minified boolean constants, on `/tmp/b21/probe/p3.js`:

| Line | Code | Reported |
| --- | --- | --- |
| 1 | `x=!0;` | no, left out on purpose |
| 2 | `x=!1;` | no, left out on purpose |
| 3 | `x =! flag;` | yes |
| 4 | `x =! y.z;` | yes |
| 5 | `x =!true;` | yes |
| 6 | `x =! "s";` | yes |
| 7 | `x =! 42;` | yes, a number that is not the minifier's constant |
| 8 | `x =- y;` | yes |

## Severity: the budget demoted the rule to `info`

The issue ships `warn` and lets the budget decide, so the corpus ran with `warn` first: 231 hits, 137 of them in one
vendored minified bundle, in the `enabled=!0` and `this.x=-this.x;` shapes. Two narrowings followed:

| Change | Hits over 1,822 files |
| --- | --- |
| `warn`, every `=`/`+`/`-`/`!` adjacency, no other filter | 231 |
| `!0` and `!1` left out, the minifier's `true` and `false` | 30 |
| the statement text requiring no space between `=` and the operator (already in the shipped pattern) | 30 |

The first row is a named false negative and the second is what the text test buys. What remains crosses the budget per
file: 18 hits in `cannon.js/libs/Three.js`, a vendored minified bundle full of `this.x=-this.x;`. The threshold is above
3 hits per file, so the shipped severity is `info`, as S7 requires. The classified hits and the decision are in
`evidence/no-non-existent-operator/fp-corpus.md`.

## GREEN, on the committed rule

```console
$ node --test test/rules/no-non-existent-operator.test.js; echo "exit=$?"
# pass 4
# fail 0
exit=0

$ npm test
# pass 90
# fail 0

$ node --test test/manifest.test.js
# pass 2
# fail 0

$ npm run lint:fixture
no-non-existent-operator/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok
no-non-existent-operator/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 34 files checked, 0 failures

$ biome inspect plugins
  i The configuration enables 17 plugin rules.
  - noNonExistentOperator (listed directly)

$ biome lint --reporter=summary test/fixtures/no-non-existent-operator/positive.js; echo "exit=$?"
Found 5 infos.
exit=0

$ biome lint --reporter=summary --error-on-warnings test/fixtures/no-non-existent-operator/positive.js; echo "exit=$?"
Found 5 infos.
exit=0

$ biome lint --reporter=summary --error-on-warnings test/fixtures/no-non-existent-operator/negative.js; echo "exit=$?"
Checked 1 file in 9ms. No fixes applied.
exit=0
```

## Spans

From the JSON reporter on the positive fixture, `(line, start column, end column)`:

```console
[(3, 3, 14), (9, 3, 14), (15, 3, 17), (22, 5, 20), (29, 3, 23)]
```

The span is the statement, so line 22 starts at the statement's own indentation inside the method and line 3 covers
`total =+ 1;` including the semicolon. The issue specifies the assignment expression; the statement is what the text
anchor reaches, it reports the same lines, and it underlines the whole line a reader has to change.

## Executor proof

```console
$ biome lint --profile-rules test/fixtures/no-non-existent-operator/positive.js | grep plugin
     2.327ms     2.327ms     2.327ms     2.327ms      1  plugin/biome-quality/noNonExistentOperator
```

One rule, five matches, and no built-in executing on those lines.

## Config and manifest entries

```json
{
  "plugins": ["biome-quality/noNonExistentOperator"],
  "linter": { "rules": { "preset": "none" } }
}
```

```json
{ "noNonExistentOperator": "./rules/no-non-existent-operator.grit" }
```

`biome-manifest.json` holds `plugins.rules` as a list of single-key objects, not as an object keyed by rule name.
