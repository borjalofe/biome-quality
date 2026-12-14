# noObjectAsDefaultParameter: probe

Evidence for S2, S3, S4 and the S9 RED unit. Every command ran from the package root with
`@biomejs/biome` 2.6.10, the version pinned in `devDependencies`.

## Parity row

`plan/parity-table.tsv` row 978, columns quoted as recorded:

```
unicorn/no-object-as-default-parameter	Disallow the use of objects as default parameters.	gap	none (closest: noReactObjectTypeAsDefaultProp)	problem
```

Verdict `gap`, so no Biome lint rule and no assist action carries the concept. The next section checks that verdict
instead of trusting it.

## Built-in coverage: nothing reports on either fixture

Config used, at `/tmp/b17/probe/builtin-cfg/biome.json`, a plain recommended preset with no plugins:

```json
{
  "$schema": "/home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/configuration_schema.json",
  "root": true,
  "linter": { "rules": { "preset": "recommended" } }
}
```

```
$ node node_modules/@biomejs/biome/bin/biome lint --config-path=/tmp/b17/probe/builtin-cfg test/fixtures/no-object-as-default-parameter/positive.js
Checked 1 file in 5ms. No fixes applied.
exit 0, 0 diagnostics

$ node node_modules/@biomejs/biome/bin/biome lint --config-path=/tmp/b17/probe/builtin-cfg test/fixtures/no-object-as-default-parameter/negative.js
Checked 1 file in 5ms. No fixes applied.
exit 0, 0 diagnostics
```

The recommended preset reports nothing on the five positive shapes and nothing on the six negative shapes.

## Closest candidate: `noReactObjectTypeAsDefaultProp`

`node_modules/@biomejs/biome/configuration_schema.json` records it as `lint/nursery/noReactObjectTypeAsDefaultProp`,
default severity `error`, introduced in 2.5.15, described as "Disallow array, object, and function values as default
props in React components". It is part of the React domain, so Biome enables it only when `react@>=16.0.0` is detected
in the project, and it inspects a component's props type rather than a parameter default. Forcing it on through
`"nursery": { "noReactObjectTypeAsDefaultProp": "error" }` on the positive fixture still reports 0 diagnostics, because
the fixture is plain JavaScript with no React component and no JSX.

## Rule profiling on the positive fixture

```
$ node node_modules/@biomejs/biome/bin/biome lint --config-path=/tmp/b17/probe/builtin-cfg --profile-rules test/fixtures/no-object-as-default-parameter/positive.js
```

80 lines of profile rows. The four whose id matches `param|default|object|react`, quoted with the timing columns
omitted because they carry a non-ASCII unit (`id` and call count kept, in the order the reporter prints them):

```
  6  suspicious/noDuplicateParameters
 11  correctness/noUnusedFunctionParameters
  5  suspicious/noDuplicateObjectKeys
  1  correctness/noGlobalObjectCalls
```

None of them is about a parameter default: the first two are about the parameter *list*, the third about duplicate keys
inside an object literal, the fourth about calling a global as a function.

## GritQL dialect probe

Each line is a finding from `/tmp/b17/probe/rule`, a scratch directory holding the same `@biomejs/biome` binary, a
`biome.json` with `plugins: ["./probe.grit"]` and `preset: none`, and a 15-shape file of parameter defaults.

- `function $n($p = $lit) { $b }` matches nothing. A default cannot be written as a function snippet, so the S9 plan of
  "one parameter pattern per literal kind (object, array, destructured fallback)" cannot be built from a function
  pattern.
- `class $c { $m($params) { $b } }` and `$o = { $m($params) { $b } }` match nothing, while the same snippets with a
  literal method name (`class $c { reset($params) { $b } }`, `$o = { run($params) { $b } }`) do match. A method pattern
  cannot carry a metavariable name, so methods are unreachable from a method snippet.
- `$params` as a bare metavariable, constrained by a text regex, binds every formal parameter list in the file,
  including class methods, object methods and arrow parameters.
- Text regex constraints are full-match: an unanchored prefix constraint matches nothing.
- Regex capture groups are rejected with `probe errored: regex pattern matched 1 variables, but expected 0`; `(?:...)` is
  accepted.
- `$params <: contains {} as $lit` binds nothing when `$params` came from a metavariable pattern, while
  `$params <: contains $lit` plus a regex constraint on `$lit` binds one literal and yields its exact span.
- A first draft matched a whole call with an arrow callback: `=` in `=>` satisfied the assignment position and the arrow
  body satisfied the object-literal position. On an 84,424-line corpus that produced 242 hits with spans crossing
  hundreds of lines and up to 49 hits in one file. Excluding `=>` from both the prefix and the post-separator text
  removed the class; see L2 and L3 in `odd/tasks/no-object-as-default-parameter.md`.

