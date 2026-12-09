# biome-quality

GritQL plugin rules for Biome 2.x. Each rule implements a lint concept Biome does not ship, under a stable
rule name that consumers enable by package.

- Rules are published through a Biome plugin manifest, so a consumer names `biome-quality/<ruleKey>` and
  never a `.grit` file path.
- `@biomejs/biome` is pinned to `2.6.10`. The GritQL dialect, the manifest schema and the JSON reporter
  shape are version-specific, so a bump is a deliberate change with a fixture re-run, not an automatic
  upgrade. Other 2.x versions are untested in this release.
- There is no build step: the shipped artifact is `biome-manifest.json` plus `rules/`.

## Install

```sh
npm i -D biome-quality @biomejs/biome@2.6.10
```

The package is installed next to `@biomejs/biome`; it has no runtime dependency of its own.

## Enable a rule

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/noEqualsInForTermination"]
}
```

The `plugins` entry is the manifest key after the package name. A consumer keeps whatever preset or rule
set it already has; the fixtures in this repository add `"linter": {"rules": {"preset": "none"}}` next to
the plugin entry so that only the plugin rule reports on them.

Verify that Biome resolved the entry before trusting a clean run:

```sh
npx biome inspect plugins
```

## Rules

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `noEqualsInForTermination` | `sonarjs/no-equals-in-for-termination` | `warn` | Equality in a `for` termination condition whose step can skip the bound, or which is false on entry. |

Per-rule documentation, with the examples, the known bypasses and the licensing note, is in
`docs/rules/<ruleSlug>.md`: `docs/rules/no-equals-in-for-termination.md`.

## Severity and exit codes

Every rule ships at `warn`. The severity is what makes the dev/prod cut work: a warning alone never fails
a build, and a project that runs `--error-on-warnings` in its own CI is the one that fails.

| Command                          | Positive fixture                       | Negative fixture |
| -------------------------------- | -------------------------------------- | ---------------- |
| `biome lint`                     | exit 0, diagnostics printed as warnings | exit 0           |
| `biome lint --error-on-warnings` | exit 1, diagnostics printed as warnings | exit 0           |

`npm run lint:fixture` asserts exactly this matrix for every rule on its fixtures, so a rule that turns
silent or turns into an error fails the suite rather than a consumer.

## Tests

```sh
npm ci
npm test
npm run lint:fixture
```

- `npm test` runs `node --test 'test/**/*.test.js'`: rule behaviour on the fixtures and manifest
  agreement with the filesystem (`test/manifest.test.js` asserts the schema, and that every entry names an
  existing `rules/<slug>.grit` and `docs/rules/<slug>.md`).
- `npm run lint:fixture` runs the exit-code gate over `test/fixtures/`, with the pinned Biome binary, from a
  staged copy of the package.
- CI runs `npm ci`, `npm test` and `npm run lint:fixture` on Node 22 (`.github/workflows/ci.yml`).

The suite needs Node 22, the version CI pins. The tests use the pinned Biome binary through
`test/helpers/lint.mjs`; no global `biome` install is needed.

## Pre-commit hook

`.githooks/pre-commit` runs `npm test` and nothing else. Git does not use it until each clone opts in:

```sh
git config core.hooksPath .githooks
```

## Layout

| Path                        | Content                                                     |
| --------------------------- | ----------------------------------------------------------- |
| `biome-manifest.json`       | Rule names and their `.grit` files; the public rule keys     |
| `rules/`                    | One `.grit` source file per rule                            |
| `docs/rules/`               | One page per rule                                           |
| `docs/adr/0001-distribution.md` | Why the package ships as a manifest-backed plugin package |
| `test/rules/`               | Behaviour tests per rule                                    |
| `test/fixtures/`            | Positive and negative fixtures per rule                     |
| `test/manifest.test.js`     | Manifest schema and filesystem agreement                    |
| `test/fixture-gate.mjs`     | Exit-code gate over every fixture                           |
| `evidence/`                 | Recorded command transcripts                                |

## License

MIT; see `LICENSE`. Rule concepts are reused from the ESLint ecosystem documentation named in each rule's
parity column. No rule text, message string or implementation was copied.
