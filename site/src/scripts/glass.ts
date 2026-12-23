/**
 * Two things CSS cannot do alone: bend what passes behind a thick glass edge,
 * and let the shine on a button follow the pointer.
 */

/** Only Chromium runs SVG filters on a backdrop; elsewhere the plain blur stays. */
function bend(el: HTMLElement, id: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0";
  svg.innerHTML =
    `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feImage result="map" preserveAspectRatio="none" x="0" y="0"/>` +
    '<feDisplacementMap in="SourceGraphic" in2="map" scale="54" xChannelSelector="R" yChannelSelector="G"/></filter>';
  document.body.append(svg);
  const image = svg.querySelector("feImage")!;

  const draw = () => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const px = ctx.createImageData(w, h);
    const r = h / 2;
    const bevel = 18;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        // Signed distance to a pill, and the direction out of it.
        const cx = Math.min(w - r, Math.max(r, x));
        const dx = x - cx;
        const dy = y - r;
        const len = Math.hypot(dx, dy) || 1;
        const m = Math.max(0, 1 - (r - len) / bevel) ** 2.2;
        const i = (y * w + x) * 4;
        px.data[i] = 128 - (dx / len) * m * 127;
        px.data[i + 1] = 128 - (dy / len) * m * 127;
        px.data[i + 2] = 128;
        px.data[i + 3] = 255;
      }
    ctx.putImageData(px, 0, 0);
    image.setAttribute("href", c.toDataURL());
    image.setAttribute("width", String(w));
    image.setAttribute("height", String(h));
    el.style.backdropFilter = `url(#${id}) blur(5px) saturate(1.6)`;
  };
  let wait = 0;
  new ResizeObserver(() => {
    clearTimeout(wait);
    wait = window.setTimeout(draw, 120);
  }).observe(el);
}

export function initGlass() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  if (brands?.some((b) => b.brand === "Chromium") && !matchMedia("(prefers-reduced-transparency: reduce)").matches)
    document.querySelectorAll<HTMLElement>("[data-lens]").forEach((el, i) => bend(el, `lens-${i}`));

  document.querySelectorAll<HTMLElement>(".btn").forEach((b) =>
    b.addEventListener(
      "pointermove",
      (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", `${e.clientX - r.left}px`);
        b.style.setProperty("--my", `${e.clientY - r.top}px`);
      },
      { passive: true },
    ),
  );
}
