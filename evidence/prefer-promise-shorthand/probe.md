# Probe: preferPromiseShorthand

Evidence for issue #3. Every transcript below is a command run in this repository on the branch
`issue/3-prefer-promise-shorthand`, with Biome 2.6.10, Node v22.23.2 and npm 10.9.8. Outputs are
trimmed to the lines that carry the result; nothing was reworded.

## Configuration in use

The repository's `biome.json` enables both plugin rules, so the new rule resolves next to the
existing one:

```json
  "plugins": [
    "biome-quality/noEqualsInForTermination",
    "biome-quality/preferPromiseShorthand"
  ],
```

The fixture carries its own config, `test/fixtures/prefer-promise-shorthand/biome.json`:

```json
{
	"$schema": "../../../node_modules/@biomejs/biome/configuration_schema.json",
	"root": false,
	"plugins": ["biome-quality/preferPromiseShorthand"],
	"linter": {
		"rules": {
			"preset": "none"
		}
	}
}
```

## 1. RED: the rule file is absent

Work unit 1 commits the fixtures, the focused test and the manifest entry before the rule exists, so
the suite observes the absence rather than a wrong answer.

```
$ node --test test/rules/prefer-promise-shorthand.test.js
not ok 1 - the positive fixture reports exactly 4 diagnostics
not ok 2 - the 4 diagnostics land on lines 3, 8, 15 and 22
not ok 3 - the negative fixture reports 0 diagnostics
not ok 4 - every reported diagnostic carries severity info
# tests 4
# pass 0
# fail 4

$ node --test test/manifest.test.js
not ok 2 - every manifest entry names an existing rule file and documentation page
  error: 'preferPromiseShorthand: missing rule file ./rules/prefer-promise-shorthand.grit'
# tests 2
# pass 1
# fail 1
```

## 2. GREEN: the focused test and the full suite

```
$ node --test test/rules/prefer-promise-shorthand.test.js
# tests 4
# pass 4
# fail 0

$ node --test test/manifest.test.js
# tests 2
# pass 2
# fail 0

$ npm test
# tests 10
# pass 10
# fail 0
```

## 3. The fixture gate

```
$ npm run lint:fixture
> biome-quality@0.1.0 lint:fixture
> node test/fixture-gate.mjs

no-equals-in-for-termination/positive.js: expected exit 1, observed exit 1 (5 diagnostics): ok
no-equals-in-for-termination/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
prefer-promise-shorthand/positive.js: expected exit 1, observed exit 1 (4 diagnostics): ok
prefer-promise-shorthand/negative.js: expected exit 0, observed exit 0 (0 diagnostics): ok
fixture gate: 4 files checked, 0 failures
```

## 4. Exit codes for an `info` rule

The four invocations of the pinned binary, and the exit code each one returned:

```
$ npx biome lint test/fixtures/prefer-promise-shorthand/positive.js    # exit 0
test/fixtures/prefer-promise-shorthand/positive.js:3:10 plugin
test/fixtures/prefer-promise-shorthand/positive.js:8:10 plugin
test/fixtures/prefer-promise-shorthand/positive.js:15:10 plugin
test/fixtures/prefer-promise-shorthand/positive.js:22:10 plugin
Found 4 infos.

$ npx biome lint --error-on-warnings test/fixtures/prefer-promise-shorthand/positive.js    # exit 0
Found 4 infos.

$ npx biome lint test/fixtures/prefer-promise-shorthand/negative.js    # exit 0
$ npx biome lint --error-on-warnings test/fixtures/prefer-promise-shorthand/negative.js    # exit 0
(no diagnostics in either run)
```

`--error-on-warnings` does not promote `info`. That is the point of the severity: the rule reports a
readability rewrite that leaves every awaiting consumer with the same value, so it never fails a
build.

## 5. `npx biome inspect plugins`

```
configuration ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  i The configuration enables 2 plugin rules.
  
  biome-quality
  
  - noEqualsInForTermination (listed directly)
  - preferPromiseShorthand (listed directly)
```

## 6. No built-in Biome rule covers the shape

