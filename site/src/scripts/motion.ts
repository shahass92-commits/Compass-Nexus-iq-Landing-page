import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import type { Cloud, StopSpec } from "./cloud";
import { dial, paintDial } from "./dial";
import { initRing } from "./ring";
import places from "../data/places.json";
import type { Site } from "./launch";
import type { Place } from "./sign";

gsap.registerPlugin(SplitText);
const $ = <T extends HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!;
const $$ = <T extends HTMLElement>(q: string, from: ParentNode = document) => [...from.querySelectorAll<T>(q)];
const clamp = gsap.utils.clamp(0, 1);
const root = document.documentElement;
/** The words stand beside the glass; otherwise they pass below it. */
const wide = matchMedia("(min-width: 700px) and (min-aspect-ratio: 6/5)");

export function initMotion() {
  const still = root.classList.contains("still");
  const ring = initRing(still);
  if (!still) arrive(ring);

  /* ------------------------------------------- where the dots stand, and when */
  const stageOf = (el: HTMLElement) => $("[data-stage-picture]", el.closest<HTMLElement>("[data-track]")!);
  interface Hold {
    /** Its height on the page is how long the picture is held. */
    anchor: HTMLElement;
    from: number;
    to: number;
  }
  const holds: Hold[] = [{ anchor: $("[data-hero]"), from: 0, to: 0 }];
  const specs: StopSpec[] = [{ kind: "dial", box: () => $("[data-hero]"), plane: ring.plane }];
  $$("[data-stop]").forEach((el) => {
    const service = el.matches("[data-service]");
    const own = $("[data-picture]", el) ?? el;
    const src = own.querySelector("img")?.src;
    // The rocket and its pad are two pictures, so that one can leave the other.
    const flies = el.matches("[data-launch]");
    specs.push({
      kind: el.dataset.stop as StopSpec["kind"],
      box: () => (service ? stageOf(el) : own),
      src: flies ? src!.replace("rocket", "rocket-pad") : src,
      launch: flies ? { ...(places["rocket-ship"] as unknown as Site), ship: src!.replace("rocket", "rocket-ship") } : undefined,
      sign: own.querySelector(".sign") ? (places.agent as unknown as Place) : undefined,
    });
    holds.push({ anchor: el, from: 0, to: 0 });
  });
  let cloud: Cloud | null = null;
  /** Whether the glass shows the pictures themselves: until the dots are there, and where they cannot be. */
  let flat = true;

  /* ------------------------------------------------------------ drifting lines */
  interface Line {
    el: HTMLElement;
    y: number;
    free: number;
    at: number;
    sway: number;
  }
  let lines: Line[] = [];

  const heads = still ? [] : $$(".service .head, .agents .head, .beyond .head");
  for (const h of heads) {
    let i = 0;
    for (const line of $$("[data-line]", h))
      line.replaceChildren(...[...line.textContent!].map((c) => Object.assign(document.createElement("span"), { className: "c", textContent: c, style: `--i:${i++}` })));
  }

  let vh = innerHeight;
  /** Where the glass ends when it stands above the words; 0 when it stands beside them. */
  let lid = 0;
  const measure = () => {
    vh = innerHeight;
    const end = root.scrollHeight - vh;
    lid = wide.matches ? 0 : tracks[0]!.stage.offsetHeight;
    holds.forEach((h, i) => {
      const r = h.anchor.getBoundingClientRect();
      const top = r.top + scrollY;
      const slack = Math.min(r.height, vh) / 2 - vh / 2;
      h.from = Math.min(end, top + slack - vh * 0.16);
      h.to = Math.min(end, top + r.height - vh - slack + vh * 0.16);
      if (lid && h.anchor.matches("[data-service]")) {
        // Below the glass: a picture has formed when its heading is half-way up the free space, and goes when its last line is.
        h.from = Math.min(end, top - lid - (vh - lid) * 0.42);
        h.to = Math.min(end, top + r.height - lid - (vh - lid) * 0.95);
      }
      if (!i) h.from = 0;
      // Leave room to travel: a picture never starts before the last one ended.
      else if (h.from < holds[i - 1]!.to + vh * 0.12) {
        const mid = (h.from + holds[i - 1]!.to) / 2;
        holds[i - 1]!.to = mid - vh * 0.06;
        h.from = mid + vh * 0.06;
      }
      h.to = Math.max(h.to, h.from);
    });
    lines = still
      ? []
      : $$("[data-line]").map((el) => {
          const r = el.getBoundingClientRect();
          const verse = !!el.closest(".verse");
          return {
            el,
            y: r.top + scrollY + r.height / 2,
            free: Math.max(0, el.parentElement!.clientWidth - el.offsetWidth),
            at: Number(el.style.getPropertyValue("--at")),
            sway: verse ? 0.95 : 0.5,
          };
        });
    cloud?.measure();
    update();
    for (const box of $$("[data-word]")) {
      const name = $$(":scope > span", box).at(-1);
      const stop = box.querySelector("i");
      if (name && stop && !gsap.isTweening(stop)) gsap.set(stop, { x: name.offsetWidth });
    }
  };

  /* -------------------------------------------------------- one pass per scroll */
  const tracks = $$("[data-track]").map((el) => ({ el, stage: $("[data-stage]", el), list: $$("[data-service]", el) }));
  const dock = $("[data-switch]");
  const links = $$<HTMLAnchorElement>("a", dock);
  let current = "";
  const pictures = new Map(tracks.map((t) => [t, ""]));

  function update() {
    const y = scrollY;
    let i = holds.length - 1;
    while (i > 0 && y < holds[i]!.from) i--;
    const b = holds[i + 1];
    const place = b && y > holds[i]!.to ? i + clamp((y - holds[i]!.to) / Math.max(1, b.from - holds[i]!.to)) : i;
    cloud?.at(place);
    const nearest = holds[Math.round(place)]!.anchor;
    for (const h of heads) {
      const top = h.getBoundingClientRect().top;
      if (top < vh * 0.88) h.classList.add("wrote");
      else if (top > vh) h.classList.remove("wrote");
    }
    for (const l of lines) {
      const n = (l.y - y) / vh;
      if (n < -0.2 || n > 1.2) continue;
      // Lines low on the screen stand to the left, high ones to the right, each a little out of step.
      const at = clamp(l.at + (0.5 - n) * l.sway);
      const near = clamp((1 - n) / 0.17);
      l.el.style.transform = `translate3d(${(at * l.free).toFixed(1)}px,0,0)`;
      l.el.style.opacity = near.toFixed(3);
      l.el.style.filter = near < 1 ? `blur(${((1 - near) * 11).toFixed(1)}px)` : "none";
    }
    for (const t of tracks) {
      // The words, the light and the name in the glass follow the dots.
      const now = t.list.includes(nearest) ? nearest : t.list.reduce((best, s) => (s.getBoundingClientRect().top < vh * 0.5 ? s : best), t.list[0]!);
      if (lid)
        for (const s of t.list) {
          const r = s.getBoundingClientRect();
          if (r.top < vh && r.bottom > 0) s.style.setProperty("--cut", `${Math.max(-60, lid - r.top).toFixed(1)}px`);
        }
      if (pictures.get(t) !== now.id) {
        const back = t.list.indexOf(now) < t.list.findIndex((s) => s.id === pictures.get(t));
        pictures.set(t, now.id);
        write($("[data-word]", t.stage), now.dataset.name!, back, still);
        t.stage.style.setProperty("--tint", now.style.getPropertyValue("--tint"));
        // Without the dots the glass shows the picture itself; the copy needs ids of its own.
        if (flat) $("[data-stage-picture]", t.el).innerHTML = $("[data-picture]", now).innerHTML.replace(/\b(light|bar)-agent/g, "$1-stage");
        if (t.list.length > 1) mark(now.dataset.partOf ?? now.id);
      }
      if (t.list.length > 1) {
        const r = t.el.getBoundingClientRect();
        dock.toggleAttribute("data-in", r.top < vh * 0.45 && r.bottom > vh * 0.75);
      }
    }
  }
  function mark(id: string) {
    current = id;
    links.forEach((a) => (a.hash === `#${id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    slide(dock, links.find((a) => a.hash === `#${id}`));
  }

  let queued = 0;
  const onScroll = () => {
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0;
        update();
      });
  };
  addEventListener("scroll", onScroll, { passive: true });
  let wait = 0;
  new ResizeObserver(() => {
    clearTimeout(wait);
    wait = window.setTimeout(() => {
      measure();
      if (current) mark(current);
      const tab = $("[data-tabs] [aria-selected=true]");
      slide(tab.parentElement!, tab);
    }, 90);
  }).observe(document.body);
  measure();
  void document.fonts.ready.then(measure);
  initTabs(still);

  /* ------------------------------------------------------------------- the dots */
  const plain = () => {
    // No cloud: the dial is painted on a plain canvas, and the glass still needs its picture.
    const paper = document.createElement("canvas");
    paper.className = "paper";
    paper.setAttribute("aria-hidden", "true");
    $("[data-hero]").prepend(paper);
    void document.fonts.ready.then(() => {
      const dots = dial(innerWidth < 760);
      ring.onTurn(() => paintDial(paper, ring.plane, dots));
    });
    pictures.forEach((_v, t) => pictures.set(t, ""));
    update();
  };
  if (still) return plain();
  const canvas = $<HTMLCanvasElement>("#ink");
  void import("./cloud")
    .then((m) => m.createCloud(canvas, specs))
    .then((c) => {
      if (!c) return plain();
      cloud = c;
      flat = false;
      root.classList.add("dots");
      ring.onTurn(() => c.turn());
      measure();
      const put = (e: { clientX: number; clientY: number }) => c.point(e.clientX, e.clientY, true);
      const away = () => c.point(-9999, -9999, false);
      addEventListener("pointermove", (e) => e.pointerType !== "touch" && put(e), { passive: true });
      root.addEventListener("pointerleave", away);
      addEventListener("click", (e) => !(e.target as Element).closest("a, button") && c.press(e.clientX, e.clientY));
      // Touch events keep coming while the page is being scrolled; pointer events do not.
      addEventListener("touchstart", (e) => put(e.touches[0]!), { passive: true });
      addEventListener("touchmove", (e) => put(e.touches[0]!), { passive: true });
      addEventListener("touchend", away, { passive: true });
      addEventListener("touchcancel", away, { passive: true });
    })
    .catch(plain);
}

