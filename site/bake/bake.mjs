/**
 * Photographs the models for the page: node bake/bake.mjs [name …]
 * Writes a colour picture and a depth picture of each to public/assets/home/dots/.
 * Needs Playwright with Chromium, which is not a dependency of the site itself.
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const site = fileURLToPath(new URL("..", import.meta.url));
const out = join(site, "public/assets/home/dots");
mkdirSync(out, { recursive: true });
const types = { ".js": "text/javascript", ".html": "text/html" };
const server = createServer((q, r) => {
  const file = join(site, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!file.startsWith(site) || !existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(r);
}).listen(0);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(e.message));
page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.goto(`http://localhost:${server.address().port}/bake/studio.html`);
await page.waitForFunction("window.ready");
const names = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate("window.names");
for (const name of names) {
  // Shrinking from a large render is what smooths the edges.
  const [color, depth] = await page.evaluate(async (name) => {
    const shrink = async (url, size, type, q) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = new OffscreenCanvas(size, size);
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, size, size);
      const b = new Uint8Array(await (await c.convertToBlob({ type, quality: q })).arrayBuffer());
      return btoa(Array.from(b, (x) => String.fromCharCode(x)).join(""));
    };
    return [await shrink(window.shoot(name, false), 480, "image/webp", 0.82), await shrink(window.shoot(name, true), 160, "image/webp", 0.8)];
  }, name);
  writeFileSync(join(out, `${name}.webp`), Buffer.from(color, "base64"));
  writeFileSync(join(out, `${name}-depth.webp`), Buffer.from(depth, "base64"));
  console.log(name, Math.round((color.length * 3) / 4096), "KB");
}
await browser.close();
server.close();
