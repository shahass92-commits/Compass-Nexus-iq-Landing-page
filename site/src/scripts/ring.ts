import gsap from "gsap";
/**
 * Cards on a wide, tilted ring around the headline: large and named in front,
 * small and pale behind. It drifts slowly, can be dragged, brings a focused
 * card to the front, and can be stopped with the button beside it.
 */
export function initRing(still: boolean) {
  const hero = document.querySelector<HTMLElement>("[data-hero]")!;
  const ring = hero.querySelector<HTMLElement>("[data-ring]")!;
  const tiles = [...ring.querySelectorAll<HTMLElement>("[data-tile]")];
  const copy = hero.querySelector<HTMLElement>(".hero-copy")!;
  const pause = hero.querySelector<HTMLButtonElement>("[data-pause]")!;
  const FRONT = Math.PI / 2;
  const step = (Math.PI * 2) / tiles.length;
  const s = { spin: still ? 0.16 : 0.9, open: still ? 1 : 0.25, show: still ? 1 : 0 };
  let W = 1;
  let H = 1;
  let rise = 1;
  let speed = still ? 0 : 1;
  let throwing = 0;
  let halted = still;
  let hover = false;
  let seen = true;
  let nearest = -1;

  const size = () => {
    W = hero.clientWidth;
    const narrow = W < 760;
    const view = Math.max(600, innerHeight);
    const tile = Math.round(narrow ? Math.min(W * 0.27, view * 0.15, 124) : Math.min(W * 0.115, view * 0.175, 176));
    ring.style.setProperty("--tile", `${tile}px`);
    // The front card, with its name above it, has to pass below the words. On a short screen the section grows instead.
    const clear = copy.offsetHeight / 2 + tile * 0.6 + 34;
    hero.style.minHeight = `max(100svh, ${Math.round(2 * (clear + tile * 0.62))}px)`;
    H = hero.clientHeight;
    rise = Math.max(clear, H * (narrow ? 0.385 : 0.355));
    draw();
  };
  const draw = () => {
    const narrow = W < 760;
    const past = Math.min(1, Math.max(0, scrollY / H));
    const rx = (narrow ? W * 0.66 : Math.min(W * 0.43, 780)) * s.open * (1 + past * 0.35);
    const ry = rise * s.open * (1 + past * 0.2);
    tiles.forEach((t, i) => {
      const a = FRONT + i * step + s.spin + past * 0.9;
      const up = Math.sin(a);
      const near = (up + 1) / 2;
      // Squarer than a true ellipse, so that cards turn the corner before they reach the words.
      const y = Math.sign(up) * Math.abs(up) ** (narrow ? 0.55 : 0.78) * ry + H * 0.02;
      const k = 0.44 + 0.68 * near ** 1.25;
      t.style.transform = `translate(-50%,-50%) translate3d(${(Math.cos(a) * rx).toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(3)})`;
      t.style.opacity = (s.show * (0.32 + 0.68 * near ** 0.7) * (1 - past * 0.6)).toFixed(3);
      t.style.zIndex = String(Math.round(near * 20));
      t.toggleAttribute("data-near", near > (narrow ? 0.93 : 0.72));
    });
  };
  new ResizeObserver(size).observe(hero);
  size();
  if (still) {
    pause.hidden = true;
    addEventListener("scroll", () => seen && draw(), { passive: true });
  }
  new IntersectionObserver(([e]) => (seen = e!.isIntersecting)).observe(hero);

  gsap.ticker.add((_t, ms) => {
    if (!seen || still) return;
    const dt = Math.min(ms, 50) / 1000;
    const want = halted || hover || nearest >= 0 ? 0 : 1;
    speed += (want - speed) * Math.min(1, dt * 4);
    s.spin += (speed * 0.075 + throwing) * dt;
    throwing *= Math.exp(-dt * 2.6);
    draw();
  });

  /* A focused card comes to the front, by the shorter way round. */
  tiles.forEach((t, i) => {
    t.addEventListener("focus", () => {
      if (!t.matches(":focus-visible")) return;
      nearest = i;
      const at = i * step + s.spin;
      const turn = Math.round(at / (Math.PI * 2)) * Math.PI * 2 - at;
      if (still) {
        s.spin += turn;
        draw();
      } else gsap.to(s, { spin: s.spin + turn, duration: 0.7, ease: "power3.out", overwrite: "auto" });
    });
    t.addEventListener("blur", () => (nearest = -1));
    t.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && (hover = true));
    t.addEventListener("pointerleave", () => (hover = false));
  });

  /* Dragging anywhere in the hero turns the ring; a drag never counts as a click. */
  let held: { x: number; t: number; id: number } | null = null;
  let moved = 0;
  hero.addEventListener("pointerdown", (e) => {
    if (still || (e.target as Element).closest(".btn")) return;
    held = { x: e.clientX, t: e.timeStamp, id: e.pointerId };
    moved = 0;
    throwing = 0;
  });
  addEventListener(
    "pointermove",
    (e) => {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      moved += Math.abs(dx);
      const turn = -dx / (W * 0.42);
      s.spin += turn;
      throwing = gsap.utils.clamp(-3, 3, turn / Math.max(0.008, (e.timeStamp - held.t) / 1000));
      held.x = e.clientX;
      held.t = e.timeStamp;
    },
    { passive: true },
  );
  const drop = () => (held = null);
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
  ring.addEventListener("click", (e) => moved > 8 && e.preventDefault(), true);

  pause.addEventListener("click", () => {
    halted = !halted;
    throwing = 0;
    pause.setAttribute("aria-pressed", String(halted));
  });

  return { state: s, draw };
}
