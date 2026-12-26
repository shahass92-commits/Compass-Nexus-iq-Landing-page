# Compass Nexus iQ

The public website for Compass Nexus iQ, Thiruvananthapuram. Four pages, and one for wrong addresses (`404.html`):

| Address | Page | Source |
| --- | --- | --- |
| `/` | AI & Digital Engineering: eight services and how we engineer agents with Claude | `site/` (Astro, GSAP, three.js) |
| `/agent-engineering/` | An agent taken apart and built again in 3D, as you scroll | `agent-engineering/` (GSAP, three.js) |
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
- `scripts/sign.ts` and `components/Sign.astro`: the blue bar on the agent's ear. It stands up as an antenna, then
  turns, changing colour, into the gap of the Q and lights up: when the agent's card reaches the front of the hero,
  and when its section is reached.
- `scripts/launch.ts`: the rocket after the Design section. It leaves in fire and smoke and is built again from the
  ground up. A click or a tap sends it off once more.
- `scripts/motion.ts`: decides which picture the dots draw, and moves the drifting lines with the scroll. All services
  share one sheet of glass that stays in place: it stands beside the words, or above them on a phone, and the name of
  the service is written on it letter by letter.

With reduced motion, or without WebGL or JavaScript, the same pictures and text stand still. On a device that asks for
less motion the button in the hero starts it all the same, and the browser remembers that choice.

The pictures are our own 3D models, built and lit in Blender without opening it:

- `site/bake/agent.py`: the agent, its iQ jacket and the ear that is the ring of the Q
- `site/bake/things.py`: everything else, from the compass to the rocket
- `site/bake/screens.py`: what stands on the screens of the laptop, the tablet and the phone
- `site/bake/kit.py`, `studio.py`: shapes and materials; lights and camera

They are rendered into `site/public/assets/home/dots/`. Run this only after changing a model (about a minute each):

```bash
cd site
python3.11 -m venv bake/venv
bake/venv/bin/pip install bpy==4.5.18 pillow numpy fonttools brotli
bake/venv/bin/python bake/bake.py agent agent-card   # no name renders them all
```

The world map in `site/bake/land-110m.json` is Natural Earth data (public domain) in the form of the `world-atlas` package (ISC).

## Change the agent engineering page

`agent-engineering/` is plain files with no build step: edit them in place. The words are in `index.html`, the looks in
`page.css`. `js/page.js` ties the scenes to the scroll; `js/stage.js` holds the 3D scene and, in its `PIECES` table, where
each of the 33 pieces of the agent stands when it is taken apart. The robot is the one from `site/bake/agent.py`, with
parts added inside it, exported from Blender to `model/`; the scripts for those added parts are not in this repository. With reduced motion, without WebGL 2 or if a script fails, the
page shows the same words with still pictures from `img/`.

## Structure

```
index.html            home page (built from site/)
assets/home/          files of the home page (built from site/)
site/                 source of the home page
agent-engineering/    agent engineering page, with its own scripts, model, fonts and pictures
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
