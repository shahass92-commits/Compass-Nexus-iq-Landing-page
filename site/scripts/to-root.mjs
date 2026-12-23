/**
 * Puts the built home page where the host serves it: index.html at the
 * repository root and its files in assets/home/. Links become relative, so the
 * page also works under a sub-path or a preview address.
 */
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(site, "dist");
const root = join(site, "..");
const home = join(root, "assets", "home");

const html = readFileSync(join(dist, "index.html"), "utf8").replaceAll('"/assets/home/', '"assets/home/');
if (/(?:src|href)="\/(?!\/)/.test(html)) throw new Error("index.html still has a link that starts at the domain root");

rmSync(home, { recursive: true, force: true });
cpSync(join(dist, "assets", "home"), home, { recursive: true });
for (const name of readdirSync(home).filter((n) => n.endsWith(".css"))) {
  const file = join(home, name);
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("url(/assets/home/", "url("));
}
writeFileSync(join(root, "index.html"), html);
console.log("Copied the home page to index.html and assets/home/");
