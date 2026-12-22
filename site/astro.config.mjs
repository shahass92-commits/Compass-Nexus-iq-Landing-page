import { defineConfig } from "astro/config";

// The host serves this repository as plain files, so the built page is copied
// to the repository root by scripts/to-root.mjs (npm run build:root).
export default defineConfig({
  site: "https://www.compassnai.com",
  devToolbar: { enabled: false },
  build: { assets: "assets/home", inlineStylesheets: "never" },
});
