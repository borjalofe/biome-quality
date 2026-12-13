# False positives: `noDuplicateLogicalOperands`

The rule `rules/no-duplicate-logical-operands.grit` reports 0 hits over the five declared repositories, 127 counted files
and 37,513 counted lines, so the declared false-positive count is 0 and both volume budgets hold with the whole margin:
0 hits in a single file against a limit of 3, and 0 hits per 1,000 lines against a limit of 5.

The sixteen supplementary repositories report 0 hits as well, over 1,695 counted files and 338,867 counted lines. Across
all twenty-one repositories plus the package's own source the measurement saw 376,380 lines of JavaScript and TypeScript
and produced no diagnostic.

- Rule: `rules/no-duplicate-logical-operands.grit`
- Config: `/tmp/b15/fp/cfg/biome.json`
- Invocation: `node /home/borjalofe/Pro/mygit/biome-quality/node_modules/@biomejs/biome/bin/biome lint --reporter=json --config-path=/tmp/b15/fp/cfg/biome.json <counted files>`, run from each repository root
- Biome version: 2.6.10
- Driver: `/tmp/b15/fp/measure.py`, raw records `/tmp/b15/fp/rows.json`

The config is the only Biome config in play. It sets `root: true`, loads the rule by absolute path, and turns every
non-plugin rule off, so a diagnostic with `category: "plugin"` is a hit and nothing else is:

```json
{
  "root": true,
  "plugins": ["/home/borjalofe/Pro/mygit/biome-quality/rules/no-duplicate-logical-operands.grit"],
  "linter": { "rules": { "preset": "none" } }
}
```

## Corpus

The five declared repositories, their kinds and their pinned commits are in [`evidence/corpus.md`](../corpus.md). The
pins used here: `ofetch` `d61b2fc`, `http-server` `af0ac3e`, `DOMPurify` `64db587`, `supertest` `aff97e7`, `debug`
`6b2c5fb`. The supplementary sixteen are the ones `evidence/param-names/fp-corpus.md` already measured, at the same
clones, and are reported here as extra volume rather than as a second budget.

## Method

Each repository was cloned into `/tmp/b12/fp/corpus/<name>` and linted from its own root with the invocation above.
Counted files carry the extensions `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx` and sit outside
`node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `vendor` and `out`. The counted file list is passed to
Biome as arguments, so the exclusion applies to the hits and to the denominator at once. Lines are `bytes.splitlines()`
per file, so a trailing newline does not add an empty line to the denominator. Hits per 1,000 lines divide the hit count
by the counted lines of the same scope.

The harness was checked before it was trusted: the same config over the package's own source reports 5 hits, all of them
in `test/fixtures/no-duplicate-logical-operands/positive.js` and all of them on the intended lines, so a zero on a
repository is a zero the rule produced, not a plugin that failed to load. Biome resolves diagnostic paths against the
directory of the config file, so the raw records carry a `../../` prefix; the tables below drop it. Parse errors were
recorded separately (`http-server` 1, `supertest` 5, `jasmine-node` 4, `madge` 18, `snap.svg` 3) and are not hits.

## Results

| Repository | Kind | Files | Lines | Hits | Max per file | Hits per 1,000 lines |
| --- | --- | --- | --- | --- | --- | --- |
| `ofetch` | TypeScript ESM library | 19 | 1,461 | 0 | 0 | 0.00 |
| `http-server` | Node CLI | 52 | 3,937 | 0 | 0 | 0.00 |
| `DOMPurify` | browser utility | 38 | 26,471 | 0 | 0 | 0.00 |
| `supertest` | test-heavy project | 11 | 4,570 | 0 | 0 | 0.00 |
| `debug` | CommonJS-era project | 7 | 1,074 | 0 | 0 | 0.00 |
| declared total | | 127 | 37,513 | 0 | 0 | 0.00 |
| sixteen supplementary | mixed | 1,695 | 338,867 | 0 | 0 | 0.00 |

The package's own source is the sixth declared row: 51 files and 1,594 lines with 5 hits, every one of them in its own
positive fixture. That file is the rule's test input, not a false positive, so the verdict counts 0 false positives over
50 files. The 5 hits per file the fixture produces exceed the per-file preference of 3, and the remedy the budget names
for that case does not apply: the file exists to be reported on.

## Hand classification

The budget asks for ten hand-classified hits. There are none to classify, on either the declared corpus or the
supplementary one, so the table records the absence rather than substituting invented rows:

| Hits | Classification | Evidence |
| --- | --- | --- |
| 0 | none, so nothing to classify | `rows.json` holds no plugin record for any of the twenty-one repositories |

Zero is the expected result for this concept. A duplicated operand is a literal mistake, not a house style: a codebase
that keeps one in a released library keeps a dead branch, and the corpus is five working libraries.

## The declared false-positive classes

The classes in the rule page are real, and the rule reports them; they simply do not occur in the corpus. A three-case
probe under the same config, `/tmp/b15/fp/classes/classes.js`, reports lines 3, 8 and 13:

```js
// Class 1: a getter whose second read returns a different value.
export function isFresh(clock) {
  return clock.now && clock.now;
}

// Class 2: a proxy or a trap where the second read is the point.
export function audit(store) {
  return store.value || store.value;
}

// Class 3: generated source where a duplicated guard is later removed.
export function generated(entry) {
  return entry.ok && entry.ok;
}
```

All three are syntactically the shape the rule targets, and a GritQL plugin receives no type checker, so no pattern can
separate a plain property from a getter or a proxy trap. A project that reads a clock, a counter or a proxied store this
way sees a diagnostic it should ignore, which is why the severity stays `warn` and not `error`.

## Verdict

The budget holds with the whole margin: 0 hits per file against 3, and 0.00 hits per 1,000 lines against 5. The rule
stays where the issue put it, `warn`, and no severity change is posted.
