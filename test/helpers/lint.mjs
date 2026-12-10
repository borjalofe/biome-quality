// Shared helpers for the tests: they run the pinned Biome binary and turn its
// JSON reporter output into the small shape the assertions need.

import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

/** Absolute path of the repository root. */
export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Absolute path of the Biome executable pinned in devDependencies. */
export const biomeBinary = require.resolve("@biomejs/biome/bin/biome");

/** Absolute path inside `test/fixtures/`, for example `no-equals-in-for-termination`. */
export function fixturePath(...segments) {
  return path.join(repoRoot, "test", "fixtures", ...segments);
}

function normalizeDiagnostic(diagnostic, cwd) {
  const reported = diagnostic?.location?.path ?? "";
  const file = path.isAbsolute(reported) ? reported : path.resolve(cwd, reported);
  return {
    category: diagnostic?.category,
    // The JSON reporter prints its severity enum: a plugin `warn` arrives as
    // `warning` and a plugin `info` arrives as `info`.
    severity: diagnostic?.severity,
    file,
    line: diagnostic?.location?.start?.line ?? null,
    endLine: diagnostic?.location?.end?.line ?? null,
    message: typeof diagnostic?.message === "string" ? diagnostic.message : "",
  };
}

/**
 * Lints `files` with the pinned Biome and returns the exit code plus the
 * parsed diagnostics of the JSON reporter.
 */
export function runLint({ files, args = [], cwd = repoRoot, configPath } = {}) {
  const cliArgs = [biomeBinary, "lint", "--reporter=json"];
  if (configPath) {
    cliArgs.push(`--config-path=${configPath}`);
  }
  cliArgs.push(...args, ...files);
  const result = spawnSync(process.execPath, cliArgs, { cwd, encoding: "utf8" });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  let report = { diagnostics: [] };
  if (stdout.trim().length > 0) {
    try {
      report = JSON.parse(stdout);
    } catch {
      throw new Error(`Biome did not print JSON (exit ${result.status}):\n${stdout}\n${stderr}`);
    }
  }
  return {
    status: result.status,
    stdout,
    stderr,
    diagnostics: (report.diagnostics ?? []).map((diagnostic) =>
      normalizeDiagnostic(diagnostic, cwd),
    ),
  };
}

/** Lints one fixture file of one rule slug and returns exit code and diagnostics. */
export function lintFixture(slug, file, options = {}) {
  return runLint({ ...options, files: [fixturePath(slug, file)] });
}

/** Sorted, de-duplicated lines of the reported diagnostics. */
export function diagnosticLines(diagnostics) {
  return [...new Set(diagnostics.map((diagnostic) => diagnostic.line))].sort(
    (left, right) => left - right,
  );
}
