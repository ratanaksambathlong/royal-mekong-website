import { reduce, el, r1, rng, seg, lights, aim, route, dots, drive, spread, W, H, VX, start, foot } from './shared.js?v=34';

// ---- Services background: four work zones ----
// shared bits: cars on straight lanes, flowing water lines, hatching
const zoneCars = (L, lanes, n, r, clear) => {
  const cars = [];
  for (let i = 0; i < n; i++) {
    const v0 = 0.02 + r() * 0.025;
    cars.push({ id: i, rt: lanes[i % lanes.length], s: 0, v0, v: v0, free: 0, wait: 0, n: el('rect', { x: -4, y: -1.5, width: 8, height: 3, 'fill-opacity': 0.6, class: 'solid-ink' }, L.mid), b: lights(L, 16, 4, 0) });
  }
  const place = (c, x, y, a) => { const d = a * 180 / Math.PI; c.n.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) rotate(${r1(d)})`); aim(c.b, x, y, d, false); };
  const gap = { stop: 18, slow: 42, half: 8, same: 0.7, clear: clear || 9 };
  spread(cars, 34, r); drive(cars, 0, gap, place);
  return { step: dt => { if (!reduce) drive(cars, dt, gap, place); } };
};
const zoneHatch = (x, y, w, h, step) => {
  let d = '';
  for (let t = -h; t < w; t += step) {
    let xa = x + t, ya = y + h, xb = xa + h, yb = y;
    if (xa < x) { ya -= x - xa; xa = x; }
    if (xb > x + w) { yb += xb - (x + w); xb = x + w; }
    if (xa < xb) d += seg(xa, ya, xb, yb);
  }
  return d;
};
const boxD = (x, y, w, h) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${-r1(w)}Z`;

// Services: four work zones, one under the other (roads, bridges, buildings, water works), each drawn as it is built
function zones(L) {
  const pw = W - VX, r = rng(5), X = f => VX + pw * f, art = el('g', { class: 'ink' }, L.art), top = Math.max(100, (document.querySelector('.bar') ? document.querySelector('.bar').offsetHeight : 90) + 10), bh = (H - top - 6) / 4;
  const bandY = i => top + i * bh;
  // separators and small captions
  let sep = '';
  for (let i = 1; i < 4; i++) sep += seg(VX + 12, bandY(i), W - 12, bandY(i));
  el('path', { d: sep, 'stroke-opacity': 0.22, 'stroke-dasharray': '3 5' }, art);
  // hovering a service in the list lights its band: a faint wash, a clearer label (eased by CSS, see .zhl and .zlbl)
  const wash = [], tags = [];
  ['Roads', 'Bridges', 'Buildings', 'Water works'].forEach((n, i) => {
    wash.push(el('rect', { x: VX + 1, y: r1(bandY(i)), width: r1(W - VX - 2), height: r1(bh), class: 'zhl' }, L.back));
    const t = el('text', { x: VX + 16, y: r1(bandY(i) + 20), 'fill-opacity': 0.55, class: 'lbl zlbl', 'font-size': 11, 'letter-spacing': '0.14em' }, L.top);
    t.textContent = `0${i + 1}  ${n.toUpperCase()}`;
    tags.push(t);
  });
  const light = k => { wash.forEach((w, i) => w.classList.toggle('on', i === k)); tags.forEach((t, i) => t.classList.toggle('on', i === k)); };
  const rowsL = [...document.querySelectorAll('.rows > li')];
  let tapped = -1, lastType = 'mouse';
  rowsL.forEach((li, i) => {                                                    // the drawing is rebuilt when the window changes size: drop the old listeners first
    if (li._zoneOff) li._zoneOff();
    const ac = new AbortController(), o = { signal: ac.signal };
    li._zoneOff = () => ac.abort();
    li.addEventListener('pointerdown', e => { lastType = e.pointerType; }, o);
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') light(i); }, o);
    li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') light(-1); }, o);
    li.addEventListener('click', () => { if (lastType !== 'mouse') { tapped = tapped === i ? -1 : i; light(tapped); } }, o);
  });
  const mid = i => bandY(i) + bh * 0.58;
  // 1 roads: paved to the left of xp (markings), a base course beyond it; a paver and cones at the join
  const c0 = mid(0), xp = X(0.64);
  let d = seg(VX, c0 - 12, xp, c0 - 12) + seg(VX, c0 + 12, xp, c0 + 12);
  el('path', { d, 'stroke-opacity': 0.32 }, art);
  el('path', { d: seg(VX, c0, xp, c0), 'stroke-opacity': 0.16, 'stroke-dasharray': '7 7' }, art);
  el('path', { d: seg(xp, c0 - 12, W, c0 - 12) + seg(xp, c0 + 12, W, c0 + 12), 'stroke-opacity': 0.22, 'stroke-dasharray': '2 5' }, art);
  let layer = '';
  for (let x = xp + 14; x < W - 6; x += 20) layer += seg(x, c0 - 10, x + 8, c0 + 10);
  el('path', { d: layer, 'stroke-opacity': 0.14 }, art);
  el('path', { d: boxD(xp - 38, c0 - 16, 34, 32) + seg(xp - 38, c0 - 6, xp - 4, c0 - 6) + seg(xp - 38, c0 + 6, xp - 4, c0 + 6), class: 'bld', 'stroke-opacity': 0.4 }, art);
  el('path', { d: `M${r1(xp + 6)} ${r1(c0 - 20)}l4 -8l4 8Z` + `M${r1(xp + 6)} ${r1(c0 + 28)}l4 -8l4 8Z`, class: 'acc', 'stroke-opacity': 0.8 }, art);
  const roller = el('g', {}, L.mid);
  for (const dx of [-9, 6]) el('rect', { x: dx - 3, y: -7, width: 6, height: 14, rx: 2, class: 'bld ink', 'stroke-opacity': 0.55 }, roller);
  el('rect', { x: -7, y: -4, width: 14, height: 8, class: 'bld ink', 'stroke-opacity': 0.55 }, roller);
  // 2 bridges: a river running down the band, a road over it
  const c1 = mid(1), rx = X(0.5), hw = 26, dk = 15, y0 = bandY(1) + 6, y1 = bandY(2) - 6;
  const riv = s => { let q = '', pen = false; for (let y = y0; y <= y1; y += 5) { if (Math.abs(y - c1) < dk + 0.5) { pen = false; continue; } q += (pen ? 'L' : 'M') + r1(rx + s + 4 * Math.sin((y - y0) / 40)) + ' ' + r1(y); pen = true; } return q; };
  el('path', { d: riv(-hw) + riv(hw), 'stroke-opacity': 0.34 }, art);
  let tk = '';
  for (let y = y0 + 4; y < y1; y += 11) { if (Math.abs(y - c1) < dk + 6) continue; const len = Math.round((y - y0) / 11) % 2 ? 9 : 5, o = 4 * Math.sin((y - y0) / 40); tk += seg(rx - hw + o, y, rx - hw + o - len, y) + seg(rx + hw + o, y, rx + hw + o + len, y); }
  el('path', { d: tk, 'stroke-opacity': 0.22 }, art);
  el('path', { d: seg(VX, c1 - 11, W, c1 - 11) + seg(VX, c1 + 11, W, c1 + 11), 'stroke-opacity': 0.3 }, art);
  el('path', { d: seg(VX, c1, W, c1), 'stroke-opacity': 0.14, 'stroke-dasharray': '6 6' }, art);
  let br = seg(rx - hw - 14, c1 - dk, rx + hw + 14, c1 - dk) + seg(rx - hw - 14, c1 + dk, rx + hw + 14, c1 + dk);
  for (const s of [-1, 1]) br += seg(rx + s * (hw + 4), c1 - dk, rx + s * (hw + 4), c1 + dk) + seg(rx + s * (hw + 14), c1 - dk, rx + s * (hw + 14), c1 + dk);
  el('path', { d: br, 'stroke-opacity': 0.4 }, art);
  let pr = '';
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) pr += boxD(rx + sx * 14 - 5, sy < 0 ? c1 - dk - 7 : c1 + dk, 10, 7);
  el('path', { d: pr, class: 'bld', 'stroke-opacity': 0.4 }, art);
  const flows = [-12, 0, 12].map(o => { let q = '', pen = false; for (let y = y0; y <= y1; y += 5) { if (Math.abs(y - c1) < dk + 0.5) { pen = false; continue; } q += (pen ? 'L' : 'M') + r1(rx + o + 4 * Math.sin((y - y0) / 40)) + ' ' + r1(y); pen = true; } return el('path', { d: q, class: 'ink', 'stroke-opacity': 0.2, 'stroke-dasharray': '12 24' }, L.mid); });
  // 3 buildings: a frame in progress, bays still to come, a plot next to it
  const b0 = bandY(2) + bh * 0.3, b1 = bandY(3) - bh * 0.12, bx0 = X(0.1), bx1 = X(0.72), nx = Math.max(3, Math.round((bx1 - bx0) / 46)), ny = Math.max(2, Math.round((b1 - b0) / 40)), kb = Math.max(1, Math.round(nx * 0.6)), bxm = bx0 + (bx1 - bx0) * kb / nx;
  let solid = boxD(bx0, b0, bxm - bx0, b1 - b0), grid = '', cols = '', dash = `M${r1(bxm)} ${r1(b0)}H${r1(bx1)}V${r1(b1)}H${r1(bxm)}`, dgrid = '';
  for (let i = 1; i < nx; i++) { const x = bx0 + (bx1 - bx0) * i / nx; if (i < kb) grid += seg(x, b0, x, b1); else dgrid += seg(x, b0, x, b1); }
  for (let j = 1; j < ny; j++) { const y = b0 + (b1 - b0) * j / ny; grid += seg(bx0, y, bxm, y); dgrid += seg(bxm, y, bx1, y); }
  for (let i = 0; i <= kb; i++) for (let j = 0; j <= ny; j++) cols += boxD(bx0 + (bx1 - bx0) * i / nx - 2, b0 + (b1 - b0) * j / ny - 2, 4, 4);
  el('path', { d: solid + cols, 'stroke-opacity': 0.34 }, art);
  el('path', { d: grid, 'stroke-opacity': 0.14 }, art);
  el('path', { d: dash, 'stroke-opacity': 0.3, 'stroke-dasharray': '3 5' }, art);
  el('path', { d: dgrid, 'stroke-opacity': 0.12, 'stroke-dasharray': '3 5' }, art);
  el('path', { d: seg(bxm, b0 - 8, bxm, b1 + 8), class: 'acc', 'stroke-opacity': 0.7 }, art);
  el('path', { d: zoneHatch(X(0.78), b0, pw * 0.16, b1 - b0, 7) + boxD(X(0.78), b0, pw * 0.16, b1 - b0), 'stroke-opacity': 0.24 }, art);
  // 4 water works: a canal with a sluice gate, embankments, a pump house
  const c3 = mid(3), cw = 20;
  el('path', { d: seg(VX, c3 - cw, W, c3 - cw) + seg(VX, c3 + cw, W, c3 + cw), 'stroke-opacity': 0.34 }, art);
  let et = '';
  for (let x = VX + 6; x < W; x += 11) { const len = Math.round((x - VX) / 11) % 2 ? 9 : 5; et += seg(x, c3 - cw, x, c3 - cw - len) + seg(x, c3 + cw, x, c3 + cw + len); }
  el('path', { d: et, 'stroke-opacity': 0.22 }, art);
  const gx = X(0.58);
  el('path', { d: boxD(gx - 4, c3 - cw - 7, 8, 14) + boxD(gx - 4, c3 + cw - 7, 8, 14), class: 'bld', 'stroke-opacity': 0.4 }, art);
  el('path', { d: seg(gx - 2, c3 - cw + 7, gx - 2, c3 + cw - 7) + seg(gx + 2, c3 - cw + 7, gx + 2, c3 + cw - 7), class: 'acc', 'stroke-opacity': 0.8 }, art);
  const pz = { x: X(0.66), y: c3 - cw - 14 - 30, w: 36, h: 26 };
  el('path', { d: boxD(pz.x, pz.y, pz.w, pz.h) + boxD(pz.x + 7, pz.y + 7, 12, 12) + seg(pz.x + 24, pz.y + pz.h, pz.x + 24, c3 - cw) + seg(pz.x + 30, pz.y + pz.h, pz.x + 30, c3 - cw), class: 'bld', 'stroke-opacity': 0.38 }, art);
  el('circle', { cx: r1(X(0.88)), cy: r1(c3 - cw - 30), r: 16, class: 'bld', 'stroke-opacity': 0.34 }, art);
  el('circle', { cx: r1(X(0.88)), cy: r1(c3 - cw - 30), r: 9, 'stroke-opacity': 0.2 }, art);
  const cflow = [-9, 0, 9].map(o => el('path', { d: seg(VX, c3 + o, W, c3 + o), class: 'ink', 'stroke-opacity': 0.2, 'stroke-dasharray': '12 24' }, L.mid));
  const lanes = [1, -1].map(dir => { const pts = []; dots(pts, dir > 0 ? VX : W + 10, c1 + dir * 6, dir > 0 ? W + 10 : VX, c1 + dir * 6); return route(pts, 8); });
  const cars = zoneCars(L, lanes, 4, r, 9);
  const place = t => { const u = reduce ? 0.4 : (t / 6000) % 2, f = 0.5 - 0.5 * Math.cos(Math.PI * (u < 1 ? u : 2 - u)); aim(roller, xp - 60 - f * 120, c0, u < 1 ? 180 : 0); };
  place(0);
  return {
    spotR: Math.min(250, pw * 0.45),
    idle: t => [VX + pw * (0.5 + 0.3 * Math.sin(t * 0.00035)), H / 2 + H * 0.2 * Math.sin(t * 0.0005 + 1)],
    ring: () => {},
    update(sx, sy, t, dt) {
      if (reduce) return;
      cars.step(dt); place(t);
      flows.forEach((f, i) => f.setAttribute('stroke-dashoffset', r1(-t * 0.012 * (1 + i * 0.1))));
      cflow.forEach((f, i) => f.setAttribute('stroke-dashoffset', r1(-t * 0.012 * (1 + i * 0.1))));
    }
  };
}

