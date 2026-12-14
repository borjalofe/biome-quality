# Publish workflow evidence

Issue #69. Trusted publishing (OIDC) was chosen by the maintainer; the decision is recorded as a comment on #69 and in
ADR 0005.

## Release tag guard

`node scripts/check-release-version.mjs <tag>` against the current `package.json` (version 1.1.0):

```
--- v1.1.0
release tag v1.1.0 matches package.json version 1.1.0
exit=0
--- v1.0.0
release tag v1.0.0 names version 1.0.0 but package.json is 1.1.0; refusing to publish
exit=1
--- 1.1.0 (no prefix)
release tag 1.1.0 has no v prefix; expected v1.1.0
exit=1
--- empty
release tag is empty; refusing to publish
exit=1
```

The mismatched and unprefixed forms are the cases the workflow refuses before reaching `npm publish`.

## npm dry run at the repository tree

```
name: biome-quality
version: 1.1.0
filename: biome-quality-1.1.0.tgz
package size: 26.5 kB
unpacked size: 91.0 kB
shasum: 126cda4952119c63d5c21cfab4ce87acac5bda06
integrity: sha512-bTtuI7pGt5OzU[...]zWOAdVx1rMebw==
total files: 27
Publishing to https://registry.npmjs.org/ with tag latest and default access (dry-run)
+ biome-quality@1.1.0
```

Exit 0. 27 files packed, the same set as 1.0.0 plus the rules: `scripts/`, `test/`, `evidence/` and `.github/` stay out of
the tarball.

## Why the workflow upgrades npm

```
$ node --version
v22.23.2
$ npm --version
10.9.8
```

npm trusted publishing needs npm 11.5.1 or later, so `.github/workflows/publish.yml` runs `npm install -g npm@11` before
`npm ci`. This is the one step that cannot be checked from the repository: it depends on the runner image.

## Checks

| Check | Command | Result |
| --- | --- | --- |
| Suite | `npm test` | `# tests 119 # pass 119 # fail 0` (5 new tests for the workflow, the guard and the documentation record) |
| Fixture gate | `npm run lint:fixture` | `fixture gate: 46 files checked, 0 failures` |
| Repository lint | `npx biome lint .` | exit 0, 307 files, 39 warnings, 77 infos |

## Proofs that exist only after a publish

Two acceptance items cannot be recorded before the workflow runs on a release, and this file does not pretend
otherwise:

- `gh run list --workflow=publish.yml` showing a run whose event is `release`.
- `npm view biome-quality@<version> dist.attestations` naming `.github/workflows/publish.yml` and the tagged commit.

They are recorded as a comment on #69 when the first release published by the workflow lands. The first candidate is
1.1.0, which is tagged and released but not on the registry: the release object existed before the workflow, and a
release does not trigger a workflow retroactively. Publishing 1.1.0 therefore needs a fresh release event, or a manual
`npm publish` by the maintainer, which would land without provenance.
