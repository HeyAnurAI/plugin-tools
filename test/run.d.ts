import type { PluginContext } from "@anur/plugin-api";

/** Runs a program as Anur's runtime does for a plugin's `ctx.run`, never throwing for a non-zero exit. */
export function runWith(pathEnv: () => Promise<string>): PluginContext["run"];
