import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

// Refuses a release whose tag does not name the version in package.json, so a mistyped
// tag or a forgotten version bump fails before anything reaches the registry.
// Usage: node scripts/check-release-version.mjs v1.1.0

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tag = process.argv[2] ?? process.env.GITHUB_REF_NAME ?? "";

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

if (tag === "") {
  fail("release tag is empty; refusing to publish");
}

if (!tag.startsWith("v")) {
  fail(`release tag ${tag} has no v prefix; expected v${tag}`);
}

const tagged = tag.slice(1);
const version = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8")).version;

if (tagged !== version) {
  fail(`release tag ${tag} names version ${tagged} but package.json is ${version}; refusing to publish`);
}

process.stdout.write(`release tag ${tag} matches package.json version ${version}\n`);
