# Release 1.2.0 evidence

Issue #74. The tree that is tagged `v1.2.0` is the tree this file is committed in.

## Version bump diff

```
diff --git a/package-lock.json b/package-lock.json
index e3b16db..a6b04be 100644
--- a/package-lock.json
+++ b/package-lock.json
@@ -1,13 +1,13 @@
 {
   "name": "biome-quality",
-  "version": "1.1.0",
+  "version": "1.2.0",
   "lockfileVersion": 3,
   "requires": true,
   "dev": true,
   "packages": {
     "": {
       "name": "biome-quality",
-      "version": "1.1.0",
+      "version": "1.2.0",
       "dev": true,
       "license": "MIT",
       "devDependencies": {
diff --git a/package.json b/package.json
index 4974efe..ce14ba6 100644
--- a/package.json
+++ b/package.json
@@ -1,6 +1,6 @@
 {
   "name": "biome-quality",
-  "version": "1.1.0",
+  "version": "1.2.0",
   "description": "Biome 2.x GritQL plugins that implement the lint concepts Biome does not ship.",
   "license": "MIT",
   "type": "module",
```

## Tarball contents

`npm pack --dry-run` on the bumped tree, exit 0: 29 files, `biome-quality@1.2.0`, package size 28.0 kB, unpacked size
95.8 kB, shasum `8b7ab3db381a1e11ddf823c4b1696e110b1ba9f4`.

```
1.1kB LICENSE
10.5kB README.md
2.3kB biome-manifest.json
532B package.json
2.5kB rules/no-absolute-import-path.grit
1.9kB rules/no-array-fill-with-reference-type.grit
1.7kB rules/no-array-reverse.grit
3.0kB rules/no-code-after-done.grit
2.4kB rules/no-duplicate-logical-operands.grit
3.4kB rules/no-duplicate-module-imports.grit
3.0kB rules/no-empty-named-blocks.grit
2.9kB rules/no-equals-in-for-termination.grit
6.4kB rules/no-impossible-length-comparison.grit
2.7kB rules/no-literal-call.grit
840B rules/no-new-statics.grit
3.8kB rules/no-non-existent-operator.grit
3.2kB rules/no-non-null-asserted-nullish-coalescing.grit
4.9kB rules/no-object-as-default-parameter.grit
3.2kB rules/no-same-argument-assert.grit
4.3kB rules/no-undefined-assignment.grit
2.6kB rules/no-url-in-search-params.grit
4.3kB rules/no-useless-promise-resolve-reject.grit
2.9kB rules/no-webpack-loader-syntax.grit
4.3kB rules/param-names.grit
2.6kB rules/prefer-number-coercion.grit
4.4kB rules/prefer-promise-shorthand.grit
3.1kB rules/prefer-then-catch.grit
2.1kB rules/require-child-process-timeout.grit
4.7kB rules/valid-params.grit
```

That is `LICENSE`, `README.md`, `biome-manifest.json`, `package.json` and 25 files under `rules/`, one per manifest
entry. No `docs/`, `test/`, `evidence/`, `odd/` or `scripts/` path is packed, matching the `files` list in
`package.json`.

## Checks at the bumped tree

| Check | Command | Result |
| --- | --- | --- |
| Install | `npm ci` | 0 vulnerabilities |
| Test suite | `npm test` | `# tests 127 # pass 127 # fail 0` |
| Fixture gate | `npm run lint:fixture` | `fixture gate: 50 files checked, 0 failures` |
| Version | `npm pkg get version` | `1.2.0` |

## Rules at this version

25 rules, 10 at `warn` and 15 at `info`. Two are new since 1.1.0: `preferNumberCoercion` (issue 31) and
`noArrayReverse` (issue 32), both at `warn` and both admitted on a measured false-positive budget.

## Tag and release

The tag `v1.2.0` and the GitHub release are created on the merge commit after this pull request merges, so no URL can be
written here before it exists. The tag, the release URL and the publish run are recorded as a comment on #74, which is
the record for the artifacts that only exist after the merge.

This is the first tag whose commit contains `.github/workflows/publish.yml`, so the `release` event reads a tree that
has the workflow and the publish runs there with provenance instead of by hand.
