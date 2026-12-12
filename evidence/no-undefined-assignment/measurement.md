# noUndefinedAssignment: built-in coverage and dialect probe

Issue #11 asked for a rule that reports an assignment of `undefined` to a binding, and its `## The overlap with the
built-in rule` section made the first work unit a measurement: run Biome 2.6.10 over the issue's own positive fixture
with library defaults enabled, and move every span the built-in preset already reports out of scope. This document is
that measurement, plus the GritQL probe that decided which shape the rule can be built on.

Biome `2.6.10`, Node `v22.23.2`. Scratch directory `/tmp/b11/fx`, never inside the repository, holding only fixtures
and a configuration file.

## The issue's fixture under the default preset

`/tmp/b11/fx/positive.js` is the file the issue quotes, byte for byte:

```js
// test/fixtures/no-undefined-assignment/positive.js
let cache = undefined;
var timer = undefined;

function reset() {
  cache = undefined;
}

const a = 1, b = undefined;
```

Configuration `/tmp/b11/fx/biome.json` is `{ "root": true }`, so the library defaults apply and no plugin is loaded:

```console
$ node node_modules/@biomejs/biome/bin/biome lint --reporter=json positive.js
```

| Line | Shape                                         | Diagnostic                                                             |
| ---- | --------------------------------------------- | ---------------------------------------------------------------------- |
| 2    | `let cache = undefined;`                      | `lint/complexity/noUselessUndefinedInitialization`, info, 2:11 to 2:22 |
| 3    | `var timer = undefined;`                      | `lint/complexity/noUselessUndefinedInitialization`, info, 3:11 to 3:22 |
| 6    | `cache = undefined;`                          | none                                                                   |
| 9    | `const a = 1, b = undefined;`                 | none                                                                   |

The rule uses the exact wording of the built-in for reference: `It's not necessary to initialize cache to undefined.`
Severity is `info`, the same severity this package ships at.

## Exported bindings change the picture, and not in the rule's favour

The issue's fixture has no exports, which is why the built-in fires on lines 2 and 3. A second fixture,
`/tmp/b11/fx/matrix.js`, holds fifteen shapes and exports every binding at the end. Under the default preset it reports
**no** `noUselessUndefinedInitialization` diagnostic at all: the rule goes silent when the binding is exported, because
removing the initializer would change the exported shape in a way it cannot verify.

`lint/complexity/noUselessUndefined` is the sibling rule, and it is not in the preset. Enabled by hand at `warn`
(`/tmp/b11/fx/biome-nuu.json`) over the same fifteen shapes:

| Line | Shape                                  | `noUselessUndefined` |
| ---- | -------------------------------------- | -------------------- |
| 1    | `let a = undefined;`                   | 1:9 to 1:18          |
| 2    | `var b = undefined;`                   | 2:9 to 2:18          |
| 3    | `const c = undefined;`                 | none                 |
| 4    | `let d = undefined, e = undefined;`    | 4:9 to 4:18, 4:24 to 4:33 |
| 5    | `const f = 1, g = undefined;`          | none                 |
| 6    | `let h;`                               | none                 |
| 7    | `h = undefined;`                       | none                 |
| 8    | `let i = 1;`                           | none                 |
| 9    | `i = undefined;`                       | none                 |
| 10   | `let j = 1;`                           | none                 |
| 11   | `j \|\|= undefined;`                   | none                 |
| 12   | `let k = null;`                        | none                 |
| 13   | `let l = void 0;`                      | none                 |
| 14   | `function m(p = undefined) { return p; }` | 14:16 to 14:25     |
| 15   | `function n() { return undefined; }`   | 15:23 to 15:32       |

Two conclusions carry into the rule. The residue no built-in reports is lines 3, 5, 7, 9 and 11, which is exactly the
`const` declarator, the plain reassignment and the logical assignment. The sibling rule also reports two shapes the
issue puts out of scope, lines 14 and 15, so it is not a substitute even where it overlaps.

## Decision recorded in the issue

