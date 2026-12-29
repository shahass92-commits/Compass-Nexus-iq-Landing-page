import gsap from "gsap";
import { FRONT, type Plane } from "./dial";
/**
 * Eight sheets of glass around the rim of the compass: large in front,
 * small and pale behind. The dial drifts slowly, can be dragged, brings a focused
 * card to the front, and can be stopped with the button beside it.
 */
export function initRing(still: boolean) {
  const hero = document.querySelector<HTMLElement>("[data-hero]")!;
  const ring = hero.querySelector<HTMLElement>("[data-ring]")!;
  const tiles = [...ring.querySelectorAll<HTMLElement>("[data-tile]")];
  const sheets = tiles.map((t) => t.querySelector<HTMLElement>("i")!);
  const copy = hero.querySelector<HTMLElement>(".hero-copy")!;
  const title = copy.querySelector("h1")!;
  const pause = hero.querySelector<HTMLButtonElement>("[data-pause]")!;
  const step = (Math.PI * 2) / tiles.length;
  const s = { spin: still ? 0 : -0.42, open: still ? 1 : 0.3, show: still ? 1 : 0 };
  const plane: Plane = { cx: 0, cy: 0, rx: 1, ry: 1, q: 0.38, spin: 0, copy: { x: 0, y: 0, w: 1, h: 1 } };
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  let W = 1;
  let H = 1;
  let rx = 1;
  let ry = 1;
  let cy = 1;
  let speed = still ? 0 : 1;
  let throwing = 0;
  let halted = still;
  let hover = false;
  let seen = true;
  let nearest = -1;
  let drawn = "";
  let turned = () => {};

  const size = () => {
    const { q } = plane;
    W = hero.clientWidth;
    const narrow = W < 760;
    const words = copy.offsetHeight;
    // The layout height: unlike innerHeight it stays the same when a phone hides its address bar.
    const view = document.documentElement.clientHeight;
    const gap = narrow ? 24 : Math.min(34, view * 0.036);
    const foot = narrow ? 24 : 28;
    // From the top: the bar, the furthest card, the words, the nearest card. The cards take what the words leave;
    // where that is too little, the section grows past the screen.
    const left = (view - 82 - gap * 2 - words - foot) / 2.12;
    const tile = Math.round(narrow ? Math.min(W * 0.31, 136, Math.max(96, left)) : Math.min(W * 0.125, 212, Math.max(112, left)));
    ring.style.setProperty("--tile", `${tile}px`);
    const front = tile * 1.25;
    const back = (front * (1 - q)) / (1 + q);
    // How far the agent's helmet stands out above its card.
    const pop = tile * 0.19;
    const top = 82 + pop / 2;
    hero.style.minHeight = `max(100svh, ${Math.round(top + back + gap + words + gap + pop + front + foot)}px)`;
    H = hero.clientHeight;
    rx = narrow ? W * 0.64 : Math.min(W * 0.4, 860);
    const reach = 1 / (1 + q) + 1 / (1 - q);
    const room = H - foot - front / 2 - (top + back / 2);
    ry = Math.min(room / reach, rx * (narrow ? 1.2 : 0.8));
    const first = top + back / 2 + (room - ry * reach) / 2;
    cy = first + ry / (1 + q);
    const last = first + ry * reach;
    // A little closer to the far cards than to the near one, which passes the wide row of buttons.
    const middle = (first + back / 2 + last - front / 2 - pop) / 2 - (narrow ? 7 : 0);
    copy.style.top = `${Math.round(middle - H / 2)}px`;
    // Widen the dial until no card crosses a line of text on its way round.
    const lines = textLines();
    for (let a = -84; a <= 84; a += 3) {
      const near = Math.sin((a * Math.PI) / 180);
      const side = Math.cos((a * Math.PI) / 180) / (1 - q * near);
      const k = (1 - q) / (1 - q * near);
      const y = cy + (near * ry) / (1 - q * near) - middle;
      for (const [half, from, to] of lines)
        if (y + (front / 2) * k > from && y - (front / 2 + pop) * k < to) rx = Math.max(rx, (half + 8 + (tile / 2) * k) / side);
    }
    rx = Math.min(rx, W * (narrow ? 0.92 : 0.47));
    const line = document.createRange();
    line.selectNodeContents(title);
    plane.copy = { x: W / 2, y: middle, w: line.getBoundingClientRect().width / 2 + (narrow ? 14 : 44), h: words / 2 + (narrow ? 10 : 22) };
    drawn = "";
    draw();
  };
  /** Half the width, the top and the bottom of each line in the words, seen from their middle. */
  const textLines = () => {
    const all = copy.getBoundingClientRect();
    const found = new Map<number, [number, number, number]>();
    copy.querySelectorAll("h1, .lead").forEach((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      for (const b of r.getClientRects()) {
        const half = Math.max(b.right - all.left - all.width / 2, all.left + all.width / 2 - b.left);
        const key = Math.round(b.top / 6);
        const top = b.top - all.top - all.height / 2;
        if (half > (found.get(key)?.[0] ?? 0)) found.set(key, [half, top + b.height * 0.12, top + b.height * 0.92]);
      }
    });
    return [...found.values()];
  };
  const draw = () => {
    const past = still ? 0 : Math.min(1, Math.max(0, scrollY / H));
    const now = `${s.spin.toFixed(5)} ${s.open.toFixed(4)} ${s.show.toFixed(3)} ${past.toFixed(4)} ${lean.x.toFixed(3)} ${lean.y.toFixed(3)}`;
    if (now === drawn) return;
    drawn = now;
    plane.spin = s.spin + past * 0.9;
    plane.cx = W / 2 - lean.x * 14;
    plane.cy = cy - lean.y * 6;
    plane.rx = rx * s.open * (1 + past * 0.35);
    plane.ry = ry * s.open * (1 + past * 0.2) * (1 + lean.y * 0.035);
    tiles.forEach((t, i) => {
      const a = FRONT + i * step + plane.spin;
      const near = Math.sin(a);
      const d = 1 / (1 - plane.q * near);
      const x = plane.cx + Math.cos(a) * plane.rx * d;
      const y = plane.cy + near * plane.ry * d;
      t.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(d * (1 - plane.q)).toFixed(4)})`;
      t.style.opacity = (s.show * (0.5 + 0.5 * Math.min(1, (near + 1) * 0.8)) * (1 - past * 0.6)).toFixed(3);
      t.style.zIndex = String(Math.round((near + 1) * 20));
      t.toggleAttribute("data-far", near < -0.35);
      // The agent finishes its sign when it comes to the front, and lifts the bar again when it leaves.
      const off = Math.acos(Math.min(1, near));
      if (still || off < 0.3) t.setAttribute("data-q", "");
      else if (off > 0.62) t.removeAttribute("data-q");
      // Each sheet stands square to the rim, so it shows its edge at the sides and its face in front.
      sheets[i]!.style.transform = `rotateX(${(-4 - lean.y * 5).toFixed(2)}deg) rotateY(${(Math.cos(a) * 27 + lean.x * 6).toFixed(2)}deg)`;
    });
    turned();
  };
  new ResizeObserver(size).observe(hero);
  addEventListener("resize", size);
  size();
  void document.fonts.ready.then(size);
  if (still) {
    // The device asks for less motion. The button offers it all the same.
    pause.setAttribute("aria-pressed", "true");
    pause.setAttribute("aria-label", "Play the animations");
    pause.addEventListener("click", () => {
      try {
        localStorage.setItem("motion", "on");
      } catch {
        return;
      }
      location.reload();
    });
  }
  new IntersectionObserver(([e]) => (seen = e!.isIntersecting)).observe(hero);

  gsap.ticker.add((_t, ms) => {
    if (!seen || still) return;
    const dt = Math.min(ms, 50) / 1000;
    const want = halted || hover || nearest >= 0 ? 0 : 1;
    speed += (want - speed) * Math.min(1, dt * 4);
    if (speed < 0.002) speed = 0;
    s.spin += (speed * 0.085 + throwing) * dt;
    throwing *= Math.exp(-dt * 2.6);
    if (Math.abs(throwing) < 0.002) throwing = 0;
    lean.x += (lean.toX - lean.x) * Math.min(1, dt * 5);
    lean.y += (lean.toY - lean.y) * Math.min(1, dt * 5);
    draw();
  });
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    lean.toX = (e.clientX / innerWidth) * 2 - 1;
    lean.toY = (e.clientY / innerHeight) * 2 - 1;
  });
  hero.addEventListener("pointerleave", () => (lean.toX = lean.toY = 0));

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

  if (!still) pause.addEventListener("click", () => {
    halted = !halted;
    throwing = 0;
    pause.setAttribute("aria-pressed", String(halted));
    hero.toggleAttribute("data-halted", halted);
  });

  return {
    state: s,
    plane,
    /** Called whenever the dial has moved. */
    onTurn(f: () => void) {
      turned = f;
      f();
    },
  };
}
