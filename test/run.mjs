import { execFile } from "node:child_process";

/** Runs a program as Anur's runtime does for a plugin's `ctx.run`, never throwing for a non-zero exit. */
export function runWith(pathEnv) {
  return async (cmd, args, opts = {}) => {
    const PATH = await pathEnv();
    return new Promise((resolve) => {
      execFile(
        cmd,
        args,
        {
          cwd: opts.cwd,
          timeout: opts.timeoutMs ?? 120_000,
          env: { ...process.env, PATH, GIT_TERMINAL_PROMPT: "0", GH_PROMPT_DISABLED: "1" },
          maxBuffer: 16 * 1024 * 1024,
        },
        (err, stdout, stderr) => {
          const code = err && typeof err.code === "number" ? err.code : err ? 1 : 0;
          resolve({ code, stdout, stderr: stderr || (err && !stdout ? err.message : "") });
        },
      );
    });
  };
}
