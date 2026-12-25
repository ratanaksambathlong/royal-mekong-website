import { reduce, el, r1, seg, glide, route, dots, drive, W, H, VX, start, foot } from './shared.js?v=36';

// Projects: a road drawn the way a site plan shows it (plan above, long section below), with a section line that follows the pointer
function alignment(L) {
  const top = Math.max(110, (document.querySelector('.bar') ? document.querySelector('.bar').offsetHeight : 90) + 20), pw = W - VX;
  const x0 = VX + 24, x1 = W - 24, span = x1 - x0, ph = H - top - 36;
  const art = el('g', { class: 'ink' }, L.art);
  // faint grid
  let grid = '';
  for (let x = VX + 20; x <= W; x += 40) grid += seg(x + 0.5, 0, x + 0.5, H);
  for (let y = 0; y <= H; y += 40) grid += seg(VX, y + 0.5, W, y + 0.5);
  el('path', { d: grid, class: 'ink', 'stroke-opacity': 0.06 }, L.back);
  // plan: the centre line of a winding road, its two edges and the chainage ticks
  const cy = top + ph * 0.24, amp = Math.min(70, ph * 0.13);
  const yAt = x => { const u = (x - x0) / span; return cy + amp * Math.sin(u * Math.PI * 2.1 + 0.6) * (0.55 + 0.45 * u); };
  const line = off => { let d = ''; for (let i = 0; i <= 160; i++) { const x = VX + (W - VX) * i / 160; d += (i ? 'L' : 'M') + r1(x) + ' ' + r1(yAt(x) + off); } return d; };
  el('path', { d: line(-11) + line(11), 'stroke-opacity': 0.34 }, art);
  el('path', { d: line(0), 'stroke-opacity': 0.2, 'stroke-dasharray': '7 7' }, art);
  const n = Math.max(3, Math.min(8, Math.round(span / 90)));
  let ticks = '';
  for (let i = 0; i <= n; i++) {
    const x = x0 + span * i / n;
    ticks += seg(x, yAt(x) - 19, x, yAt(x) - 13);
    const t = el('text', { x: r1(x), y: r1(yAt(x) - 25), 'text-anchor': i === 0 ? 'start' : i === n ? 'end' : 'middle', 'fill-opacity': 0.5, 'font-size': 10 }, L.top);
    t.textContent = `${i}+000`;
  }
  el('path', { d: ticks, 'stroke-opacity': 0.4 }, art);
  // long section: existing ground (broken line), design level (solid), one bridge span
  const base = top + ph * 0.76, rise = ph * 0.2;
  const ground = u => base - rise * (0.42 + 0.28 * Math.sin(u * 9.1) + 0.14 * Math.sin(u * 23.7 + 1) - (u > 0.56 && u < 0.7 ? 0.5 * Math.sin((u - 0.56) / 0.14 * Math.PI) : 0));
  const grade = u => base - rise * (0.62 + 0.1 * Math.sin(u * 3.2 + 0.4));
  let g = '', d = '', v = '';
  for (let i = 0; i <= 200; i++) { const u = i / 200, x = x0 + span * u; g += (i ? 'L' : 'M') + r1(x) + ' ' + r1(ground(u)); d += (i ? 'L' : 'M') + r1(x) + ' ' + r1(grade(u)); }
  const datum = base + rise * 0.5;
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + span * u; v += seg(x, grade(u), x, datum); }
  el('path', { d: g, 'stroke-opacity': 0.32, 'stroke-dasharray': '3 5' }, art);
  el('path', { d, 'stroke-opacity': 0.45 }, art);
  el('path', { d: seg(x0, datum, x1, datum), 'stroke-opacity': 0.3 }, art);
  el('path', { d: v, 'stroke-opacity': 0.14 }, art);
  let pier = '';
  for (const u of [0.565, 0.61, 0.655, 0.7]) pier += seg(x0 + span * u - 2, grade(u), x0 + span * u - 2, ground(u)) + seg(x0 + span * u + 2, grade(u), x0 + span * u + 2, ground(u));
  el('path', { d: pier, 'stroke-opacity': 0.35 }, art);
  // the section line and its two markers
  const sect = el('path', { class: 'acc', 'stroke-opacity': 0.55, 'stroke-dasharray': '10 4 2 4' }, L.top);
  const onPlan = el('circle', { r: 4, class: 'solid' }, L.top), onSect = el('circle', { r: 4, class: 'solid' }, L.top);
  const mark = sx => {
    const x = Math.min(x1, Math.max(x0, sx));
    sect.setAttribute('d', seg(x, top, x, datum + 8));
    onPlan.setAttribute('cx', r1(x)); onPlan.setAttribute('cy', r1(yAt(x)));
    onSect.setAttribute('cx', r1(x)); onSect.setAttribute('cy', r1(grade((x - x0) / span)));
  };
  mark(x0 + span * 0.35);
  // two vehicles keeping their lanes; they set out and leave beyond the edges of the drawing, so none is seen to jump back
  const from = VX - 20, run = W + 20 - from;
  const cars = [1, -1].map((dir, i) => {
    const pts = [];
    for (let k = 0; k < 60; k++) {
      const a = dir > 0 ? from + run * k / 60 : from + run - run * k / 60, b = dir > 0 ? from + run * (k + 1) / 60 : from + run - run * (k + 1) / 60;
      dots(pts, a, yAt(a) + dir * 5, b, yAt(b) + dir * 5);
    }
    return { id: i, rt: route(pts, 6), s: 0, v0: 0.022, v: 0.022, free: 0, wait: 0, n: el('rect', { x: -4, y: -1.5, width: 8, height: 3, 'fill-opacity': 0.6, class: 'solid-ink' }, L.mid) };
  });
  cars[0].s = run * 0.15; cars[1].s = run * 0.55;
  const place = (c, x, y, a) => c.n.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) rotate(${r1(a * 180 / Math.PI)})`);
  const gap = { stop: 18, slow: 42, half: 4, same: 0.7, clear: 6 };
  drive(cars, 0, gap, place);
  return {
    spotR: Math.min(200, pw * 0.4), band: true,
    idle: t => [VX + pw * (0.5 + 0.34 * Math.sin(t * 0.0003 - 0.45)), 0],
    update(sx, sy, t, dt) { mark(sx); if (!reduce) drive(cars, dt, gap, place); }
  };
}

start(alignment);

// The small drawing: over the road or the bridge the pointer turns that part orange. All off for reduced motion and data saver.
if (!reduce && foot) {
  const { art, watch } = foot;
  const objs = [...art.querySelectorAll('.obj')];
  const hot = k => objs.forEach(g => g.classList.toggle('hot', g.dataset.k === k));
  watch(p => hot(p.x < 250 ? 'road' : p.x > 300 && p.x < 520 ? 'bridge' : p.x > 560 ? 'post' : null), () => hot(null));
}
