# Compass Nexus iQ

The public website for Compass Nexus iQ, Thiruvananthapuram. Three pages, and one for wrong addresses (`404.html`):

| Address | Page | Source |
| --- | --- | --- |
| `/` | AI & Digital Engineering: eight services and how we engineer agents with Claude | `site/` (Astro, GSAP, three.js) |
| `/privacy/` | What the site keeps about visitors | `site/src/pages/privacy.astro` |
| `/mobility/` | Intelligent Navigation: Compass Travel & Transportation, Opus 5.5 Special Edition | `mobility/index.html`, `assets/css/`, `assets/js/` |

The host serves this repository as plain files, with no build step, backend or
API keys. The home page is built on a developer's machine and committed.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Any static file server works.

## Change the home page

Services, the drifting lines of the second section, the example agents, the fields
beyond software (Mobility, Power, Logistics, vehicle research) and the contact
details are in `site/src/data/services.ts`. The pictures of those fields are in
`site/public/assets/home/fields/`.

```bash
cd site
npm install
npm run dev          # live preview
npm run build:root   # writes ../index.html, ../privacy/, ../404.html and ../assets/home/
```

Commit the source together with `index.html` and `assets/home/`. Do not edit
those two by hand: the next build replaces them.

How it moves:

- `scripts/dial.ts`: the compass the hero stands on: its scale, its letters and its perspective.
- `scripts/ring.ts`: the eight glass cards around the rim of that compass, one per service. They turn with it,
  can be dragged and have a pause button.
- `scripts/cloud.ts`: one cloud of dots (three.js) for the whole page. It starts as the compass in the hero,
  becomes a picture for each section and ends as the company name. A pointer or finger pushes it aside.
- `scripts/motion.ts`: decides which picture the dots draw, and moves the drifting lines with the scroll.

With reduced motion, or without WebGL or JavaScript, the same pictures and text stand still.

The pictures are our own 3D models. They are defined in `site/bake/models.js` and rendered into
`site/public/assets/home/dots/`; run this only after changing a model (needs Playwright with Chromium):

```bash
node bake/bake.mjs robot   # no name renders them all
```

## Structure

```
index.html            home page (built from site/)
assets/home/          files of the home page (built from site/)
site/                 source of the home page
mobility/index.html   travel page
assets/css/style.css  travel page styles (dark / light themes)
assets/js/main.js     travel page behaviour
assets/js/*.min.js    vendored libraries (GSAP + plugins, Lenis, three.js, Motion)
assets/img/           photography, logo, icons, social card
robots.txt, sitemap.xml, site.webmanifest
```

## URL flags

Travel page only (also accepted at `/`, which forwards them, like old `/#fleet` links):

- `?bg=light` / `?bg=dark` — force the background theme for a share link
- `?motion=1` — keep animations on even when the OS asks for reduced motion

## Version

`v1.0-opus` — travel page, snapshot of the Opus 5.5 Special Edition as published on
5 Oct 2026. Contains no Claude / Anthropic API integration.
