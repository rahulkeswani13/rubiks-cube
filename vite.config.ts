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

function optionalFontDisplay(): Plugin {
  return {
    name: "optional-font-display",
    transform(code, id) {
      if (!id.includes("@fontsource") || !id.endsWith(".css")) {
        return undefined;
      }
      return code.replaceAll("font-display: swap", "font-display: optional");
    },
  };
}

function preloadRouteChunks(): Plugin {
  return {
    name: "preload-route-chunks",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const bundle = ctx.bundle as Record<string, BundleAsset> | undefined;
        if (!bundle) {
          return undefined;
        }
        const pick = (prefix: string) =>
          Object.values(bundle).find(
            (item) => item.type === "chunk" && item.fileName.split("/").pop()?.startsWith(prefix),
          )?.fileName;
        const files = {
          welcome: pick("Welcome-"),
          learn: pick("LearnPage-"),
          solve: pick("SolvePage-"),
          mat: pick("MatWell-"),
          header: pick("AppHeader-"),
        };
        if (!files.welcome || !files.learn || !files.solve || !files.mat || !files.header) {
          return undefined;
        }
        const href = (file: string) => joinBase("/", file);
        return [
          {
            tag: "script",
            injectTo: "head",
            children: `var files=${JSON.stringify({
              welcome: href(files.welcome),
              learn: href(files.learn),
              solve: href(files.solve),
              mat: href(files.mat),
              header: href(files.header),
            })};var path=location.pathname;var list=path.indexOf("/solve/")===0?[files.solve,files.header,files.mat]:path.indexOf("/learn/")===0?[files.learn,files.header,files.mat]:[files.welcome,files.mat];for(var i=0;i<list.length;i++){var link=document.createElement("link");link.rel="modulepreload";link.href=list[i];document.head.appendChild(link);}`,
          },
        ];
      },
    },
  };
}

function omitEmptySiteUrl(): Plugin {
  return {
    name: "omit-empty-site-url",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        return html
          .replace(/%VITE_APP_NAME%/g, "Rubik’s Cube Workbench")
          .replace(/\n\s*<link rel="canonical" href="(?:|%VITE_SITE_URL%)" \/>/g, "")
          .replace(/\n\s*<meta property="og:url" content="(?:|%VITE_SITE_URL%)" \/>/g, "")
          .replace(/%VITE_SITE_URL%\/?/g, "/");
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), optionalFontDisplay(), preloadBarlow(), preloadRouteChunks(), omitEmptySiteUrl()],
  base: "/",
  worker: {
    format: "es",
  },
  build: {
    target: "es2022",
    manifest: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/engine/**/*.ts", "src/solve/**/*.ts"],
      exclude: ["**/*.test.ts"],
      thresholds: {
        lines: 90,
        "src/engine/**": { lines: 90 },
        "src/solve/**": { lines: 90 },
      },
    },
  },
});
