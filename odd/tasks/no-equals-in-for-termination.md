# noEqualsInForTermination: harness and first parity rule

Feature branch `issue/2-no-equals-in-for-termination`. Canonical specification: GitHub issue #2 in
`borjalofe/biome-quality` (`gh issue view 2 --repo borjalofe/biome-quality --json body`). When this document and the
issue disagree, the issue wins.

## Specs

S1. Rule shape, from issue #2 "Scope": a `for` statement whose termination condition compares an identifier counter by
equality and whose update changes that same counter reports a diagnostic spanned on the termination condition.
Two families: `!=` or `!==` with a step that is not a unit increment or decrement; `==` or `===` with any increment or
decrement update. Fixture language is JavaScript only (`language js;`).

S2. Fixtures, verbatim from issue #2 "Cases":
`test/fixtures/no-equals-in-for-termination/positive.js` (44 lines, diagnostics on lines 4, 13, 22, 31 and 40) and
`test/fixtures/no-equals-in-for-termination/negative.js` (41 lines, zero diagnostics), plus a fixture-local
`biome.json` that enables `biome-quality/noEqualsInForTermination` and sets `"linter": {"rules": {"preset": "none"}}`.

S3. Severity `warn` on every diagnostic, with the exit-code matrix measured in `plan/00-discovery.md`: `biome lint`
exits 0, `biome lint --error-on-warnings` exits 1.

S4. Acceptance, verbatim from issue #2 "Acceptance" (each is a command plus an observed result):

- `npm test` exits 0 and prints `# pass 6` with `# fail 0` (2 manifest tests plus 4 rule tests; no subtests, so the
  pass count is exactly the `test()` block count).
- `node --test test/rules/no-equals-in-for-termination.test.js` exits 0 with `# pass 4`. The four tests are: the
  positive fixture reports exactly 5 diagnostics; those 5 land on lines 4, 13, 22, 31 and 40; the negative fixture
  reports 0; every reported diagnostic carries `severity` `warn`.
- `npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/positive.js` exits 1 and reports
  exactly 5 diagnostics, on lines 4, 13, 22, 31 and 40.
- `npx biome lint test/fixtures/no-equals-in-for-termination/positive.js` exits 0 and reports the same 5 diagnostics.
- `npx biome lint --error-on-warnings test/fixtures/no-equals-in-for-termination/negative.js` exits 0 with 0
  diagnostics.
- `node --test test/manifest.test.js` exits 0 and prints `# pass 2`; both tests load
  `node_modules/@biomejs/biome/manifest_schema.json` and validate `biome-manifest.json` with `ajv`, the first asserting
  schema validity and the second asserting that every manifest entry names an existing `rules/<slug>.grit` file and an
  existing `docs/rules/<slug>.md`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code. The gate
  iterates every directory under `test/fixtures/`, writes a severity-promoted copy of that rule file into a system
  temp directory so a later `info` rule can be gated without changing what ships, lints the positive fixture expecting
  exit 1 and the negative fixture expecting exit 0, and removes the temp directory when it ends.
- `npx biome inspect plugins` exits 0, reports a plugin rule count of 1 and contains the line
  `noEqualsInForTermination (listed directly)`.
- The GitHub Actions run on the pull request head is green and runs `npm ci`, `npm test` and `npm run lint:fixture` on
  Node 22.

S5. Harness, from issue #2 "Scope" and "Commit plan" unit 1: repository scaffold, `npm test` runner
(`node --test test/`), fixture pairs, manifest schema validation, GitHub Actions CI in the first work unit,
pre-commit hook running `npm test` only, and `docs/adr/0001-distribution.md`. Package name `biome-quality`, MIT, no
build step, `"exports": {"biome": "./biome-manifest.json"}`, `@biomejs/biome` pinned 2.6.10 plus `ajv` as
devDependencies, scripts `test` and `lint:fixture`.

S6. Commit plan, from issue #2 "Commit plan": four work units, Conventional Commits, the first observing RED and
shipping alone with a risk line naming a high-risk item:
1. `ci: scaffold package, tests and fixture gate`
2. `feat: add first rule and package harness`
3. `docs: document noEqualsInForTermination`
4. `test: record the false-positive budget for noEqualsInForTermination`

S7. False-positive budget, from issue #2 "False-positive budget": five small OSS repositories at pinned commits
recorded in `evidence/corpus.md` before measuring; hits per file, hits per 1,000 lines, ten classified hits; above 3
hits per file or 5 hits per 1,000 lines the rule never ships at `warn`, and the drop to `info` is a requirement change
posted as a comment on issue #2.

S8. Documentation, from issue #2 "Documentation": the README rule table row
`| \`noEqualsInForTermination\` | \`sonarjs/no-equals-in-for-termination\` | \`warn\` | Equality in a \`for\` termination condition whose step can skip the bound, or which is false on entry. |`
and `docs/rules/no-equals-in-for-termination.md` with the section order named in the issue.

S9. Out of scope, from issue #2 "Out of scope": assignment in the termination condition, a unit step whose direction
does not match the bound, a counter reassigned inside the body, member-expression and computed counters,
`for` statements with no init or no update, sequence-expression updates, `for..in`, `for..of`, `while`, `do..while`,
non-integer bounds, and type-aware questions.

