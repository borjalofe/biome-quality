# noUndefinedAssignment

Parity: `sonarjs/no-undefined-assignment`. Severity: `info`. Manifest key: `noUndefinedAssignment`.

## What it reports

Three statement shapes, one diagnostic each:

- a plain assignment of the identifier `undefined` to a binding that already exists: `cache = undefined;`
- a `const` declaration whose last declarator initialises to `undefined`: `const x = undefined;`,
  `const a = 1, b = undefined;`
- a logical assignment whose right-hand side is `undefined`: `x ||= undefined;`, `x &&= undefined;`,
  `x ??= undefined;`

`undefined` as an explicit value is a second way to say "empty" next to `null`, an absent property and an omitted
initializer. A reader has to decide which convention a given binding follows, and the assignment hides that the binding
was never given a value at all. In the common case the statement is noise; in the uncommon case it overwrites a value
with an absence that no later branch can tell apart from "never set".

## What it does not report, and why

The rule is narrower than the concept, by measurement rather than by taste.

`lint/complexity/noUselessUndefinedInitialization` ships in Biome's default preset and reports the `let` and `var`
declarator initializers itself, at the initializer span. A plugin that reported them too would put two diagnostics on one
statement, which teaches a reader to ignore both. `lint/complexity/noUselessUndefined` covers the same forms, including
exported bindings, once a project enables it.

Neither built-in reports the reassignment form, the `const` declarator or the logical assignment, and that residue is
what this rule exists for. `x ||= undefined;` is the third shape for the same reason as the other two: no built-in sees
it. The measurement, with the invocations and the exact spans, is in
[`evidence/no-undefined-assignment/measurement.md`](../../evidence/no-undefined-assignment/measurement.md), and the
false-positive budget that fixed this scope in
[`evidence/no-undefined-assignment/fp-corpus.md`](../../evidence/no-undefined-assignment/fp-corpus.md).

| Form                                             | This rule | `noUselessUndefinedInitialization` |
| ------------------------------------------------ | --------- | ---------------------------------- |
| `cache = undefined;`                             | yes       | no                                 |
| `const x = undefined;`                           | yes       | no, a `const` cannot drop the `=`  |
| `const a = 1, b = undefined;`                    | yes       | no                                 |
| `state \|\|= undefined;`, `state ??= undefined;` | yes      | no                                 |
| `let cache = undefined;`                         | no        | yes                                |
| `var timer = undefined;`                         | no        | yes                                |
| `let empty;`                                     | no        | no, nothing is assigned            |
| `let value = null;`                              | no        | no                                 |
| `let other = void 0;`                            | no        | no                                 |
| `obj.x = undefined;`, `arr[0] = undefined;`      | no        | no                                 |
| `const { p = undefined } = config;`              | no        | no                                 |
| `if (x === undefined) {}`, `return undefined;`   | no        | no                                 |
| `const enabled = a !== undefined;`              | no        | no                                 |
| `function f(name = undefined) {}`                | no        | no                                 |

## Why it is `info`

The program behaves as the author intended, so there is no correctness argument that survives review. A project may
reset a variable to `undefined` on purpose before a guard, and that is the class of false positive the rule expects. It
flags a convention, not a fault, so it cannot ship at `warn`; `info` is the floor.

## Before and after

```js
let cache = 1;

function reset() {
  cache = undefined;
}
```

Either omit the assignment when the binding really is empty, or state the value the binding is meant to hold:

```js
let cache = null;

function reset() {
  cache = null;
}
```

```js
const a = 1, b = undefined;
```

becomes an omitted binding or a stated one:

```js
const a = 1;
const b = null;
```

The rule reports and never rewrites: both directions change the meaning of the code, and neither is mechanical.

## Configuration

```json
{
  "plugins": ["biome-quality/noUndefinedAssignment"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

No options. Severity lives in the rule file, so a project that already enforces an explicit-empty convention can add the
entry without touching it.

## Known false positives

- A deliberate reset to `undefined` in a state machine or a cache, where the absence is meant to be explicit and later
  guards test for it.
- A `const` binding declared as `undefined` on purpose before a later branch replaces the object holding it.
- On a line that holds multi-byte characters before the match, the reported columns can land on the wrong bytes, so the
  diagnostic points at text that is not a statement. The cause is the column mapping, not the pattern: on one line with
  two U+2192 characters inside a string literal and then `x = undefined;`, the statement starts at byte column 16 and
  Biome reports columns 12-26, a shift equal to the extra bytes those characters carry. The same statement on its own
  line, or preceded by ASCII, reports correctly, and a rule cannot correct the columns it is handed.

## Known false negatives

- A chained assignment: `a = b = undefined;`.
- A statement broken across lines: `cache =\n  undefined;`.
- A `const` whose initializer continues past `undefined`, such as the TypeScript `const x = undefined as unknown;`.
- A local or imported binding named `undefined`, which shadows the global and which a pattern cannot distinguish from
  it.

## Out of scope

- `let x;`, which assigns nothing.
- `null`, a different and stated convention.
- `void 0`, a legacy idiom whose rewrite is a style decision.
- `return undefined;`, an arrow body returning `undefined`, `yield undefined`.
- Default parameters and destructuring defaults.
- Property and index assignments (`obj.x = undefined`, `arr[0] = undefined`), a different statement family whose false
  positive surface is `delete` versus an explicit absent key.
- Comparisons, `typeof` checks and `in` tests.
