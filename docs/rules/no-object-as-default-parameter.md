# noObjectAsDefaultParameter

Reports a parameter whose default value is an object literal or an array literal.

## What it reports

A parameter default that creates a fresh container on every call:

```js
export function configure(options = {}) {
  options.retries = options.retries || 1;
  return options;
}

export const collect = (items = []) => {
  items.push("seen");
  return items;
};

export class Store {
  reset(state = {}) {
    this.state = state;
  }
}

export function wrap({ label = "x", ...rest } = {}) {
  return { label, rest };
}
```

The diagnostic span is the literal, and the reported line is the line where the parameter list sits. It covers a
function declaration, a function expression, an arrow parameter, a class method, an object method, and the fallback
literal of a destructured pattern.

Not detected, by construction:

- a primitive default, `retries = 2` or `label = "x"`;
- `null` and `undefined`, `options = null`, `options = undefined`;
- a call that builds a fresh object, `options = Object.create(null)` or `options = createOptions()`;
- a default that names a binding, `options = DEFAULT_OPTIONS`, which is covered under Out of scope below;
- a literal nested inside a larger expression, `options = { ...base }`;
- a destructured parameter with no fallback, `function f({ a = 1 }) {}`, which cannot run without an argument at all;
- a typed default whose type name holds a dot, `(options: Foo.Bar = {})`, which the text rules out because the same dot
  separates a real parameter list from a member assignment.

## Why the literal is the problem

A parameter default is evaluated on every call, so the literal is a new object each time the argument is omitted. That
has two consequences the signature does not show.

The first is inside the function. Code that assigns into the default, `options.retries = 3`, writes into an object that
nobody else holds, and the write disappears when the call returns. The statement reads like persisted configuration
while being per-call state, which is exactly the case a reader gets wrong.

The second is at the call site. A caller who wants one non-default value writes `configure({ timeout: 5 })`, which
replaces the whole default rather than overriding a key: every other default is gone, and the signature gave no hint
that the two behaviours differ. The remedy for that half is a module-level constant merged with the argument, where the
defaults are visible at the call site.

Both halves have the same root: an object in the parameter list that looks shared and is not.

## Examples

A module-level constant, frozen and merged:

```js
const DEFAULT_OPTIONS = Object.freeze({ retries: 1, timeout: 5 });

export function configure(options) {
  const merged = { ...DEFAULT_OPTIONS, ...options };
  return merged;
}
```

The default is now a single instance whose sharing is visible at the declaration, a caller overrides one key instead of
replacing all of them, and a write into `merged` cannot reach the shared instance.

An array default treated the same way:

```js
const EMPTY = Object.freeze([]);

export function collect(items = EMPTY) {
  return [...items, "seen"];
}
```

If the body needs a writable container, build it explicitly instead of hiding it in the signature:

```js
export function collect(items) {
  const seen = items === undefined ? [] : [...items];
  seen.push("seen");
  return seen;
}
```

For a destructured parameter, keep the fallback out of the signature and check the argument:

```js
export function wrap(input = {}) {
  const { label = "x", ...rest } = input;
  return { label, rest };
}
```

That last shape still holds a literal default, so decide on one of the two intents first: a constant, or no default at
all with the merge in the body.

## Severity

`warn`. The exit-code matrix is the one every rule page in this package uses:

| Invocation | Warning present | Exit code |
| --- | --- | --- |
| `npx biome lint <files>` | yes | 0 |
| `npx biome lint --error-on-warnings <files>` | yes | 1 |
| `npx biome lint --error-on-warnings <files>` | no | 0 |

A `warn` diagnostic reports without failing a build, and `--error-on-warnings` is the switch that turns the dev signal
into a gate. The defect is a correctness problem rather than a style preference: the default is re-created per call, so
a write into it is lost and the object in the signature reads like persisted state.

## Known false positives

- A read-only options record, `function render(node = {})`, where per-call re-creation is exactly what the function
  wants and nothing is written into the object. The hit is real and the code is correct; a GritQL plugin has no type
  checker, so it cannot see that the parameter is only read.
- A callback whose parameter is immediately destructured, `function onEvent({ type } = {})`, where the literal exists
  only to keep the destructuring safe against a missing argument. The same holds for the destructured fallback form the
  rule's own fixtures contain.
- A `Readonly<Options>` parameter in a TypeScript file, where assignment is impossible and the literal is a placeholder
  for a resolved value.
- A parenthesized assignment in old-style code, `(this.cache = {})` or `(leftovers = [])`, whose text has the shape of a
  parameter list. A dot is allowed only as part of a rest element, so a member assignment stays silent, but a plain
  identifier one does not.
- A call argument written as an assignment with a literal, `choose(target = {})`, whose argument list has the same text
  as a parameter list. It is rare, and separating it would need the callee's shape.
- A destructured parameter with a non-empty fallback, `function f({ a } = { a: 1 })`, is not reported: the text before
  the assignment holds the pattern's braces, so the rule cannot tell the fallback literal from the pattern.
- A parameter list that holds two literal defaults, `pair(a = {}, b = [])`, reports once, on the first literal only.
- A literal default placed after a string default in the same list, `function f(a = "x", b = {})`, which the second
  assignment's text already rules out.

The measured corpus, the hand-classified hits and the final severity decision are in
`evidence/no-object-as-default-parameter/fp-corpus.md`.

## Configuration

Add the plugin to the consumer `biome.json`, next to `@biomejs/biome`:

```json
{
  "plugins": ["biome-quality/noObjectAsDefaultParameter"]
}
```

The entry is the manifest key after the package name. Install with `npm i -D biome-quality` and run
`npx biome lint`. The package is tested against `@biomejs/biome` 2.6.10, the version pinned in `devDependencies`; other
2.x versions are untested in this release.

## Evidence

- `test/fixtures/no-object-as-default-parameter/positive.js`, five shapes, and `negative.js`, six shapes that must stay
  silent.
- `test/rules/no-object-as-default-parameter.test.js`, four assertions: 5 diagnostics, their lines, 0 on the negative
  fixture, and severity `warn` on every one.
- `evidence/no-object-as-default-parameter/probe.md`, the built-in coverage check, the rule profiling, the dialect
  findings and the RED run.
- `evidence/no-object-as-default-parameter/fp-corpus.md`, the false-positive budget with the classified hits.

## Related Biome rules

None. Parity row `unicorn/no-object-as-default-parameter` in `plan/parity-table.tsv` has verdict `gap` and records no
Biome rule or assist action that carries the concept. The closest candidate,
`lint/nursery/noReactObjectTypeAsDefaultProp`, inspects a React component's props type and is enabled only in the React
domain, so it never reads a parameter default: forcing it on reports nothing on this rule's fixtures.

## Licensing

The concept comes from the ESLint ecosystem documentation, where the same pattern is described as a source of shared
mutable state. No rule text, message string or implementation is copied; the checks in this package are written against
the GritQL dialect Biome ships.