Lines 2 and 3 of the issue's fixture, the `let` and `var` declarator initializers, leave the fixture and move to
`## Out of scope` with the table above as the reason: reporting them would put a second diagnostic on a statement the
tool already flags. The rule keeps the remaining three shapes, at `info`, and the deviation is posted as a comment on
issue #11.

The `const` case deserves its own sentence, because the built-in's argument does not transfer. `noUselessUndefinedInitialization`
is right that `let x = undefined;` can become `let x;`. A `const` cannot drop its initializer, so the statement is not
redundant in the same way; what the rule reports there is the convention, which is the defect the issue describes.

## GritQL probe

Nine shapes were compiled against Biome 2.6.10 in `/tmp/b11/probe`, over `/tmp/b11/probe/cases.js`:

```js
1  let a = undefined;            6  obj.x = undefined;
2  const c = undefined;          7  arr[0] = undefined;
3  const f = 1, g = undefined;   8  let j = 1;
4  let h;                        9  j ||= undefined;
5  h = undefined;               10  const { p = undefined } = obj;
```

| Probe | Pattern                                                                 | Outcome                                        |
| ----- | ----------------------------------------------------------------------- | ---------------------------------------------- |
| r1    | `` `$target = undefined` `` plus a statement-text regex                 | 3 hits: 1:5, 2:7, 3:14, all declarator initializers |
| r2    | `` `const $name = undefined` ``                                          | 1 hit, single-declarator `const` only          |
| r3    | `$statement` plus `^\s*const[^\n]*=\s*undefined\s*;?$`                   | 4 hits, two of them duplicate spans            |
| r4    | `` `$target = undefined;` ``, semicolon inside the snippet              | compile failure: `Failed to compile the Grit plugin` |
| r5a   | `variable_declarator() as $decl`                                        | compile failure                                |
| r5b   | `js"variable_declarator"`                                               | no hits                                        |
| r8    | `$statement` plus `^\s*const[^\n]*=\s*undefined\s*;$`                    | 2 hits: line 2 at 2:1, line 3 at 3:1           |
| r9    | `$statement` plus `^\s*[A-Za-z_$][A-Za-z0-9_$]*\s*=\s*undefined\s*;$`    | 1 hit: 5:1 to 5:15, the reassignment only      |
| r10   | `$statement` plus `^\s*[A-Za-z_$][A-Za-z0-9_$]*\s*(?:\|\||&&|\?\?)=\s*undefined\s*;$` | 1 hit: 9:1 to 9:17, the logical assignment only |

Four rules follow, and all four are in the shipped file:

- The snippet `$target = undefined` binds the declarator, not the assignment statement, so a rule built on it duplicates
  the built-in on lines 2 and 3 of the issue's fixture. The statement text is the anchor.
- A snippet cannot carry a trailing semicolon; the semicolon belongs inside the regex.
- An optional semicolon in the regex yields two diagnostics for one statement. The semicolon is required.
- The logical assignment needs its own alternative with a non-capturing group, because a capturing group breaks the
  dialect.

## Behaviour the shipped rule measures

Run with `/tmp/b11/fx/biome-plugin.json`, `{ "root": true, "plugins": ["<rule path>"], "linter": { "rules": { "preset": "none" } } }`:

| Shape                                    | Reported | Note                                        |
| ---------------------------------------- | -------- | ------------------------------------------- |
| `cache = undefined;`                     | yes      | 6:1 to 6:15                                 |
| `const a = 1, b = undefined;`            | yes      | the whole statement                         |
| `const typed: string \| undefined = undefined;` | yes | TypeScript, 1:1 to 1:45                |
| `a ??= undefined;`                       | yes      | 2:1 to 2:17                                 |
| `b &&= undefined;`                       | yes      | 4:1 to 4:17                                 |
| `cache = undefined`, no semicolon        | no       | known false negative                        |
| `other = undefined as unknown;`          | no       | the initializer continues past `undefined`  |
| `let cache = undefined;`                 | no       | the built-in's span                        |
| `obj.x = undefined;`, `arr[0] = undefined;` | no    | different statement family, out of scope    |
| `const { p = undefined } = obj;`         | no       | destructuring default, out of scope         |

The rule reports and never rewrites. No assist is involved, and `--write` leaves every fixture byte-identical.
