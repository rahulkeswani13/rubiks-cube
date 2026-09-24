/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const BARLOW_700 = "barlow-condensed-latin-700-normal";

type BundleAsset = {
  type: string;
  fileName: string;
};

function joinBase(base: string, file: string): string {
  const prefix = base.endsWith("/") ? base : `${base}/`;
  return `${prefix}${file.replace(/^\//, "")}`;
}

function barlowHref(bundle: Record<string, BundleAsset> | undefined, base: string): string | null {
  if (!bundle) {
    return joinBase(base, `node_modules/@fontsource/barlow-condensed/files/${BARLOW_700}.woff2`);
  }
  const asset = Object.values(bundle).find(
    (item) =>
      item.type === "asset" &&
      item.fileName.includes(BARLOW_700) &&
      item.fileName.endsWith(".woff2"),
  );
  if (!asset) {
    return null;
  }
  return joinBase(base, asset.fileName);
}

function preloadBarlow(): Plugin {
  let base = "/";
  return {
    name: "preload-barlow-condensed-700",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const href = barlowHref(ctx.bundle as Record<string, BundleAsset> | undefined, base);
        if (!href) {
          return undefined;
        }
        return [
          {
            tag: "link",
            injectTo: "head",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              crossorigin: "anonymous",
              href,
            },
          },
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadBarlow()],
  base: "./",
  worker: {
    format: "es",
  },
  optimizeDeps: {
    esbuildOptions: {
      target: "es2022",
    },
  },
  build: {
    target: "es2022",
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
