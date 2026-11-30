#!/usr/bin/env node

// Fails when upstream changes the pstack role list and the Droid adapter still names the old one.
// The Droid tree is generated, so a renamed or added role would otherwise ship a stale adapter:
// skills read the new role while pstack/docs/harness/droid.md still describes the old set.
//
// Upstream still writes a Cursor rule; the Droid adapter rewrites that step for ~/.factory/pstack-models.md.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SETUP = join(ROOT, "pstack/skills/setup-pstack/SKILL.md");
const ADAPTER = join(ROOT, "pstack/docs/harness/droid.md");
const SETUP_HEADING = "### 5. Write the rule";
const ADAPTER_HEADING = "## Roles";

// Frontmatter keys sit in the same fenced block as the roles upstream writes.
const META = new Set(["name", "description", "alwaysApply", "budget", "defaults", "license", "author", "version"]);
const ROLE = /^([a-z][a-z0-9]*(?:[ ,-]+[a-z0-9]+)*): /gm;

function fencedBlock(text, heading) {
  const start = text.indexOf(heading);
  if (start === -1) return undefined;
  const open = text.indexOf("```", start);
  if (open === -1) return undefined;
  const close = text.indexOf("```", open + 3);
  if (close === -1) return undefined;
  return text.slice(open + 3, close);
}

function roles(path, heading) {
  const block = fencedBlock(readFileSync(path, "utf8"), heading);
  if (block === undefined) return undefined;
  return [...block.matchAll(ROLE)].map((match) => match[1].trim()).filter((key) => !META.has(key));
}

const upstream = roles(SETUP, SETUP_HEADING);
const droid = roles(ADAPTER, ADAPTER_HEADING);

if (!upstream?.length) {
  console.error(`FAIL cannot read the role list from ${SETUP} under "${SETUP_HEADING}"`);
  process.exit(1);
}
if (!droid?.length) {
  console.error(`FAIL cannot read the Droid role list from ${ADAPTER} under "${ADAPTER_HEADING}"`);
  process.exit(1);
}

const missing = upstream.filter((role) => !droid.includes(role));
const extra = droid.filter((role) => !upstream.includes(role));

if (missing.length || extra.length) {
  console.error("FAIL the Droid adapter's role list no longer matches upstream setup-pstack");
  console.error(`  upstream: ${upstream.join(", ")}`);
  console.error(`  adapter:  ${droid.join(", ")}`);
  if (missing.length) console.error(`  missing from the adapter: ${missing.join(", ")}`);
  if (extra.length) console.error(`  retired from upstream:    ${extra.join(", ")}`);
  console.error(`Update ${ADAPTER} under "${ADAPTER_HEADING}", run \`node scripts/generate-pstack-harness-trees.mjs\`, and commit the tree.`);
  process.exit(1);
}

console.log(`Droid adapter roles match upstream: ${upstream.length} roles`);
