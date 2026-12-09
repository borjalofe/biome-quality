import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import Ajv2020 from "ajv/dist/2020.js";

import { repoRoot } from "./helpers/lint.mjs";

const schemaPath = path.join(repoRoot, "node_modules", "@biomejs", "biome", "manifest_schema.json");
const manifestPath = path.join(repoRoot, "biome-manifest.json");

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

/** Every `key -> package-relative file` pair declared by the manifest. */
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

test("biome-manifest.json validates against Biome's manifest schema", () => {
  const schema = readJson(schemaPath);
  const manifest = readJson(manifestPath);

  // The schema is draft 2020-12 and prints Rust integer formats such as
  // `uint8`, which ajv does not know; strict mode therefore stays off.
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);

  assert.ok(
    validate(manifest),
    `biome-manifest.json does not match the schema:\n${JSON.stringify(validate.errors, null, 2)}`,
  );
});

test("every manifest entry names an existing rule file and documentation page", () => {
  const manifest = readJson(manifestPath);
  const entries = manifestEntries(manifest);

  assert.ok(entries.length > 0, "the manifest must declare at least one rule");
  for (const { key, file } of entries) {
    const ruleFile = path.resolve(repoRoot, file);
    assert.ok(existsSync(ruleFile), `${key}: missing rule file ${file}`);

    const slug = path.basename(ruleFile, ".grit");
    assert.equal(ruleFile, path.join(repoRoot, "rules", `${slug}.grit`), `${key}: ${file}`);

    const docsFile = path.join(repoRoot, "docs", "rules", `${slug}.md`);
    assert.ok(existsSync(docsFile), `${key}: missing documentation page docs/rules/${slug}.md`);
  }
});
