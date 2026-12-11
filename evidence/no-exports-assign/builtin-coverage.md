# noExportsAssign: built-in coverage measurement

Issue [#9](https://github.com/borjalofe/biome-quality/issues/9) specified a GritQL rule for `n/no-exports-assign` on the
premise that "Biome 2.6.10 reports nothing at that line". That premise is false: `lint/suspicious/noGlobalAssign` is
part of the default preset in the pinned version and reports every in-scope form. The rule does not ship and issue #9
closes as covered.

## How this was measured

Everything below ran from the package root with the pinned binary (`@biomejs/biome` 2.6.10) against a copy of the
fixture the issue specifies, with a configuration that carries no rule selection at all, which is what a consumer gets
by default:

```console
$ cat biome.json
{ "root": true }
$ node node_modules/@biomejs/biome/bin/biome lint --reporter=json \
    --config-path=<scratch>/biome.json positive.cjs
```

The same command without `--reporter=json` and with `--profile-rules` prints the executed rule set. For the fixture,
`suspicious/noGlobalAssign` appears there with a run count of 3.

## The spec fixture

```js
1  // test/fixtures/no-exports-assign/positive.cjs
2  const fs = require("node:fs");
3
4  exports = module.exports = fs;
5
6  exports.readAll = function readAll(path) {
7    return fs.readFileSync(path, "utf8");
8  };
9
10 function reset() {
11   exports = {};
12 }
13
14 function extension() {
15   exports = module.exports = {};
16   exports.name = "extension";
17 }
```

Reported diagnostics, unfiltered by category:

| Line | Column span | Category | Severity |
| --- | --- | --- | --- |
| 4 | 4:1 to 4:8 | `lint/suspicious/noGlobalAssign` | error |
| 11 | 11:3 to 11:10 | `lint/suspicious/noGlobalAssign` | error |
| 15 | 15:3 to 15:10 | `lint/suspicious/noGlobalAssign` | error |
| 10 | 10:10 to 10:15 | `lint/correctness/noUnusedVariables` | warning |
| 14 | 14:10 to 14:19 | `lint/correctness/noUnusedVariables` | warning |

The three rows the issue asks the rule to report are the three spans the built-in already reports. The difference is
the span width: the built-in underlines the `exports` identifier, the planned rule underlined the statement.

## The other in-scope forms

The compound and mixed forms from the issue's Scope section, plus the targets that must stay silent, in one file:

```js
1  exports += 1;
2  exports -= 1;
3  exports *= 2;
4  exports ||= {};
5  exports &&= {};
6  exports ??= {};
7  exports = {};
8  module.exports += 1;
9  other.exports += 1;
10 exports.foo += 1;
```

`lint/suspicious/noGlobalAssign` reports lines 1 to 7, one diagnostic each, columns 1:1 through 7:1. It reports
neither the member write on `module.exports` (line 8), nor the plain object member named `exports` (line 9), nor the
property write on the live binding (line 10), which matches the issue's own non-detection list.

## Scope resolution, where the built-in is better

The planned GritQL pattern matches the identifier name and cannot resolve scope, so the issue declared a shadowing
binding named `exports` as a known false positive. The built-in does not have that false positive:

```js
1  const local = (exports) => {
2    exports = {};
3    return exports;
4  };
5  function other(exports) {
6    exports += 1;
7  }
8  const holder = { exports: 1 };
9  holder.exports = 2;
```

No `noGlobalAssign` diagnostic is reported. Run against the planned GritQL shape, the same file produced two
diagnostics, on lines 2 and 6, which are the false positives the issue predicted.

## What the GritQL probe found before the decision

Recorded here because it is dialect knowledge rather than rule evidence. Both observations were measured with the
pinned binary against throwaway plugin configurations.

- `` `exports = $value` `` compiles, matches the bare rebind and the chained form once each with a statement span, and
  matches neither `module.exports = fs` nor `api.exports = 2`.
- The compound operators are not expressible as assignment snippets: `` `$left += $right` ``, `` `$left ||= $right` ``,
  `` `$left &&= $right` `` and `` `$left ??= $right` `` all fail to compile the plugin.
- A statement anchor constrained by statement text covers them instead, with two dialect traps: a capturing group in
  the regex makes the engine report `regex pattern matched 1 variables, but expected 0`, so the operator alternation
  must be a non-capturing group; and a bare statement metavariable matches both the expression statement and the
  assignment expression, which reports every compound line twice, so the anchor has to be `` `$expression;` ``.

## Verdict

`plan/parity-table.tsv` row `n/no-exports-assign` read verdict `gap` with evidence `none`. It now reads `covered`,
naming `lint/suspicious/noGlobalAssign`. The failure mode is the one `plan/02-scope.md` already listed under Risks:
"a wrong `gap` verdict ships a rule that duplicates Biome behavior", caught here by the rule's own first work unit.
