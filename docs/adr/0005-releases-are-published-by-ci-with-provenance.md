# ADR 0005: Releases are published by CI with provenance

Status: accepted
Date: 2026-12-15

## Context

Epic #14 closes with "v1.1.0 is published with provenance". The first release, `biome-quality@1.0.0`, was published by
hand from a maintainer machine. `npm view biome-quality@1.0.0 dist` shows `shasum`, `integrity`, `signatures`,
`unpackedSize` and `fileCount`, and no `attestations` block: npm generates a provenance attestation only when the publish
runs inside a supported CI provider, where the runner can present an OIDC identity. A local
`npm publish --provenance` cannot produce one, so the clause cannot be met from a laptop at all.

The repository carries one workflow, `ci.yml`, which runs the suite on pushes and pull requests and publishes nothing.
Nothing in the repository ties a registry version to a commit, and nothing stops a publish from a tree whose tests fail.

npm's trusted publishing is the mechanism that removes the long-lived credential from this path: the package owner
registers a repository and a workflow file name on npmjs, the job requests an id token, and npm exchanges it for a
short-lived publish credential. The npm CLI must be 11.5.1 or later; the npm bundled with Node 22 is 10.9.x, so the job
upgrades npm before publishing.

## Decision

The registry follows the GitHub release object. Creating a release triggers `.github/workflows/publish.yml`, which
checks out the tagged commit, runs the same checks as `ci.yml`, refuses a tag that does not name the `package.json`
version, and publishes with `npm publish --provenance --access public` under `permissions: id-token: write`. It
authenticates through npm trusted publishing, so no npm token is stored in the repository; the workflow file name in
that registration is `publish.yml`, which is why renaming the file breaks publishing until the registration is updated.

The workflow trigger is `release: types: [published]` only. It has no `push`, `pull_request` or `workflow_dispatch`
trigger, so a pull request can neither publish nor reach the publish step.

## Alternatives rejected

- A manual `npm publish` from a maintainer machine. It is what 1.0.0 did, and it cannot produce a provenance
  attestation, so it fails the epic clause and leaves the registry with no link to a commit.
- A workflow that authenticates with an `NPM_TOKEN` repository secret and no `--provenance`. It removes the manual step
  and keeps no attestation, and it adds a long-lived credential to the repository that has to be rotated and can leak.
  Trusted publishing was chosen by the maintainer over this path for exactly that reason.
- Publishing on every push to the default branch. Merging and releasing are different acts: a push publishes nothing to
  the registry until somebody decides it is a release.

## Consequences

- The published artifact is attributable: the attestation names the workflow file and the commit the release tag points
  at, which a consumer can check with `npm view biome-quality@<version> dist.attestations`.
- The trust boundary moves into the repository. Anyone who can merge to the default branch and edit
  `.github/workflows/publish.yml` can publish a release, so the review of a workflow change is a review of the publish
  path, not of ordinary automation.
- A publish requires two things to be true at once: the release tag matches `package.json`, and the npmjs registration
  names this repository and this workflow file. Either mismatch fails closed: the job exits non-zero and publishes
  nothing.
- Publishing is not repaired by the tag alone. A release created before the workflow existed, or while the registration
  is missing, does not publish retroactively when the workflow lands.
