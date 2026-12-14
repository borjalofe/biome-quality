# Corpus: false-positive budget for `noEqualsInForTermination`

Pinned on 2026-12-09, before any measurement run, for the budget declared in issue #2 "False-positive budget"
and `plan/02-scope.md`. The commit shas below are the pins: the numbers in
`evidence/no-equals-in-for-termination/fp-corpus.md` are attributable to exactly these trees, and a later
change in any of them invalidates the measurement.

Every later rule measurement reuses these five pins unchanged, and any repository it adds beyond them is recorded with
its own pinned sha in that rule's `evidence/<slug>/fp-corpus.md`, so a supplement never moves these numbers. Issue #28
(`noNonNullAssertedNullishCoalescing`) is the first rule that needed a supplement, because these five trees yield no
hit for it.

Thresholds, from the issue: above 3 hits per file or above 5 hits per 1,000 lines means the rule is excluded
or kept at `info`; it never ships at `warn`.

## Repositories

| Repository | Ref | Pinned commit | Kind | Why it fits | License |
| --- | --- | --- | --- | --- | --- |
| https://github.com/unjs/ofetch | tag `v1.5.1` | `d61b2fcf7755ece3fa89b2eaa0415d1d1638216e` | TypeScript ESM library | TypeScript sources under `src/`, `"type": "module"`, `exports` to `./dist/index.mjs`, no CLI and no DOM entry point | MIT |
| https://github.com/http-party/http-server | tag `v14.1.1` | `af0ac3e4b9bd5fff55337aee32bf37f6116c7b4f` | Node CLI | `bin: {"http-server": "./bin/http-server"}`, a command-line program with its own `lib/` | MIT |
| https://github.com/cure53/DOMPurify | tag `3.5.1` | `64db587148c15e3c7be227f360e0c6d2f139e536` | Browser utility | DOM XSS sanitizer, `browser` entry, no Node API of its own | MPL-2.0 OR Apache-2.0 |
| https://github.com/forwardemail/supertest | tag `v7.3.2` | `aff97e7c8eed2ff88d650f6b451f04a321790f88` | Test-heavy project | 729 source lines against 3,841 test lines, a 5.3:1 ratio, so most of the code a consumer would lint lives in test files | MIT |
| https://github.com/debug-js/debug | tag `4.4.3` | `6b2c5fbdb7d414483d9e306ef234acb4cd7ea67c` | CommonJS-era project | `require`/`module.exports` sources with no `"type"` field, `engines.node >= 6`, last major released in 2020 | MIT |

The issue also asks for this package's own source once work unit 3 has landed, so `biome-quality` itself is
the sixth row. Its pinned commit is `7538f1a349ebddb3aea48118bd48166ccd9a2187`, the rule commit; the
documentation of work unit 3 is uncommitted working-tree content and contains no JavaScript.

Cloned with, in a system temp directory created by `mktemp -d` and never inside this repository:

```sh
CORPUS=$(mktemp -d /tmp/fp-budget-XXXXXX)
git clone --depth 1 --branch v1.5.1    https://github.com/unjs/ofetch.git            "$CORPUS/ofetch"
git clone --depth 1 --branch v14.1.1   https://github.com/http-party/http-server.git "$CORPUS/http-server"
git clone --depth 1 --branch 3.5.1     https://github.com/cure53/DOMPurify.git       "$CORPUS/DOMPurify"
git clone --depth 1 --branch v7.3.2    https://github.com/forwardemail/supertest.git "$CORPUS/supertest"
git clone --depth 1 --branch 4.4.3     https://github.com/debug-js/debug.git         "$CORPUS/debug"
git -C "$CORPUS/<repo>" rev-parse HEAD   # the sha recorded above
```

The session this was recorded in used `CORPUS=/tmp/fp-budget-3UcMTY`; the path is irrelevant to the numbers
and any `mktemp -d` of the same five tags reproduces them.

Two facts about the pins that would otherwise look like mistakes:

- `ofetch` at tag `v1.5.1` declares `"version": "2.0.0-alpha.3"` in its `package.json`. The tag points at that
  commit; `git describe --tags` prints `v1.5.1` and `git tag --points-at HEAD` prints only `v1.5.1`.
- `debug` and `DOMPurify` tag without a `v` prefix (`4.4.3`, `3.5.1`); the other three use `v`.

## Line counts

Computed with `evidence/corpus-lines.py`, which reads `git ls-files` in each clone so that untracked output,
`node_modules` and build artifacts never enter the count. Run from the repository root:

```sh
python3 evidence/corpus-lines.py \
  "$CORPUS/ofetch" "$CORPUS/http-server" "$CORPUS/DOMPurify" "$CORPUS/supertest" "$CORPUS/debug" .
```

Its output at these pins:

| Repository | Package version | Tracked files | Set B files | Set B lines | Set A files | Set A lines | Test lines | Dropped files |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ofetch` | `2.0.0-alpha.3` | 33 | 19 | 1,461 | 17 | 918 | 543 | 0 |
| `http-server` | `14.1.1` | 121 | 52 | 3,937 | 12 | 1,344 | 2,593 | 0 |
| `dompurify` | `3.5.1` | 120 | 37 | 18,025 | 22 | 5,788 | 12,237 | 7 |
| `supertest` | `7.3.2` | 24 | 11 | 4,570 | 6 | 729 | 3,841 | 0 |
| `debug` | `4.4.3` | 13 | 7 | 1,074 | 5 | 894 | 180 | 0 |
| `biome-quality` | `0.1.0` | 73 | 6 | 434 | 0 | 0 | 434 | 0 |
| **total** | | 384 | 132 | **29,501** | 62 | **9,673** | 19,828 | 7 |

Two denominators, both used in `fp-corpus.md`:

- **Set B, 29,501 lines across 132 files**: every tracked JavaScript/TypeScript file, tests included, minus
  generated output (`dist/`, `build/`, `out/`, `coverage/`, `.cache/`, `node_modules/`), minus vendored
  third-party copies (`vendor/`, `third_party/`, `demos/lib/`) and minus file names containing `.min.`,
  `.bundle.` or `.generated.`. Tests stay in: they are real code a consumer lints, and the larger set is the
  stricter side for a hits-per-line budget.
- **Set A, 9,673 lines across 62 files**: set B minus test paths (`test/`, `tests/`, `__tests__/`, `spec/`,
  `fixtures/`, `__fixtures__/`, `test.*`, `tests.*`, and names containing `.test.`, `-test.`, `.spec.`,
  `-spec.`, `.test-d.`). This is the smaller and therefore stricter denominator.

The seven dropped files are all `DOMPurify`'s: the six generated files under `dist/` (17,294 - 8,446 = 8,848 lines
of bundles and type declarations) plus `demos/lib/Mental.js`, an 8,446-line vendored demo library that would
otherwise be a third of the corpus.

`biome-quality` contributes 434 lines, all of them test harness and fixtures; it has no source JavaScript
other than `rules/no-equals-in-for-termination.grit`, which is a GritQL file and not a lint target.
