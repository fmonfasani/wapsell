import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ignored = new Set(["node_modules", "build", ".cache", ".react-router", "coverage", ".git"]);
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const replacements = [
  ["@remix-run/react", "react-router"],
  ["@remix-run/node", "react-router"],
];

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) await visit(path.join(directory, entry.name));
      continue;
    }
    if (!extensions.has(path.extname(entry.name))) continue;
    const file = path.join(directory, entry.name);
    let source = await readFile(file, "utf8");
    const original = source;
    for (const [from, to] of replacements) source = source.replaceAll(from, to);
    if (source !== original) {
      await writeFile(file, source);
      process.stdout.write(`Migrated imports: ${file}\n`);
    }
  }
}

await visit(process.cwd());