## Chosen shape

Two branches under one `or`, each anchored on the bare `$params` metavariable:

```
$params <: r"^\((?:[^()=]|=[^=>])*=[^=<>()]*\)$"        (empty literal default)
$params <: r"^\((?:[^(){}=]|=[^=>])*=[^=<>{}()]*\{[\s\S]*\)$"   (non-empty object literal default)
```

`or` stops at the first matching branch, so an empty literal reports once and the empty branch keeps the destructured
case S2 names spanning the `{}` fallback instead of the destructuring pattern.

## RED run

The rule file does not exist yet, so `lintFixture` resolves the plugin from the manifest, which has no
`noObjectAsDefaultParameter` entry:

```
$ node --test test/rules/no-object-as-default-parameter.test.js
not ok 1 - the positive fixture reports exactly 5 diagnostics
not ok 2 - the 5 diagnostics land on lines 2, 8, 15, 21 and 26
not ok 3 - the negative fixture reports 0 diagnostics
not ok 4 - every reported diagnostic carries severity warn
1..4
# tests 4
# pass 0
# fail 4
```

`# pass 0` with the positive fixture yielding 0 diagnostics where 5 are expected, which is the RED state S9 requires.

## Probe outputs that land later

The four acceptance exit codes, the `biome inspect plugins` line and the `--error-on-warnings` spans are measured once
the rule exists; they are appended to this file in the GREEN unit and repeated in the acceptance battery.

## GREEN run

The rule now exists at `rules/no-object-as-default-parameter.grit`, with the manifest entry
`{"noObjectAsDefaultParameter": "./rules/no-object-as-default-parameter.grit"}` and the matching
`biome-quality/noObjectAsDefaultParameter` plugin line in the package `biome.json`.

```
$ node --test test/rules/no-object-as-default-parameter.test.js
ok 1 - the positive fixture reports exactly 5 diagnostics
ok 2 - the 5 diagnostics land on lines 2, 8, 15, 21 and 26
ok 3 - the negative fixture reports 0 diagnostics
ok 4 - every reported diagnostic carries severity warn
# tests 4
# pass 4
# fail 0

$ npm test
# tests 74
# pass 74
# fail 0

$ npm run lint:fixture
fixture gate: 26 files checked, 0 failures

$ node node_modules/@biomejs/biome/bin/biome inspect plugins
  - noObjectAsDefaultParameter (listed directly)
```

## Acceptance runs (JSON reporter for spans, human reporter for exit codes)

```
$ node node_modules/@biomejs/biome/bin/biome lint --reporter=json test/fixtures/no-object-as-default-parameter/positive.js
exit 0, 5 diagnostics, all severity "warning", category "plugin":
  2:37-39   8:33-35   15:17-19   21:37-39   26:49-51
```

The four exit codes, from `biome lint` with the package `biome.json` in effect:

| Command | Exit | Diagnostics |
| --- | --- | --- |
| `biome lint --error-on-warnings .../positive.js` | 1 | 5, `Found 5 warnings.` |
| `biome lint .../positive.js` | 0 | 5 |
| `biome lint --error-on-warnings .../negative.js` | 0 | 0 |
| `biome lint .../negative.js` | 0 | 0 |

## Shape tightening after the corpus measurement

The first shape read the parameter list from its text alone. Two shapes that are not parameter lists satisfied that
reading, and both were measured on the corpus before the rule was closed.

1. A call whose first argument holds an `=` inside a string, `fetch("/x?page=1", { a: 1 })`, matched: the argument
   list starts with `(`, and the `=` inside the string stood in for the assignment separator. The final rule matches a
   string literal whole, in all three quote forms, so the `=` inside it is consumed before the separator is reached.
   `\x22`, `\x27` and `\x60` are used instead of quote characters because an unescaped quote closes the GritQL string
   and the plugin stops compiling.
2. A parenthesized assignment expression, `(this.cache = {})`, `b || (b = [])`, matched: it starts with `(`, holds a
   top-level `=` and ends with a literal. The final rule allows a dot only as part of a rest element, `...rest`, so a
   member assignment cannot pass while `({ label = "x", ...rest } = {})` still does.

Measured effect, in hits over the 1,822 files and 376,380 lines of the corpus: 416 before the first tightening, 378
after it, 263 after both. The declared five repositories went from 14 hits to 10, and every remaining hit there is a
real parameter default.

Spans and counts on the probe shapes are unchanged by both tightenings: `positive.js` 5 hits at 2:37, 8:33, 15:17,
21:37 and 26:49, `negative.js` 0, the edge fixture 6, the extra shapes 4, the arrow-callback probe 1.
