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
| `preferPromiseShorthand` | `sonarjs/prefer-promise-shorthand` | `info` | A `new Promise` executor whose body only forwards one value. |
| `noUselessPromiseResolveReject` | `unicorn/no-useless-promise-resolve-reject` | `info` | A `Promise.resolve` or `Promise.reject` wrapper inside an async function's adopted position. |
| `noDuplicateModuleImports` | `import-x/no-duplicates` | `info` | A second import statement or require call for a module specifier already used in the same file. |
| `noAbsoluteImportPath` | `import-x/no-absolute-path` | `info` | A module specifier that is an absolute filesystem path, in `import`, `export ... from`, `import()` or `require()`. |
| `noWebpackLoaderSyntax` | `import-x/no-webpack-loader-syntax` | `info` | A module specifier that carries webpack inline loader syntax, in `import`, `export ... from`, `import()` or `require()`. |
| `noEmptyNamedBlocks` | `import-x/no-empty-named-blocks` | `info` | An empty `{}` named block in an `import`, an `import type` or an `export ... from` statement that has a module specifier. |
| `noUndefinedAssignment` | `sonarjs/no-undefined-assignment` | `info` | An assignment of `undefined` to a binding, in the shapes no built-in reports: a plain reassignment, a `const` declarator and a logical assignment. |
| `noCodeAfterDone` | `sonarjs/no-code-after-done` | `warn` | A statement after a `done()` call inside a callback that declares `done`, which can never run. |
| `paramNames` | `promise/param-names` | `info` | A `new Promise` executor whose first two parameters are not `resolve` and `reject`, in that order. |
| `noDuplicateLogicalOperands` | `unicorn/no-duplicate-logical-operands` | `warn` | A logical expression whose adjacent operands are the same identifier or member access. |
| `noImpossibleLengthComparison` | `unicorn/no-impossible-length-comparison` | `warn` | A comparison against `.length` or `.size` that is always true or always false. |
| `noObjectAsDefaultParameter` | `unicorn/no-object-as-default-parameter` | `warn` | An object or array literal used as a parameter default, which is created again on every call. |
| `preferThenCatch` | `unicorn/prefer-then-catch` | `info` | A two-argument `.then(onOk, onErr)` call, where a thrown handler leaves the chain uncovered. |
| `noArrayFillWithReferenceType` | `unicorn/no-array-fill-with-reference-type` | `warn` | A `fill` call whose argument is a literal reference value, so every slot aliases one object. |
| `noUrlInSearchParams` | `unicorn/no-url-in-search-params` | `info` | A full URL passed to `URLSearchParams`, where the query parser reads the URL prefix as a parameter name. |
| `noNonExistentOperator` | `sonarjs/non-existent-operator` | `info` | An assignment whose right side is a unary expression (`=+`, `=-`, `=!`), so the value is replaced instead of accumulated. |
| `noLiteralCall` | `sonarjs/no-literal-call` | `warn` | A call whose callee is a literal, which throws a `TypeError` at runtime. |
| `noSameArgumentAssert` | `sonarjs/no-same-argument-assert` | `warn` | A `node:assert` equality assertion given the same expression twice, which can never fail. |
| `noNewStatics` | `promise/no-new-statics` | `info` | `new` applied to a `Promise` static, which throws because the static is not a constructor. |
| `validParams` | `promise/valid-params` | `info` | A wrong argument count for `then`, `catch`, `finally`, `Promise.resolve` or a `Promise` executor. |
| `noNonNullAssertedNullishCoalescing` | `@typescript-eslint/no-non-null-asserted-nullish-coalescing` | `info` | A non-null assertion as the left operand of `??`, which removes the only case the operator handles. |
| `requireChildProcessTimeout` | `n/require-child-process-timeout` | `info` | A child process spawned through `spawn`, `exec` or `execFile` with neither a `timeout` nor a `signal`. |
| `preferNumberCoercion` | `unicorn/prefer-number-coercion` | `warn` | A base-10 `parseInt` or a `parseFloat` call where `Number()` states the whole-value conversion. |
| `noArrayReverse` | `unicorn/no-array-reverse` | `warn` | A zero-argument `reverse()` call, which reorders the receiver and returns it instead of building a reversed copy. |

Per-rule documentation, with the examples, the known bypasses and the licensing note, is in
`docs/rules/<ruleSlug>.md`, one page per manifest entry; `docs/rules/no-object-as-default-parameter.md` is an example.
The page is required: `test/manifest.test.js` fails when a listed rule has no page.

## Severity and exit codes

A rule ships at `warn` when its defect is silent at the failure point, and at `info` when what it reports is
a readability rewrite with no behavior change for a consumer. `warn` is what makes the dev/prod cut work: a
warning alone never fails a build, and a project that runs `--error-on-warnings` in its own CI is the one that
fails. `info` never fails a build at all.

| Rule severity | `biome lint`                            | `biome lint --error-on-warnings` |
| ------------- | --------------------------------------- | -------------------------------- |
| `warn`        | exit 0, diagnostics printed as warnings | exit 1 on the positive fixture   |
| `info`        | exit 0, diagnostics printed as infos    | exit 0                           |

`npm run lint:fixture` asserts this matrix for every rule on its fixtures. It copies each rule into a throwaway
package with `severity="info"` promoted to `severity="warn"`, so an `info` rule is gated as well and a rule that
turns silent fails the suite rather than a consumer.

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

## Releasing

Merge the version bump, tag the merge commit `v<version>`, and create the GitHub release. Publishing the release runs
`.github/workflows/publish.yml`, which re-runs `npm ci`, `npm test` and `npm run lint:fixture`, refuses the tag when
`scripts/check-release-version.mjs` finds a version other than the one in `package.json`, and then publishes with
`npm publish --provenance --access public`. The workflow authenticates through npm trusted publishing (OIDC), so the
repository stores no npm token; the trusted publisher is registered on npmjs as this repository plus the workflow file
name `publish.yml`. Verify a publish with `npm view biome-quality@<version> dist.attestations`, which must name that
workflow and the tagged commit.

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
| `docs/adr/0002-built-in-coverage-wins.md` | Why a rule that duplicates a built-in does not ship |
| `docs/adr/0003-a-rule-that-compares-two-subtrees-does-not-ship.md` | Why a concept the dialect cannot express is not a rule |
| `docs/adr/0004-a-rule-that-must-anchor-on-a-case-label-does-not-ship.md` | Why a position the dialect cannot name is not a rule |
| `docs/adr/0005-releases-are-published-by-ci-with-provenance.md` | Why the registry follows the release object |
| `scripts/check-release-version.mjs` | The release tag guard the publish workflow runs |
| `test/rules/`               | Behaviour tests per rule                                    |
| `test/fixtures/`            | Positive and negative fixtures per rule                     |
| `test/manifest.test.js`     | Manifest schema and filesystem agreement                    |
| `test/fixture-gate.mjs`     | Exit-code gate over every fixture                           |
| `evidence/`                 | Recorded command transcripts                                |

## License

MIT; see `LICENSE`. Rule concepts are reused from the ESLint ecosystem documentation named in each rule's
parity column. No rule text, message string or implementation was copied.
