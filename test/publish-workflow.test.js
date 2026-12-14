import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { repoRoot } from "./helpers/lint.mjs";

const workflowPath = path.join(repoRoot, ".github", "workflows", "publish.yml");
const guardPath = path.join(repoRoot, "scripts", "check-release-version.mjs");
const readmePath = path.join(repoRoot, "README.md");
const adrPath = path.join(
  repoRoot,
  "docs",
  "adr",
  "0005-releases-are-published-by-ci-with-provenance.md",
);
const packageVersion = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8")).version;

const readWorkflow = () => readFileSync(workflowPath, "utf8");

function runGuard(tag) {
  return spawnSync(process.execPath, [guardPath, tag], { cwd: repoRoot, encoding: "utf8" });
}

function indexOfOrFail(text, needle) {
  const index = text.indexOf(needle);
  assert.notEqual(index, -1, `the workflow does not contain ${needle}`);
  return index;
}

test("the publish workflow is triggered by a published release and by nothing else", () => {
  assert.ok(existsSync(workflowPath), "the publish workflow file does not exist");
  const workflow = readWorkflow();

  assert.match(workflow, /^on:\n(?:[ ]+.*\n)*?[ ]+release:\n[ ]+types: \[published\]$/m);
  assert.match(workflow, /^name: publish$/m);
  assert.doesNotMatch(workflow, /^\s+pull_request:/m, "a pull request must never publish");
  assert.doesNotMatch(workflow, /^\s+push:/m, "a push must never publish");
  assert.doesNotMatch(workflow, /^\s+workflow_dispatch:/m, "publishing must not be triggerable by hand");
});

test("the publish job holds an id token, publishes with provenance and stores no token", () => {
  const workflow = readWorkflow();
  // The file explains in comments which credentials it deliberately does not use, so the
  // negative assertions read the steps only, never the prose around them.
  const steps = workflow
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");

  assert.match(workflow, /^\s+id-token: write$/m);
  assert.match(workflow, /^\s+contents: read$/m);
  assert.match(workflow, /^\s+- run: npm publish --provenance --access public$/m);
  assert.doesNotMatch(steps, /secrets\./, "trusted publishing needs no repository secret");
  assert.doesNotMatch(steps, /NPM_TOKEN/, "trusted publishing needs no npm token");
  assert.doesNotMatch(steps, /NODE_AUTH_TOKEN/, "trusted publishing needs no node auth token");
  assert.match(steps, /registry-url: https:\/\/registry\.npmjs\.org/);
});

test("the publish workflow runs the same checks as ci before publishing", () => {
  const workflow = readWorkflow();
  const publishIndex = indexOfOrFail(workflow, "npm publish --provenance");

  for (const check of ["npm ci", "npm test", "npm run lint:fixture"]) {
    const checkIndex = indexOfOrFail(workflow, `- run: ${check}`);
    assert.ok(checkIndex < publishIndex, `${check} runs after the publish step`);
  }

  const guardIndex = indexOfOrFail(workflow, "scripts/check-release-version.mjs");
  assert.ok(guardIndex < publishIndex, "the release tag check runs after the publish step");
});

test("the release tag must name the package.json version", () => {
  const matching = runGuard(`v${packageVersion}`);
  assert.equal(matching.status, 0, matching.stderr);
  assert.equal(matching.stderr, "");
  assert.equal(matching.stdout, `release tag v${packageVersion} matches package.json version ${packageVersion}\n`);

  const stale = runGuard("v1.0.0");
  assert.equal(stale.status, 1);
  assert.equal(stale.stdout, "");
  assert.equal(
    stale.stderr,
    `release tag v1.0.0 names version 1.0.0 but package.json is ${packageVersion}; refusing to publish\n`,
  );

  const unprefixed = runGuard(packageVersion);
  assert.equal(unprefixed.status, 1);
  assert.equal(
    unprefixed.stderr,
    `release tag ${packageVersion} has no v prefix; expected v${packageVersion}\n`,
  );

  const empty = runGuard("");
  assert.equal(empty.status, 1);
  assert.equal(empty.stderr, "release tag is empty; refusing to publish\n");
});

test("the release flow is documented in the README and decided in ADR 0005", () => {
  const readme = readFileSync(readmePath, "utf8");
  const releasing = readme.split(/^## Releasing$/m)[1];
  assert.ok(releasing, "README.md has no ## Releasing section");
  const paragraph = releasing.split(/^## /m)[0];
  assert.match(paragraph, /publish\.yml/);
  assert.match(paragraph, /npm publish --provenance --access public/);
  assert.match(paragraph, /trusted publishing/);
  assert.match(paragraph, /dist\.attestations/);

  assert.ok(existsSync(adrPath), "ADR 0005 does not exist");
  const adr = readFileSync(adrPath, "utf8");
  assert.match(adr, /^## Decision$/m);
  assert.match(adr, /^## Alternatives rejected$/m);
});
