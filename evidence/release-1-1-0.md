# Release 1.1.0 evidence

Issue #68. The tree that is tagged `v1.1.0` is the tree this file is committed in.

## Version bump diff

```
diff --git a/package-lock.json b/package-lock.json
index 497b271..e3b16db 100644
--- a/package-lock.json
+++ b/package-lock.json
@@ -1,13 +1,13 @@
 {
   "name": "biome-quality",
-  "version": "1.0.0",
+  "version": "1.1.0",
   "lockfileVersion": 3,
   "requires": true,
   "dev": true,
   "packages": {
     "": {
       "name": "biome-quality",
-      "version": "1.0.0",
+      "version": "1.1.0",
       "dev": true,
       "license": "MIT",
       "devDependencies": {
diff --git a/package.json b/package.json
index 3abd803..4974efe 100644
--- a/package.json
+++ b/package.json
@@ -1,6 +1,6 @@
 {
   "name": "biome-quality",
-  "version": "1.0.0",
+  "version": "1.1.0",
   "description": "Biome 2.x GritQL plugins that implement the lint concepts Biome does not ship.",
   "license": "MIT",
   "type": "module",
```

## Tarball contents

`npm pack --dry-run` on the bumped tree, exit 0:

```
package size: 26.2 kB
unpacked size: 90.0 kB
total files: 27
0 entries under rules/ (.grit)
```

The packed files are `LICENSE`, `README.md`, `biome-manifest.json`, `package.json` and the 0 rule files. No
`docs/`, `test/`, `evidence/` or `odd/` path is packed, matching the `files` list in `package.json`.

## Checks at the bumped tree

| Check | Command | Result |
| --- | --- | --- |
| Install | `npm ci` | 0 vulnerabilities |
| Test suite | `npm test` | `# tests 114 # pass 114 # fail 0` |
| Fixture gate | `npm run lint:fixture` | `fixture gate: 46 files checked, 0 failures` |

## Tag and release

The tag `v1.1.0` and the GitHub release are created on the merge commit after this pull request merges, so no URL can be
written here before it exists. The tag, the release URL and the publish run are recorded as a comment on #68, which is
the record for the artifacts that only exist after the merge.
