# ADR 0001: Distribute rules as a Biome plugin package with a manifest

Status: accepted
Date: 2026-12-09

## Context

Biome 2.6.10 loads GritQL plugin rules, but it ships no registry for them: a consumer has to name the
files itself. A bare list of `.grit` paths in every consumer `biome.json` couples the consumer to the
package's internal layout and gives no stable rule name.

Biome 2.6.10 exposes a second mechanism. A JSON file matching `manifest_schema.json` declares named
rules (`plugins.rules`), the `package.json` `exports` map publishes it under the `"biome"` condition, and
a consumer then enables the rule by package and manifest key. That form was measured end to end in
`plan/00-discovery.md`: with a package `biome-quality-probe` whose `biome-manifest.json` declares
`noElseAfterReturn`, `npx biome inspect plugins` reports `1 plugin rule` and the line
`noElseAfterReturn (listed directly)`, and `npx biome lint` reports the diagnostic.

## Decision

Publish `biome-quality` as an npm package with no build step:

- `biome-manifest.json` is the single source of truth for rule names:
  `{"version": 1, "plugins": {"rules": [{"noEqualsInForTermination": "./rules/no-equals-in-for-termination.grit"}]}}`.
- `package.json` publishes it with `"exports": {"biome": "./biome-manifest.json"}`. The manifest key after
  the package name is the public rule name, not the file name.
- Consumers write `{"plugins": ["biome-quality/noEqualsInForTermination"]}`; the fixture config and the
  package's own `biome.json` use exactly that form.
- `@biomejs/biome` is pinned to `2.6.10` and `ajv` to an exact version. The GritQL dialect, the manifest
  schema and the JSON reporter shape are version-specific, so an unpinned toolchain would turn a patch
  bump into an unmeasured change.
- The package declares itself as a dev dependency (`"biome-quality": "file:."`). npm links
  `node_modules/biome-quality` to the repository root, which is what makes the package-name form resolve
  from the fixture directories and from the root `biome.json`, and `npm ci` recreates the same link in CI.
- No build step: the shipped artifact is the `.grit` source plus the manifest. Tests, fixtures and the
  fixture gate run with `node --test` and the pinned Biome binary, nothing is compiled or bundled.

## Consequences

- A rule rename or file move is one manifest edit; consumers keep the key.
- Consumers install one package next to `@biomejs/biome`; there is no per-rule configuration beyond the
  plugin entry.
- The manifest duplicates the file name in the key and the value. `test/manifest.test.js` asserts the
  schema and that every entry names an existing `rules/<slug>.grit` and `docs/rules/<slug>.md`, so a
  stale entry fails the suite instead of failing in a consumer.
- The `file:.` self-dependency is only for the package's own tests. It is not a runtime dependency and
  consumers never see it.
- Version pinning means a new Biome release requires a deliberate bump plus a fixture re-run, not an
  automatic upgrade.

## Alternatives rejected

- Raw `.grit` paths in consumer configs. No stable rule name, and every consumer hardcodes the layout.
- Copying rule text into consumer repositories. No upgrade path and no single specification of rule
  behaviour.
- A build step that generates the manifest from the `rules/` directory. Biome reads the manifest at lint
  time, so a generated file would still be committed; the test that checks entries against the filesystem
  gives the same guarantee without a build.