/** Write a name on the glass, letter by letter, while the last one lifts off. The full stop is a dot that hops along. */
function write(box: HTMLElement, name: string, back: boolean, still: boolean) {
  const old = $$(":scope > span", box);
  if (old.at(-1)?.dataset.name === name) return;
  const next = document.createElement("span");
  next.dataset.name = name;
  next.append(...[...name].map((c) => Object.assign(document.createElement("b"), { textContent: c === " " ? "\u00a0" : c })));
  box.append(next);
  const stop = box.querySelector("i") ?? box.appendChild(document.createElement("i"));
  const x = next.offsetWidth;
  if (still || !old.length || !old.at(-1)!.dataset.name) {
    old.forEach((o) => o.remove());
    gsap.set(stop, { x });
    return;
  }
  const way = back ? -1 : 1;
  for (const o of old) {
    gsap.killTweensOf(o.children);
    gsap.to(o.children, { yPercent: -70 * way, opacity: 0, filter: "blur(9px)", duration: 0.32, stagger: 0.018, ease: "power2.in", onComplete: () => o.remove() });
  }
  gsap.fromTo(
    next.children,
    { yPercent: 85 * way, rotationX: -70 * way, opacity: 0, filter: "blur(10px)" },
    { yPercent: 0, rotationX: 0, opacity: 1, filter: "blur(0px)", duration: 0.75, stagger: 0.06, delay: 0.16, ease: "power3.out" },
  );
  gsap.to(stop, { x, duration: 0.5 + name.length * 0.06, delay: 0.12, ease: "power2.inOut", overwrite: true });
  gsap.fromTo(stop, { y: 0 }, { keyframes: { y: [0, -16, 0, -6, 0] }, duration: 0.6, delay: 0.3 + name.length * 0.06, ease: "power1.inOut" });
}

