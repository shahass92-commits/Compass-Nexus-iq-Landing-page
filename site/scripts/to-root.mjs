/**
 * Puts the built pages where the host serves them: index.html, privacy/ and
 * 404.html at the repository root, and their files in assets/home/. Links become
 * relative, so the pages also work under a sub-path or a preview address. Only
 * 404.html keeps its links from the domain root: it is shown at any address.
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(site, "dist");
const root = join(site, "..");
const home = join(root, "assets", "home");

const page = (file, up) => {
  const html = readFileSync(join(dist, file), "utf8").replaceAll('"/assets/home/', `"${up}assets/home/`).replaceAll('href="/"', `href="${up || "./"}"`);
  if (/(?:src|href)="\/(?!\/)/.test(html)) throw new Error(`${file} still has a link that starts at the domain root`);
  return html;
};
const html = page("index.html", "");
const privacy = page("privacy/index.html", "../");

rmSync(home, { recursive: true, force: true });
cpSync(join(dist, "assets", "home"), home, { recursive: true });
for (const name of readdirSync(home).filter((n) => n.endsWith(".css"))) {
  const file = join(home, name);
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("url(/assets/home/", "url("));
}
writeFileSync(join(root, "index.html"), html);
mkdirSync(join(root, "privacy"), { recursive: true });
writeFileSync(join(root, "privacy", "index.html"), privacy);
cpSync(join(dist, "404.html"), join(root, "404.html"));
console.log("Copied index.html, privacy/, 404.html and assets/home/");
