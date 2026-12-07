import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        include: ["src/**/*.test.{ts,tsx}"],
        // The content checks run every level's solution in real Python (Pyodide, WASM), which takes a moment.
        testTimeout: 60_000,
        hookTimeout: 60_000,
    },
    resolve: {
        alias: { "~": path.resolve(__dirname, "./src") },
    },
});