/** Move the polished thumb of a glass switch under the chosen item. */
function slide(box: HTMLElement, to?: HTMLElement) {
  if (!to) return;
  box.style.setProperty("--x", `${to.offsetLeft}px`);
  box.style.setProperty("--w", `${to.offsetWidth}px`);
}

function initTabs(still: boolean) {
  const list = $("[data-tabs]");
  const tabs = $$<HTMLButtonElement>("[role=tab]", list);
  const pick = (tab: HTMLButtonElement, focus = false) => {
    if (tab.getAttribute("aria-selected") === "true") return;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")!)!.toggleAttribute("data-on", on);
    });
    slide(list, tab);
    if (focus) tab.focus();
    if (still) return;
    // The agent is put together again, part by part.
    const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
    gsap.fromTo($$(".goal > *", panel), { opacity: 0, y: 12, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.5, stagger: 0.06, ease: "power3.out", clearProps: "all" });
    gsap.fromTo($$("[data-part]", panel), { opacity: 0, x: 46 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.07, ease: "power3.out", clearProps: "all" });
  };
  list.addEventListener("click", (e) => {
    const t = (e.target as Element).closest<HTMLButtonElement>("[role=tab]");
    if (t) pick(t);
  });
  list.addEventListener("keydown", (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    pick(tabs[(to + tabs.length) % tabs.length]!, true);
  });
  slide(list, tabs[0]);
}

/** The one arranged moment: the headline comes into focus as the ring opens around it. */
function arrive(ring: ReturnType<typeof initRing>) {
  // The headline is already being read: leave it alone.
  if ("lit" in root.dataset) {
    Object.assign(ring.state, { open: 1, show: 1 });
    return;
  }
  void document.fonts.ready.then(() => {
    root.dataset.lit = "";
    const split = SplitText.create("[data-title]", { type: "words" });
    gsap
      .timeline({ defaults: { ease: "power3.out" }, onComplete: () => split.revert() })
      .from(split.words, { opacity: 0, filter: "blur(14px)", y: 18, duration: 0.95, stagger: 0.055 }, 0.05)
      .from(".hero .lead, .hero .row", { opacity: 0, y: 14, duration: 0.8, stagger: 0.1, clearProps: "all" }, 0.45)
      .to(ring.state, { open: 1, duration: 1.7, ease: "expo.out" }, 0.1)
      .to(ring.state, { show: 1, duration: 0.7, ease: "none" }, 0.1);
  });
}
