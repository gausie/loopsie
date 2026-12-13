import babel from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import resolve from "@rollup/plugin-node-resolve";
import type { Plugin } from "rollup";

import { readFileSync } from "node:fs";

const watch = process.argv.includes("--watch") || process.argv.includes("-w");

// Mafia reads this from the root of the release branch, which is just dist
const dependencies = (): Plugin => ({
  name: "dependencies",
  buildStart() {
    this.addWatchFile("dependencies.txt");
  },
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "dependencies.txt",
      source: readFileSync("dependencies.txt", "utf8"),
    });
  },
});

const baseSettings = {
  output: {
    dir: "dist",
    format: "cjs",
    entryFileNames: "[name].js",
    chunkFileNames: "[name].js",
    exports: "auto",
  },

  external: ["kolmafia"],

  plugins: [
    resolve({
      extensions: [".js", ".ts"],
    }),

    commonjs(),

    babel({
      babelHelpers: "bundled",
      extensions: [".js", ".ts"],
      babelrc: false,
      presets: [
        [
          "@babel/preset-env",
          {
            targets: {
              rhino: "1.8.0",
            },
          },
        ],
        "@babel/preset-typescript",
      ],
    }),

    dependencies(),
  ],

  watch: watch
    ? {
        clearScreen: false,
      }
    : undefined,
};

export default [
  { "scripts/loopsie/loopsie": "src/main.ts" },
  { "relay/relay_loopsie": "src/relay.ts" },
].map((input) => ({
  input,
  ...baseSettings,
}));
