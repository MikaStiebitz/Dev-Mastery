import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        include: ["src/**/*.test.{ts,tsx}"],
        // The content checks run every task's solution against the simulated server.
        testTimeout: 20_000,
    },
    resolve: {
        alias: { "~": path.resolve(__dirname, "./src") },
    },
});
