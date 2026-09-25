import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve(import.meta.dirname, "..");
const limit = 180 * 1024;
const manifestPath = ["dist/.vite/manifest.json", "dist/manifest.json"]
  .map((file) => resolve(root, file))
  .find((file) => existsSync(file));

if (!manifestPath) {
  console.error("Missing the Vite manifest. Run npm run build first.");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const entries = Object.entries(manifest).filter(([, meta]) => meta.isEntry);
if (entries.length === 0) {
  console.error("The Vite manifest has no entry.");
  process.exit(1);
}

const routes = [
  { name: "welcome", src: "src/pages/Welcome.tsx" },
  { name: "learn", src: "src/pages/LearnPage.tsx" },
  { name: "solve", src: "src/pages/SolvePage.tsx" },
];

function isViewer(id, meta) {
  const src = `${id} ${meta.src ?? ""} ${meta.name ?? ""}`;
  return src.includes("node_modules/cubing/") || src.includes("node_modules/three/") || src.includes("three.module");
}

function gzipBytes(file) {
  return gzipSync(readFileSync(resolve(root, "dist", file))).length;
}

const htmlBytes = gzipBytes("index.html");
let failed = false;

for (const route of routes) {
  const pageId = Object.keys(manifest).find((id) => (manifest[id]?.src ?? id).endsWith(route.src));
  if (!pageId) {
    console.error(`No manifest entry for ${route.src}`);
    process.exit(1);
  }
  const seen = new Set();
  const files = new Set();

  function addChunk(id, followDynamic) {
    if (!id || seen.has(id)) {
      return;
    }
    seen.add(id);
    const meta = manifest[id];
    if (!meta || isViewer(id, meta)) {
      return;
    }
    if (meta.file && /\.(js|css)$/.test(meta.file)) {
      files.add(meta.file);
    }
    for (const file of meta.css ?? []) {
      files.add(file);
    }
    for (const child of meta.imports ?? []) {
      addChunk(child, followDynamic);
    }
    if (followDynamic) {
      for (const child of meta.dynamicImports ?? []) {
        addChunk(child, true);
      }
    }
  }

  for (const [id] of entries) {
    addChunk(id, false);
  }
  addChunk(pageId, true);

  const total = htmlBytes + [...files].reduce((sum, file) => sum + gzipBytes(file), 0);
  const kb = (total / 1024).toFixed(1);
  console.log(`${route.name} shell ${kb} KB gzipped${total <= limit ? "" : " (over)"}`);
  if (total > limit) {
    const ranked = [...files].map((file) => [file, gzipBytes(file)]).sort((left, right) => right[1] - left[1]);
    for (const [file, size] of ranked) {
      console.log(`  ${(size / 1024).toFixed(1)} KB  ${file}`);
    }
    failed = true;
  }
}

if (failed) {
  console.error(`Shell budget is ${limit / 1024} KB gzipped, excluding the cubing.js and three viewer chunks.`);
  process.exit(1);
}
