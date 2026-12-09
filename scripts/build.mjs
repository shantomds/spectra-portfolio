// Builds the deployable site into dist/ — only the files the live site needs.
// Keeps _archive/, _demo/, docs, package files and dev configs off the web.
// Usage: npm run build
import { cpSync, rmSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");
const PUBLIC = ["index.html", "robots.txt", "css", "js", "projects", "assets"];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const entry of PUBLIC) {
  cpSync(join(root, entry), join(out, entry), { recursive: true });
}

// report size
let files = 0, bytes = 0;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else { files++; bytes += st.size; }
  }
};
walk(out);
console.log(`dist/ ready — ${files} files, ${(bytes / 1048576).toFixed(1)} MB`);
