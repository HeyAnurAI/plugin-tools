#!/usr/bin/env node
/**
 * Builds and releases an Anur plugin, the same way for every plugin repo.
 *
 *   anur-plugin build          dist/<id>-<version>.mjs from src/index.ts
 *   anur-plugin release        tests, builds, and makes the GitHub release v<version>,
 *                              from a clean, pushed main and a version not yet out
 *   anur-plugin release --ci   the same in GitHub Actions on a merge to main: a version
 *                              already out is nothing to do, not a failure
 *
 * A release reaches nobody by itself: Anur's feed (HeyAnurAI/plugin-feed) names
 * the version in its plugins.json, then signs and publishes it.
 *
 * A plugin that needs more at build time exports it from plugin.config.mjs:
 *   export default { define: async () => ({ __NAME__: JSON.stringify(value) }) }
 * Each is put into the built file where the name appears, as rolldown's `define`.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build as bundle } from "rolldown";

const root = process.cwd();
const [cmd, ...flags] = process.argv.slice(2);
const ci = flags.includes("--ci");

const manifest = JSON.parse(readFileSync(path.join(root, "manifest.json"), "utf8"));
const file = path.join(root, "dist", `${manifest.id}-${manifest.version}.mjs`);
const sh = (bin, ...args) => execFileSync(bin, args, { cwd: root, encoding: "utf8" }).trim();
const tag = `v${manifest.version}`;

async function build() {
  const config = path.join(root, "plugin.config.mjs");
  const extra = existsSync(config)
    ? ((await import(pathToFileURL(config).href)).default ?? {})
    : {};
  const define = extra.define ? await extra.define() : {};
  mkdirSync(path.dirname(file), { recursive: true });
  await bundle({
    input: path.join(root, "src", "index.ts"),
    platform: "node",
    logLevel: "silent",
    ...(Object.keys(define).length ? { transform: { define } } : {}),
    output: { file, format: "esm" },
  });
  console.log(`Built ${path.relative(root, file)}`);
}

function out() {
  return Boolean(
    sh("git", "tag", "--list", tag) || sh("git", "ls-remote", "--tags", "origin", tag),
  );
}

async function release() {
  if (sh("git", "status", "--porcelain")) throw new Error("Commit or drop your changes first.");
  sh("git", "fetch", "-q", "origin", "main", "--tags");
  if (sh("git", "rev-parse", "HEAD") !== sh("git", "rev-parse", "origin/main"))
    throw new Error("Release from main as pushed: pull or push first.");
  if (out()) {
    if (ci) {
      console.log(`${tag} is out already: nothing to release.`);
      return;
    }
    throw new Error(`${tag} is out already: bump "version" in manifest.json.`);
  }
  execFileSync("pnpm", ["test"], { cwd: root, stdio: "inherit" });
  await build();
  execFileSync(
    "gh",
    [
      "release",
      "create",
      tag,
      file,
      "manifest.json",
      "--title",
      `${manifest.name} ${manifest.version}`,
      "--notes",
      "",
    ],
    { cwd: root, stdio: "inherit" },
  );
  console.log(
    `✓ Released ${manifest.id} ${manifest.version}: name it in HeyAnurAI/plugin-feed's plugins.json.`,
  );
}

if (cmd === "build") await build();
else if (cmd === "release") await release();
else {
  console.log("Usage: anur-plugin build | anur-plugin release [--ci]");
  process.exit(1);
}
