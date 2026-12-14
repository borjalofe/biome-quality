#!/usr/bin/env node
// The fixture gate: for every fixture pair under `test/fixtures/`, lint the
// positive file expecting exit 1 and the negative file expecting exit 0.
//
// The gate never lints the shipped rule files directly. It copies each rule
// into a throwaway package under the system temp directory with every
// `severity = "info"` promoted to `severity = "warn"`, so a rule that ships at
// `info` (the false-positive escape hatch) is still gated: `warn` is the only
// severity that `--error-on-warnings` turns into a failure.

import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import { repoRoot, runLint } from "./helpers/lint.mjs";

const MANIFEST_FILE = path.join(repoRoot, "biome-manifest.json");
const FIXTURES_DIR = path.join(repoRoot, "test", "fixtures");
const PACKAGE_NAME = "biome-quality";

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

/** `key -> repository-relative rule file` pairs declared by the manifest. */
function manifestEntries(manifest) {
  const entries = [];
  for (const entry of manifest.plugins?.rules ?? []) {
    if (typeof entry === "string") {
      throw new Error(`manifest rule entry ${entry} is a package export selector, not a file`);
    }
    for (const [key, file] of Object.entries(entry)) {
      entries.push({ key, file });
    }
  }
  return entries;
}

function fixtureDirectories() {
  return readdirSync(FIXTURES_DIR)
    .filter((name) => statSync(path.join(FIXTURES_DIR, name)).isDirectory())
    .sort();
}

/**
 * Writes a severity-promoted copy of `slug`'s rule into a fresh package under
 * `workDir` and returns the path of the config that enables it.
 */
function stageRule(workDir, slug, key, ruleFile) {
  const packageDir = path.join(workDir, "node_modules", PACKAGE_NAME);
  mkdirSync(path.join(packageDir, "rules"), { recursive: true });
  mkdirSync(path.join(packageDir, "node_modules"), { recursive: true });

  writeFileSync(
    path.join(packageDir, "package.json"),
    `${JSON.stringify(
      {
        name: PACKAGE_NAME,
        version: "0.0.0",
        exports: { biome: "./biome-manifest.json" },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    path.join(packageDir, "biome-manifest.json"),
    `${JSON.stringify(
      {
        version: 1,
        plugins: { rules: [{ [key]: `./rules/${slug}.grit` }] },
      },
      null,
      2,
    )}\n`,
  );

  const shipped = readFileSync(path.join(repoRoot, ruleFile), "utf8");
  // Match any spacing around `=`: the rule files write `severity="info"` while
  // other layouts are possible, and a literal rewrite would silently skip them.
  // A rule that already ships at `warn` has nothing to promote, and the per-file
  // verdict below still fails it if the promotion is ever skipped by mistake.
  const promoted = shipped.replace(/severity\s*=\s*"info"/g, 'severity="warn"');
  writeFileSync(path.join(packageDir, "rules", `${slug}.grit`), promoted);

  const configPath = path.join(workDir, "biome.json");
  writeFileSync(
    configPath,
    `${JSON.stringify(
      {
        plugins: [`${PACKAGE_NAME}/${key}`],
        linter: { rules: { preset: "none" } },
      },
      null,
      2,
    )}\n`,
  );
  return configPath;
}

// The extensions the harness lints. A fixture pair is `positive.<ext>` and
// `negative.<ext>` in the same extension; `.js` wins when a directory carries
// more than one, so a directory that keeps a `.ts` companion next to its
// JavaScript pair is still gated once.
const FIXTURE_EXTENSIONS = [".js", ".mjs", ".cjs", ".jsx", ".ts", ".mts", ".cts", ".tsx"];

/** The extension a fixture directory pairs its `positive` and `negative` files
 * in, or `null` when the directory carries no pair. */
function fixtureExtension(slug) {
  const present = new Set(readdirSync(path.join(FIXTURES_DIR, slug)));
  for (const extension of FIXTURE_EXTENSIONS) {
    if (present.has(`positive${extension}`) && present.has(`negative${extension}`)) {
      return extension;
    }
  }
  return null;
}

function checkFixture({ slug, name, expectedExit, configPath, workDir }) {
  const source = path.join(FIXTURES_DIR, slug, name);
  const staged = path.join(workDir, name);
  cpSync(source, staged);

  const { status, diagnostics } = runLint({
    files: [staged],
    args: ["--error-on-warnings"],
    cwd: workDir,
    configPath,
  });
  const observed = `${status} (${diagnostics.length} diagnostics)`;
  const verdict = status === expectedExit ? "ok" : "FAIL";
  console.log(
    `${slug}/${name}: expected exit ${expectedExit}, observed exit ${observed}: ${verdict}`,
  );
  return status === expectedExit;
}

function main() {
  const manifest = readJson(MANIFEST_FILE);
  const entries = manifestEntries(manifest);
  const workRoot = mkdtempSync(path.join(os.tmpdir(), "biome-quality-fixture-gate-"));
  let failures = 0;
  let checked = 0;

  try {
    for (const slug of fixtureDirectories()) {
      const entry = entries.find(({ file }) => path.basename(file, ".grit") === slug);
      if (!entry) {
        throw new Error(
          `fixture test/fixtures/${slug} has no manifest entry naming rules/${slug}.grit`,
        );
      }
      const workDir = path.join(workRoot, slug);
      mkdirSync(workDir, { recursive: true });
      const configPath = stageRule(workDir, slug, entry.key, entry.file);

      const extension = fixtureExtension(slug);
      if (extension === null) {
        throw new Error(
          `fixture test/fixtures/${slug} has no positive/negative pair in one of ${FIXTURE_EXTENSIONS.join(", ")}`,
        );
      }

      for (const { name, expectedExit } of [
        { name: `positive${extension}`, expectedExit: 1 },
        { name: `negative${extension}`, expectedExit: 0 },
      ]) {
        checked += 1;
        if (!checkFixture({ slug, name, expectedExit, configPath, workDir })) {
          failures += 1;
        }
      }
    }
  } finally {
    rmSync(workRoot, { recursive: true, force: true });
  }

  console.log(`fixture gate: ${checked} files checked, ${failures} failures`);
  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
