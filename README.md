# Compass Nexus iQ

The public website for Compass Nexus iQ, Thiruvananthapuram. Two pages:

| Address | Page | Source |
| --- | --- | --- |
| `/` | AI & Digital Engineering: eight services as a 3D solar system | `site/` (Astro, GSAP, three.js) |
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

Services, text, the four steps of the dot section and contact details are in
`site/src/data/services.ts`. The dots themselves are in `site/src/scripts/scene/dots.ts`.

```bash
cd site
npm install
npm run dev          # live preview
npm run build:root   # writes ../index.html and ../assets/home/
```

Commit the source together with `index.html` and `assets/home/`. Do not edit
those two by hand: the next build replaces them.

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

Home page: `?sky=day` / `?sky=night`.

Travel page (also accepted at `/`, which forwards them, like old `/#fleet` links):

- `?bg=light` / `?bg=dark` — force the background theme for a share link
- `?motion=1` — keep animations on even when the OS asks for reduced motion

## Version

`v1.0-opus` — travel page, snapshot of the Opus 5.5 Special Edition as published on
5 Oct 2026. Contains no Claude / Anthropic API integration.