S10. Trace: declaration `{"tracker":"issue","issue":2,"repository":"borjalofe/biome-quality","branch":"issue/2-no-equals-in-for-termination"}`,
branch `issue/2-no-equals-in-for-termination`, pull request body with `Closes #2` based on the default branch. Tracker
writes only through `publish_issues.py`; no direct `gh issue` mutation.

## Tasks

| ID | Speaks to | Route | Commit |
| --- | --- | --- | --- |
| T1 | S1-S5, S6.1 | worker | `e014016` `ci: scaffold package, tests and fixture gate` |
| T2 | S1, S3, S4 | worker | `7538f1a` `feat: add first rule and package harness` |
| T3 | S8 | worker | `5ba454b` `docs: document noEqualsInForTermination` |
| T4 | S7 | worker | `fa3bf80` `test: record the false-positive budget for noEqualsInForTermination` |

T1 and T2 are one worker session because T2 depends on T1's RED observation. T3 and T4 follow the same worker session
as a continuation once the parent has committed T1 and T2.

## Slice boundaries

Measured at each commit, authored lines excluding lock files, against `main` (`e26d1c7`):

- `e014016` T1 scaffold: 606 authored lines, of which 85 are the two fixtures copied byte-exact from the issue and
  about 300 are the test harness. Over the ~400-line review slice on its own. Recorded here per the slice notice; the
  delivery shape for the pull request is a human decision at publish time, because the issue and the trace rule fix one
  pull request per `[UPDATE]` issue while the slice rule asks for less than 400 lines per review.

## Log

L1 (2025-12-09, user, verbatim): "empieza por la issue #2"

L2 (parent, decision): the local repository has no commits and the host repository has no default branch. The base is
created locally as a first commit on `main` holding `plan/` and this task document; no push happens without an
explicit human decision, because the first push would create the default branch.

L3 (parent, decision): the change-trace declaration for this workspace is
`~/.gentle-shell/agent/trace/f9e9dcf0b2fa2636.json`, written before the first mutation.

L4 (human, decision): the trace gate refuses every commit on a repository with no commits, because
`currentBranch()` reads `git rev-parse --abbrev-ref HEAD`, which returns nothing before the first commit. The human chose
to keep the gate unchanged and authorize one bootstrap commit through git plumbing (`write-tree`, `commit-tree`,
`update-ref`). That commit is `e26d1c78bf2e84c02433fc1b97f067a467b83f0c` on `main` and holds `plan/` and this document.
No later commit uses that route; the branch is readable from there on and every other commit goes through the gate.

L5 (parent, verification at HEAD `fa3bf80`): every local acceptance criterion of issue #2 observed green. `npm test`
exit 0 with `# pass 6`; the focused suite `# pass 4`; the manifest suite `# pass 2`; `biome lint --error-on-warnings` on
the positive fixture exit 1 with 5 warnings on lines 4, 13, 22, 31 and 40; plain `biome lint` on it exit 0 with the same
5; `--error-on-warnings` on the negative fixture exit 0 with 0 diagnostics; `npm run lint:fixture` exit 0 with both
fixtures `ok`; `biome inspect plugins` exit 0 with "The configuration enables 1 plugin rule." and
"noEqualsInForTermination (listed directly)". The ninth criterion, a green GitHub Actions run on the pull request head,
is not verifiable without a push and stays pending.

L6 (parent, deviations to post on issue #2): three implementation deviations, all measured, none changing a shipped or
acceptance-visible behaviour, plus one measurement deviation.
1. `scripts.test` is `node --test 'test/**/*.test.js'`. The issue writes `node --test test/`, which on Node 22.23.2
   fails with `Cannot find module .../test`; bare `node --test` counts the helper and the fixtures as test files.
2. The fixture-local `biome.json` carries `"root": false`, without which Biome exits on a nested root configuration.
   The shipped consumer form is untouched.
3. `devDependencies` names the package itself (`"biome-quality": "file:."`) so that the package-name plugin form
   resolves from `test/fixtures/`. Without the link Biome reports `Biome couldn't find the plugin package
   biome-quality.`
4. The corpus produced 0 plugin hits over 126 files and 29,067 lines, so ten hand-classified corpus hits cannot exist;
   `evidence/no-equals-in-for-termination/fp-corpus.md` classifies every hit that exists instead of inventing ten. The
   threshold is not crossed and the shipped severity stays `warn`.

L7 (parent, publication): the host repository had no default branch, so `main` was created at the base commit
`e26d1c78bf2e84c02433fc1b97f067a467b83f0c` through the GitHub refs API and set as `default_branch`, with explicit human
authorization and without any push to the default branch. The implementation branch was pushed and pull request #33
opened against `main` with `Closes #2`. The `node 22` job passed on head `6708e41a973446ca2b5b7d6b4f447e6a4e5e0734`
(run 48356946430), which closes the ninth acceptance criterion. Two comments were posted on issue #2: the deviations
and the acceptance record, then the CI result.
