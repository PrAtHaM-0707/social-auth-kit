import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.js", "src/middlewares.js"],
  format: ["esm", "cjs"],
  outDir: "dist",
  clean: false,
  splitting: false,
  sourcemap: true,
  external: ["google-auth-library", "jose"],
  outExtension({ format }) {
    return {
      js: format === "cjs" ? ".cjs" : ".js"
    };
  }
});
