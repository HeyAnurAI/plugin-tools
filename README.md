# @anur/plugin-tools

Builds, releases and tests an Anur plugin, the same way for every plugin repo. New plugins start from [HeyAnurAI/plugin-template](https://github.com/HeyAnurAI/plugin-template), which uses it.

```json
"devDependencies": { "@anur/plugin-tools": "github:HeyAnurAI/plugin-tools#v1.0.0" }
```

- `anur-plugin build`: `dist/<id>-<version>.mjs` from `src/index.ts`.
- `anur-plugin release`: tests, builds, and makes the GitHub release `v<version>`, from a clean, pushed main and a version not yet out.
- `anur-plugin release --ci`: the same in GitHub Actions on a merge to main; a version already out is nothing to do.
- `import { runWith } from "@anur/plugin-tools/test"`: runs programs as Anur's `ctx.run` does, for tests.

A release reaches nobody by itself. Anur's feed names the version, then signs and publishes it.

A plugin that needs more at build time exports it from `plugin.config.mjs`:

```js
export default { define: async () => ({ __NAME__: JSON.stringify(value) }) };
```
