import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["esm"],
  target: "node20",
  platform: "node",
  // Inline workspace packages (shipped as raw .ts) into the bundle.
  // Everything else stays external and is resolved from node_modules at runtime.
  noExternal: [/^@ridon\//],
  clean: true,
  sourcemap: true,
  splitting: false,
  // Shim CommonJS require() for deps (e.g. ws) that call it under our ESM output.
  banner: {
    js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);",
  },
});