start(zones);

// Pointer reactions of the small drawing (a mouse, or a finger dragged across it). Nothing here is needed to read the page,
// and it is all off for reduced motion and data saver.
if (!reduce && foot) {
  const { art, lock, clamp, watch, pt } = foot;
  // Services: each drawing is a group (.obj). Over one, the pointer makes it grow a little and turn orange, marks its
  // service name, and shows a small reaction: the bridge deck gets a dot and its nearest hanger lights, the building
  // fills up to the pointer's height, the canal ripples, the embankment shows a level line. A service name lights
  // its drawing the same way (hover, or a tap on touch), and a tap on a drawing marks its service name.
  const objs = {}; art.querySelectorAll('.obj').forEach((g) => { objs[g.dataset.k] = g; });
  const floors = [...art.querySelectorAll('.fl')], hangs = [...art.querySelectorAll('.hang')];
  const items = [...document.querySelectorAll('.rows > li')], keys = ['road', 'bridge', 'bld', 'canal'];
  const dot = el('circle', { cx: 300, cy: 146, r: 3.2, class: 'solidov', opacity: 0 }, objs.bridge);
  const lvl = el('path', { d: 'M0 0', class: 'ovl dash', opacity: 0 }, objs.road);
  const cw = el('path', { d: 'M0 0', class: 'ovl', opacity: 0 }, art.querySelector('g[clip-path]'));
  const on = { b: false, f: false, e: false }, cs = { on: false, px: 700, amp: 0, raf: 0 };
  const canalFrame = (now) => {
    cs.raf = requestAnimationFrame(canalFrame);
    cs.amp += ((cs.on ? 1 : 0) - cs.amp) * 0.08;
    const ph = (now / 1000 * 3.6) % 36;
    let d = '';
    for (let x = 632; x <= 768; x += 2) {
      const dx = x - cs.px;
      const y = 194 - 3 * Math.sin(2 * Math.PI * (x - 584 - ph) / 36) + cs.amp * 2.5 * Math.exp(-dx * dx / 700) * Math.sin(dx / 3 - now / 140);
      d += `${x === 632 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
    }
    cw.setAttribute('d', d);
    if (!cs.on && cs.amp < 0.02) { cancelAnimationFrame(cs.raf); cs.raf = 0; art.classList.remove('aim-canal'); cw.setAttribute('opacity', 0); lock(); }
  };
  const bridgeOff = () => { if (!on.b) return; on.b = false; art.classList.remove('aim-bridge'); hangs.forEach((h) => { h.style.strokeOpacity = ''; }); dot.setAttribute('opacity', 0); lock(); };
  const floorsOff = () => { if (!on.f) return; on.f = false; art.classList.remove('aim-bld'); floors.forEach((f) => { f.style.fillOpacity = ''; }); lock(); };
  const embOff = () => { on.e = false; lvl.setAttribute('opacity', 0); };
  const allOff = () => { bridgeOff(); floorsOff(); embOff(); cs.on = false; };
  let hotK = null, cur = null, last = 'mouse';
  const hot = (k) => { if (k === hotK) return; hotK = k; keys.forEach((n) => objs[n].classList.toggle('hot', n === k)); };
  const mark = (k) => items.forEach((li, i) => li.classList.toggle('on', keys[i] === k));
  const link = (k) => { cur = k; keys.forEach((n) => art.classList.toggle('l-' + n, n === k)); mark(k); hot(k); lock(); };
  const zone = (p) => (p.x > 35 && p.x < 165 && p.y > 88 && p.y < 184 ? 'road' : p.x > 200 && p.x < 400 && p.y > 95 && p.y < 176 ? 'bridge'
    : p.x > 430 && p.x < 550 && p.y > 40 && p.y < 190 ? 'bld' : p.x > 620 && p.x < 780 && p.y > 150 && p.y < 215 ? 'canal' : null);
  items.forEach((li, i) => {
    li.addEventListener('pointerdown', (e) => { last = e.pointerType; });
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') link(keys[i]); });
    li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') link(null); });
    li.addEventListener('click', () => { if (last !== 'mouse') link(cur === keys[i] ? null : keys[i]); });
  });
  watch((p) => {
    const z = zone(p);
    if (z === 'bridge') {
      on.b = true; art.classList.add('aim-bridge');
      const bx = clamp(p.x, 212, 388), ni = Math.abs(bx - 260) < Math.abs(bx - 300) ? 0 : Math.abs(bx - 340) < Math.abs(bx - 300) ? 2 : 1;
      dot.setAttribute('cx', bx.toFixed(1)); dot.setAttribute('opacity', 1);
      hangs.forEach((h, i) => { h.style.strokeOpacity = i === ni ? 1 : 0.2; });
    } else bridgeOff();
    if (z === 'bld') {
      on.f = true; art.classList.add('aim-bld');
      const n = clamp(Math.ceil((180 - p.y) / 24), 0, 5);
      floors.forEach((f, i) => { f.style.fillOpacity = i < n ? 0.24 : 0; });
    } else floorsOff();
    if (z === 'canal') {
      cs.on = true; cs.px = clamp(p.x, 640, 760); art.classList.add('aim-canal'); cw.setAttribute('opacity', 1);
      if (!cs.raf) cs.raf = requestAnimationFrame(canalFrame);
    } else cs.on = false;
    if (z === 'road') {
      const y = clamp(p.y, 98, 176), xl = 50 + (180 - y) / 2, xr = 150 - (180 - y) / 2;
      lvl.setAttribute('d', `M${xl.toFixed(1)} ${y.toFixed(1)}H${xr.toFixed(1)}M${xl.toFixed(1)} ${(y - 4).toFixed(1)}V${(y + 4).toFixed(1)}M${xr.toFixed(1)} ${(y - 4).toFixed(1)}V${(y + 4).toFixed(1)}`);
      lvl.setAttribute('opacity', 1);
    } else embOff();
    if (!cur) { mark(z); hot(z); }
  }, () => { allOff(); if (!cur) { mark(null); hot(null); } });
  art.addEventListener('pointerup', (e) => {       // a tap on a drawing marks its service, and brings the text into view on a small screen
    if (e.pointerType === 'mouse') return;
    const p = pt(e), z = p && zone(p); if (!z) return;
    link(cur === z ? null : z);
    const li = items[keys.indexOf(z)], r = li.getBoundingClientRect();
    if (cur && (r.top < 0 || r.bottom > innerHeight)) li.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}
