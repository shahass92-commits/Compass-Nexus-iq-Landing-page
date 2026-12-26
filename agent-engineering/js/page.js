// The page: words by GSAP, the 3D from stage.js, and one plain page where neither can run.
const root = document.documentElement;
const $ = (q, from = document) => from.querySelector(q);
const $$ = (q, from = document) => [...from.querySelectorAll(q)];
const { gsap, ScrollTrigger, SplitText } = window;
const INK = '#1d1d1f', BLUE = '#0a5cff';
let stage = null; // the 3D, once it is there
let wake = () => {};

/** Back to the plain page: every word and a picture for every part. */
function plain(why) {
  if (why) console.warn('The film does not run here:', why);
  stage = null; root.classList.remove('film', 'ready', 'settled');
  if (gsap) { gsap.globalTimeline.getChildren().forEach((t) => t.kill()); ScrollTrigger?.getAll().forEach((t) => t.kill()); for (const s of splits) try { s.revert(); } catch {}  gsap.set('[data-step] *, [data-letters], [data-up], [data-bench-head]', { clearProps: 'all' }); }
  slideAll();
}
const splits = [];

/* ----------------------------------------------------------------- the glass switches */
function slide(box, to) { if (!to || !to.offsetWidth) return; box.style.setProperty('--x', to.offsetLeft + 'px'); box.style.setProperty('--w', to.offsetWidth + 'px'); }
const tabs = $$('[data-tabs] [role=tab]'), jobs = $$('.job'), dock = $('[data-dock]'), dockLinks = $$('a', dock);
function slideAll() { slide($('[data-tabs]'), tabs.find((t) => t.ariaSelected === 'true')); slide(dock, dockLinks.find((a) => a.hasAttribute('aria-current'))); }
let job = 0, part = 0, touched = false;
const rows = () => $$('[data-part]', jobs[job]);
function pick(n, focus) {
  tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
  jobs.forEach((j, i) => j.toggleAttribute('data-on', i === n));
  if (focus) tabs[n].focus();
  job = n; slideAll(); lay(true); hot(0);
  if (root.classList.contains('film')) { gsap.fromTo([$('.goal', jobs[n]), ...rows()], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'transform' }); ScrollTrigger.refresh(); }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => { touched = true; pick(i); });
  t.addEventListener('keydown', (e) => { const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; const n = go ? (i + go + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1; if (n >= 0) { e.preventDefault(); touched = true; pick(n, true); } });
});
/** The part being read comes forward in the 3D. */
function hot(n) {
  part = n; rows().forEach((r, i) => r.toggleAttribute('data-hot', i === n));
  if (!stage) return;
  stage.job.active = n; stage.job.list.forEach((name, i) => gsap.to(stage.mods[name], { s: i === n ? 1.1 : 0.84, z: i === n ? 0.3 : 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' })); wake();
}
/** The parts of a job take their places around the agent; those of the last one go back into it. */
function lay(moving) {
  if (!stage) return;
  const list = rows().map((r) => r.dataset.part), old = stage.job.list; stage.job.list = list;
  for (const n of old) if (!list.includes(n)) gsap.to(stage.mods[n], { on: 0, x: '*=0.45', y: '*=0.6', duration: 0.5, ease: 'power2.in', overwrite: true });
  list.forEach((n, i) => { const m = stage.mods[n], [x, y] = stage.SLOTS[i]; if (m.on < 0.01) Object.assign(m, { x: x * 0.4, y: y * 0.6, s: 0.6, z: 0 }); gsap.to(m, { on: 1, x, y, duration: moving ? 0.9 : 0.01, delay: moving ? 0.15 + i * 0.07 : 0, ease: 'power3.out', overwrite: true }); }); wake(3);
}

/* --------------------------------------------------------- the person's answer */
const said = $('[data-said]'), answers = $$('[data-answer]'); let asked = null;
const SAY = { wait: 'The agent is waiting for your answer.', yes: 'Approved. The agent carries on and logs what it did.', no: 'Sent back. Nothing is paid, and the agent thinks again.' };
function say(k) { said.textContent = SAY[k]; }
function again() { asked?.kill(); asked = null; answers.forEach((b) => (b.disabled = false)); $('[data-answer=yes] span').textContent = 'Approve'; say('wait'); if (stage) { Object.assign(stage.state, { answer: 0, mood: '', fly: 0, press: 0 }); stage.write('wait'); wake(3); } }
answers.forEach((b) => b.addEventListener('click', () => {
  if (stage?.state.answer > 0 || (!stage && said.dataset.k === 'yes')) { delete said.dataset.k; again(); return; }
  const k = b.dataset.answer; asked?.kill(); say(k); said.dataset.k = k;
  if (k === 'yes') { $('[data-answer=yes] span').textContent = 'Ask me again'; answers[1].disabled = true; }
  if (!stage) return;
  const s = stage.state; wake(6); s.answer = k === 'yes' ? 1 : -1; stage.write(k); asked = gsap.timeline({ onUpdate: wake });
  if (k === 'yes') asked.to(s, { press: 1, duration: 0.12, ease: 'power2.in' }).set(s, { mood: 'yes' }).to(s, { press: 0, duration: 0.45, ease: 'power3.out' }).to(s, { fly: 1, duration: 1.2, ease: 'power2.inOut' }, 0.75).set(s, { mood: 'smile' }, 2.6);
  else { answers.forEach((x) => (x.disabled = true)); asked.set(s, { mood: 'no' }).set(s, { mood: 'think' }, 1.5).call(again, null, 3.6); }
}));

/* ----------------------------------------------------------------- copy the address */
const copy = $('[data-copy]'), label = $('[data-copy-label]'), heard = $('[data-copy-status]'); let back = 0;
copy.addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { ok = false; getSelection()?.selectAllChildren(label); }
  heard.textContent = ok ? 'Address copied' : 'Select and copy the address'; if (!ok) return;
  label.textContent = 'Address copied'; clearTimeout(back); back = setTimeout(() => (label.textContent = copy.dataset.copy), 1800);
});

/* ----------------------------------------------------------------- the agent in your hands */
const pull = $('[data-pull]'), count = $('[data-count] b'), made = $$('[data-made] li');
const pulled = (v) => { pull.style.setProperty('--n', v / 100); pull.setAttribute('aria-valuetext', v > 95 ? 'Taken apart' : v < 5 ? 'Whole' : `${Math.round(v)}% apart`); };
pulled(100);
pull.addEventListener('input', () => { pulled(+pull.value); if (!stage) return; gsap.to(stage.state, { pull: pull.value / 100, duration: 0.35, ease: 'power2.out', overwrite: 'auto', onUpdate: () => wake(3) }); });

/* ============================================================================ the film */
function film() {
  gsap.registerPlugin(ScrollTrigger, SplitText); ScrollTrigger.config({ ignoreMobileResize: true }); gsap.defaults({ duration: 0.8, ease: 'power3.out' });
  const live = $('[data-live]'), box = $('[data-stage]'), aura = $('.aura', box), reel = $('[data-reel]'), bench = $('[data-bench]'), lid = $('.lid'), steps = $$('[data-step]');
  // The places of the film. The build has two: where it begins and where it is done. Coming apart and the build get more scroll than the rest.
  const span = []; { let n = 0; for (const el of steps) { const a = n; n += +(el.dataset.hold || 0); span.push([a, n]); n++; } } const LAST = span.at(-1)[1], BUILD = span[steps.findIndex((s) => s.id === 'build')][0], APART = span[steps.findIndex((s) => s.id === 'parts')][0];
  const START = [0]; for (let i = 0; i < LAST; i++) START.push(START[i] + (i === BUILD ? 2.8 : i === APART - 1 ? 1.5 : 1)); const LONG = START[LAST];
  root.style.setProperty('--steps', LONG);
  const now = { p: 0 }, glide = gsap.quickTo(now, 'p', { duration: 0.55, ease: 'power3' });
  let each = 1, vh = 1, on = -1;
  const measure = () => { vh = box.offsetHeight; each = (reel.offsetHeight - vh) / LONG; };
  const want = () => { const y = scrollY - live.offsetTop, u = Math.max(0, y / each); if (u >= LONG) return LAST + Math.min(1, (y - LONG * each) / (0.8 * vh)); let i = 0; while (u >= START[i + 1]) i++; return i + (u - START[i]) / (START[i + 1] - START[i]); };
  const placeOf = (i) => live.offsetTop + START[i] * each;

  /* ---- words: letters arrive in blue and dry to ink */
  const letters = (self, extra, t) => { t.set(self.elements, { opacity: 1 }, 0).fromTo(self.chars, { opacity: 0, y: 16, color: BLUE }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.014 }, 0).to(self.chars, { color: INK, duration: 0.8, stagger: 0.014, ease: 'none' }, 0.2); if (extra.length) t.fromTo(extra, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09 }, 0.16); return t; };
  const scenes = steps.map((el, i) => {
    const scene = { el, tl: null, on: false };
    if (!i) scene.tl = gsap.timeline({ paused: true }).fromTo($('.words', el), { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.6 }).progress(1);
    else splits.push(SplitText.create($('[data-head]', el), { type: 'words,chars', autoSplit: true, onSplit(self) { const t = letters(self, $$('[data-rise], .said', el), gsap.timeline({ paused: true })); scene.tl = t; if (scene.on) t.play(); return t; } }));
    return scene;
  });
  const arrive = (el, extra = []) => splits.push(SplitText.create(el, { type: 'words,chars', autoSplit: true, onSplit: (self) => letters(self, extra, gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 86%', once: true } })) }));

  function show(p) {
    const off = span.map(([a, b]) => Math.max(a - p, p - b, 0)), n = off.indexOf(Math.min(...off)), reach = n === steps.length - 1 && p > LAST ? (tall() ? 0.12 : 0.4) : 0.36, next = off[n] < reach ? n : -1;
    if (next === on) return; on = next;
    scenes.forEach((s, i) => { const is = i === next; s.el.toggleAttribute('data-on', is || (next < 0 && i === n)); if (is === s.on) return; s.on = is; if (is) s.tl?.timeScale(1).play(); else s.tl?.timeScale(2.6).reverse(); });
    if (next >= 0) { box.style.setProperty('--tint', steps[next].dataset.tint); const id = steps[next].id, link = dockLinks.find((a) => a.hash === '#' + id) || (next > 0 ? dockLinks[0] : null); dockLinks.forEach((a) => (a === link ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); slide(dock, link); }
    if (stage && next !== steps.length - 1 && stage.state.answer) { delete said.dataset.k; again(); }
    reel.toggleAttribute('data-turns', turns()); if (stage && !turns()) face(); if (stage && steps[next]?.id !== 'parts' && stage.state.pull < 1) { pull.value = 100; pulled(100); gsap.to(stage.state, { pull: 1, duration: 0.7, ease: 'power2.inOut', overwrite: 'auto', onUpdate: () => wake(2) }); }
  }
  // The agent turns under a finger or a mouse in the exploded view and while it is built.
  const turns = () => ['parts', 'build'].includes(steps[on]?.id);
  const face = () => { if (Math.abs(stage.state.turn) > 0.001) gsap.to(stage.state, { turn: 0, duration: 1, ease: 'power3.inOut', overwrite: 'auto', onUpdate: () => wake(2) }); };
  let grab = null;
  reel.addEventListener('pointerdown', (e) => { if (!stage || !turns() || e.button || e.target.closest('a, button, input, label')) return; grab = { x: e.clientX, id: e.pointerId, turn: stage.state.turn, far: 0 }; gsap.killTweensOf(stage.state, 'turn'); });
  addEventListener('pointermove', (e) => { if (!grab || e.pointerId !== grab.id || !stage) return; const d = e.clientX - grab.x; if (Math.abs(d) > 4) reel.setAttribute('data-held', ''); grab.far = d * 3.4 / Math.min(innerWidth, 900); gsap.to(stage.state, { turn: grab.turn + grab.far, duration: 0.3, ease: 'power2.out', overwrite: 'auto', onUpdate: () => wake(3) }); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (grab && e.pointerId === grab.id) { grab = null; reel.removeAttribute('data-held'); } });
  const tall = () => matchMedia('(max-width: 639px), (max-aspect-ratio: 11/10)').matches;

  const read = () => {
    const p = want(); glide(p); show(p); wake(); if (Math.abs(p - BUILD - 0.5) < 1.2) tally(p);
    dock.toggleAttribute('data-in', p > 0.6 && p < LAST + 0.25);
    // On a tall screen the part just below the picture is the one shown.
    if (p >= LAST + 0.9 && tall()) { const line = lid.getBoundingClientRect().bottom + 10; let n = 0; rows().forEach((r, i) => { if (r.getBoundingClientRect().top < line + 70) n = i; }); if (n !== part) hot(n); }
  };
  // The count follows the pieces themselves.
  let told = -1; const tally = () => { if (!stage) return; const p = now.p, n = p >= BUILD + 1 ? stage.COUNT : p <= BUILD ? 0 : stage.state.placed; if (n === told) return; told = n; count.textContent = n; made.forEach((li) => li.toggleAttribute('data-done', stage.built(li.dataset.of))); };
  measure(); now.p = want(); show(now.p);
  ScrollTrigger.create({ trigger: live, start: 'top top', end: 'bottom top', onUpdate: read, onRefresh: () => { measure(); read(); }, invalidateOnRefresh: true });
  arrive($('[data-bench-head]')); $$('[data-letters]').forEach((el) => arrive(el));
  $$('[data-up]').forEach((el) => gsap.fromTo(el, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
  ScrollTrigger.sort(); document.fonts.ready.then(() => { ScrollTrigger.refresh(); slideAll(); });

  // Links and the Tab key reach a step at its place in the film.
  const go = (id, soft = true) => { const i = steps.findIndex((s) => s.id === id); if (i < 0) return false; scrollTo({ top: placeOf(span[i][0]) + (id === 'build' ? 0.5 * (START[BUILD + 1] - START[BUILD]) * each : 0), behavior: soft ? 'smooth' : 'instant' }); return true; };
  addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && root.classList.contains('film') && go(a.hash.slice(1))) { e.preventDefault(); try { history.replaceState(null, '', a.hash); } catch {} } });
  reel.addEventListener('focusin', (e) => { const s = e.target.closest('[data-step]'), i = steps.indexOf(s); if (i >= 0 && root.classList.contains('film') && i !== on) go(s.id, false); });
  if (location.hash) requestAnimationFrame(() => go(location.hash.slice(1), false));

  // The bench on a wide screen: a slow tour of the parts, until someone points at one.
  bench.addEventListener('pointerover', (e) => { const r = e.target.closest?.('[data-part]'); if (r && e.pointerType !== 'touch' && !tall()) { touched = true; hot(rows().indexOf(r)); } });
  gsap.delayedCall(3.4, function tour() { if (stage && !touched && !tall() && want() > LAST + 0.95 && bench.getBoundingClientRect().bottom > vh * 0.5) hot((part + 1) % rows().length); gsap.delayedCall(3.4, tour); });
  hot(0);

  /* ---- the 3D */
  const tags = $('[data-tags]'), LOOP = $$('.loop li').map((l) => l.textContent), PARTS = ['Mind', 'Tools', 'Rules', 'Memory', 'The job', 'Connections'];
  const tag = (t) => { const line = document.createElement('i'), s = document.createElement('span'); s.textContent = t; tags.append(line, s); return { s, line, w: 0 }; };
  const loopTags = LOOP.map(tag), partTags = PARTS.map(tag);
  const put = (t, x, y, a, from) => { y = Math.max(aura.offsetTop + 14, y); t.w ||= t.s.offsetWidth; const W = box.offsetWidth, X = Math.max(8, Math.min(W - t.w - 8, x - t.w / 2)); t.s.style.transform = `translate(${X.toFixed(1)}px, ${(y - 14).toFixed(1)}px)`; t.s.style.opacity = a.toFixed(2); if (!from) return; const dx = X + t.w / 2 - from[0], dy = y - from[1], L = Math.max(0, Math.hypot(dx, dy) - (Math.abs(dx) > Math.abs(dy) ? t.w / 2 : 14)); t.line.style.width = L.toFixed(1) + 'px'; t.line.style.transform = `translate(${from[0].toFixed(1)}px, ${from[1].toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`; t.line.style.opacity = (a * 0.8).toFixed(2); };
  const near = (p, n) => gsap.utils.clamp(0, 1, (0.40 - Math.abs(p - n)) / 0.10);
  function label(p) {
    const a = near(p, 1), b = near(p, 2) * gsap.utils.clamp(0, 1, (stage.state.pull - 0.86) / 0.1);
    if (a || loopTags.a) { const q = stage.anchors.loop(), cx = q.reduce((s, v) => s + v[0], 0) / 6, cy = q.reduce((s, v) => s + v[1], 0) / 6, run = Math.floor(gsap.utils.clamp(0, 0.9999, (p - 0.78) / 0.52) * 6 + 0.06); q.forEach(([x, y], i) => { const up = y < cy; put(loopTags[i], x + (x - cx) * 0.10, y + (up ? -26 : tall() ? 22 : 28), a); loopTags[i].s.classList.toggle('now', i === run); }); loopTags.a = a; }
    if (b || partTags.a) { const q = stage.anchors.parts(), z = aura, left = z.offsetLeft, right = left + z.offsetWidth; q.forEach(([x, y], i) => { const d = tall() || z.offsetHeight < 420 ? [[74, -6], [-14, 36], [-92, -38], [30, -34], [86, 58], [0, 0]][i] : [[104, -10], [-30, 62], [-40, 112], [96, -34], [112, 112], [98, -54]][i].map((v) => v * gsap.utils.clamp(0.5, 1, z.offsetHeight / 640)), X = Math.max(left + 34, Math.min(right - 34, x + d[0])); put(partTags[i], X, y + d[1], i === 5 && (tall() || z.offsetHeight < 420) ? 0 : b, [x, y]); }); partTags.a = b; }
  }

  const canvas = $('[data-canvas]'), wait = $('[data-wait]'), small = Math.min(innerWidth, screen.width || 9999) < 700 || matchMedia('(pointer: coarse)').matches;
  // The model travels as text, because some hosts hand out .glb files only as downloads.
  const unpack = (bytes) => { const text = atob(JSON.parse(new TextDecoder().decode(bytes)).glb), glb = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) glb[i] = text.charCodeAt(i); return glb.buffer; };
  // The picture stands first; how much of the 3D has come is told in words.
  const fetchModel = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('The model did not load: ' + r.status); if (!r.body) return unpack(new Uint8Array(await r.arrayBuffer())); const all = Number(canvas.dataset.bytes), reader = r.body.getReader(), bits = []; let got = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; bits.push(value); got += value.length; wait.textContent = `Loading the 3D model, ${Math.min(99, Math.round((got / all) * 100))}%`; } const out = new Uint8Array(got); let at = 0; for (const b of bits) { out.set(b, at); at += b.length; } return unpack(out); };
  import('./stage.js').then(({ createStage }) => createStage({ canvas, model: canvas.dataset.model, ao: canvas.dataset.ao.split(' '), small, fetchModel })).then((s) => {
    if (!root.classList.contains('film')) return;
    stage = s; const st = s.state; let ratio = Math.min(devicePixelRatio, small ? 1.75 : 2), until = 0, seen = true, last = 0, slow = 0;
    const rest = { idle: gsap.quickTo(st, 'idle', { duration: 0.8 }), x: gsap.quickTo(st, 'lookX', { duration: 0.9 }), y: gsap.quickTo(st, 'lookY', { duration: 0.9 }) };
    // A phone draws only for a while after the last touch, so that it stays cool. A computer keeps the agent breathing.
    wake = (sec = small ? 9 : 1e6) => { const t = performance.now() / 1000; until = Math.max(until, t + (typeof sec === 'number' ? sec : 2)); rest.idle(1); };
    const fit = () => { const W = box.offsetWidth, H = box.offsetHeight; if (!W || !H) return; s.resize(W, H, ratio, { x: aura.offsetLeft, y: aura.offsetTop, w: aura.offsetWidth, h: aura.offsetHeight }, tall()); for (const t of [...loopTags, ...partTags]) t.w = 0; wake(2); };
    fit(); new ResizeObserver(fit).observe(box); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(live);
    document.fonts.ready.then(() => s.write('wait')); lay(false); hot(part);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('ready', 'settled'); }); canvas.addEventListener('webglcontextrestored', () => { root.classList.add('ready'); fit(); });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; rest.x(gsap.utils.clamp(-1, 1, (e.clientX / innerWidth - 0.7) * 1.7)); rest.y(gsap.utils.clamp(-1, 1, (e.clientY / innerHeight - 0.45) * 1.8)); wake(); }, { passive: true });
    addEventListener('touchstart', () => wake(), { passive: true });
    (function blink() { gsap.delayedCall(2.6 + Math.random() * 3.4, () => { st.blink = 1; gsap.delayedCall(0.13, () => { st.blink = 0; }); blink(); }); })();
    gsap.ticker.add((time, ms) => {
      if (!seen || !stage) return; const t = performance.now() / 1000;
      if (t > until) { if (st.idle > 0.99) rest.idle(0); if (st.idle < 0.004 && Math.abs(now.p - last) < 1e-4) return; }
      last = now.p; st.p = now.p; s.draw(time); label(now.p); if (Math.abs(now.p - BUILD - 0.5) < 1.2) tally();
      // Too slow for this device: fewer pixels, the same picture.
      slow = ms > 34 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * 0.8); slow = 0; fit(); }
    });
    s.draw(0); root.classList.add('ready'); setTimeout(() => root.classList.contains('ready') && root.classList.add('settled'), 900); wake();
  }).catch(plain);
}

addEventListener('resize', slideAll); document.fonts?.ready.then(slideAll); slideAll();
if (root.classList.contains('film')) { if (gsap && ScrollTrigger && SplitText) { try { film(); } catch (e) { plain(e); } } else plain('GSAP did not load'); }
window.pageReady = true;