Linting a copy of the positive fixture with the built-in presets and the plugin disabled reports the
unused parameters, the function expression that could be an arrow and the magic number, and nothing
on the `new Promise` lines 3, 8, 15 and 22:

```
$ biome lint --config-path=<preset recommended> positive.js
p2.js:14:26 lint/correctness/noUnusedFunctionParameters  FIXABLE
p2.js:15:23 lint/correctness/noUnusedFunctionParameters  FIXABLE
p2.js:22:22 lint/complexity/useArrowFunction  FIXABLE
Found 3 warnings.

$ biome lint --config-path=<preset all> positive.js
p2.js:23:13 lint/style/noMagicNumbers
p2.js:14:26 lint/correctness/noUnusedFunctionParameters  FIXABLE
p2.js:15:23 lint/correctness/noUnusedFunctionParameters  FIXABLE
p2.js:22:22 lint/complexity/useArrowFunction  FIXABLE
p2.js:3:43 lint/correctness/noUndeclaredVariables
p2.js:9:13 lint/correctness/noUndeclaredVariables
Found 2 errors.
Found 3 warnings.
Found 1 info.
```

## 7. Dialect probes that fixed the rule's shape

The rule went through four failed shapes before the assertions in
`rules/prefer-promise-shorthand.grit` held. Each row is an observation on this Biome build, and the
comments in the rule file name the same limits:

| Probe | Observation |
| --- | --- |
| A call pattern as the body, `$callee($value)` | Matches zero-, one- and many-argument calls: a single metavariable in argument position is a wildcard over the whole argument list. |
| `$callee()`, `$callee($a, $b)`, `$callee($a, $b, $c)` | Match exactly zero, exactly two and exactly three arguments, which is what lets the rule exclude them by pattern. |
| `$value <: r"[\s\S]+"` | Excludes the no-argument call: without an argument the metavariable stays unbound and the constraint fails. |
| `$params <: contains $callee` | Binds the callee to a node that is also a parameter, so a call to anything else in the executor is not reported. |
| `($params) => { $callee($value); }` | Matches nothing, with or without the trailing semicolon: a call pattern cannot sit inside a block body in this dialect. |
| `($params) => { $statements }` | Matches, but `$statements` is a list node whose text is empty, so no regex can read the body from it. |
| `$executor <: r"^\s*\([^)]*\)\s*=>\s*\{\s*[^;]*;\s*\}\s*$"` | Works, and is what the block branches use: the executor's own text does expose the body. |
| `$executor <: js"arrow_function"` | Matches nothing: a bare tree-sitter node name is not a pattern in this dialect. |

## 8. The rule's own limits, verified

Eight cases in one file, each one a claim the rule's page makes. The rule reported lines 1, 4, 6 and
8 and skipped the rest:

| Line | Case | Reported | Why |
| --- | --- | --- | --- |
| 1 | `new Promise((resolve) => resolve(1, 2, 3, 4, 5))` | yes | Known false positive: the pattern exclusions cover two, three and four arguments. |
| 2 | `new Promise((resolve) => { resolve(one) })` | no | Block body without a trailing semicolon: the single-statement check needs one separator. |
| 3 | `new Promise((resolve) => { resolve(take("a;b")) })` | no | A forwarded value whose own text holds a semicolon reads as a second statement. |
| 4 | `new Promise((resolve = fallback()) => resolve(one))` | yes | The concise form needs no text check, so a parameter default is fine here. |
| 5 | `new Promise((resolve) => ok ? resolve(a) : reject(b))` | no | The body is a conditional, not the forwarding call. |
| 6 | `new Promise((done) => done(one))` | yes | The parameter name is irrelevant. |
| 7 | `new Promise((resolve) => { const v = compute(); resolve(v); })` | no | Two statements. |
| 8 | `new Promise(function (resolve) { resolve(42); })` | yes | Function expression executor. |

The same parameter list in a block body is a false negative of a different kind, because those two
branches read the executor's text:

```
$ cat claims2.js
new Promise((resolve = fallback()) => { resolve(one); });
$ biome lint claims2.js
(0 diagnostics)
```
