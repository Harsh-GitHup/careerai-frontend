import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(rootDir, ".test-dist");
const testFiles = [
  path.join(rootDir, "src", "__tests__", "unit.test.ts"),
  path.join(rootDir, "src", "__tests__", "integration.test.tsx"),
];

fs.rmSync(outDir, { recursive: true, force: true });

const builtFiles = [];
for (const entry of testFiles) {
  const name = path.basename(entry, path.extname(entry)).replace(/\.test$/, "");
  await build({
    root: rootDir,
    configFile: path.join(rootDir, "vite.config.ts"),
    logLevel: "silent",
    build: {
      outDir,
      emptyOutDir: false,
      ssr: entry,
      rollupOptions: {
        output: {
          entryFileNames: `${name}.test.mjs`,
        },
      },
    },
  });
  builtFiles.push(path.join(outDir, `${name}.test.mjs`));
}

const result = spawnSync(process.execPath, ["--test", ...builtFiles], {
  stdio: "inherit",
});

fs.rmSync(outDir, { recursive: true, force: true });
process.exit(result.status ?? 1);
