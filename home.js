import { reduce, el, r1, rng, hash, seg, lights, aim, glide, route, dots, drive, spread, W, H, ptr, start } from './shared.js?v=34';

// Home: isometric wireframe city
function city(L) {
  const TW = Math.max(52, Math.min(100, W / 17)), TH = TW / 2, S = TW / 56, R = 6, M = 0.16;
  const ox = W / 2, oy = H / 2;
  const P = (x, y, z) => [ox + (x - y) * TW / 2, oy + (x + y) * TH / 2 - z];
  const pt = (x, y, z) => { const q = P(x, y, z); return r1(q[0]) + ' ' + r1(q[1]); };
  const K = Math.ceil((W / TW + (H + 200) / TH) / 2) + 3;
  const mod = a => ((a % R) + R) % R;
  let edges = '', dash = '';
  const cells = [];
  for (let i = -K; i < K; i++) for (let j = -K; j < K; j++) {
    const c = P(i + 0.5, j + 0.5, 0);
    if (c[0] < -70 || c[0] > W + 70 || c[1] < -30 || c[1] > H + 210) continue;
    const ri = mod(i) === 0, rj = mod(j) === 0;
    if (ri && rj) continue;
    if (ri) {
      edges += seg(...P(i, j, 0), ...P(i, j + 1, 0)) + seg(...P(i + 1, j, 0), ...P(i + 1, j + 1, 0));
      dash += seg(...P(i + 0.5, j + 0.2, 0), ...P(i + 0.5, j + 0.8, 0));
    } else if (rj) {
      edges += seg(...P(i, j, 0), ...P(i + 1, j, 0)) + seg(...P(i, j + 1, 0), ...P(i + 1, j + 1, 0));
      dash += seg(...P(i + 0.2, j + 0.5, 0), ...P(i + 0.8, j + 0.5, 0));
    } else {
      const u = hash(i, j, 1);
      if (u < 0.46) continue;                                   // empty plot
      if (u < 0.48) cells.push({ i, j, lot: true });            // empty lot with a crane
      else cells.push({ i, j, b: (u < 0.97 ? 12 + hash(i, j, 2) * 38 : 80 + hash(i, j, 2) * 50) * S });
    }
  }
  cells.sort((a, b) => (a.i + a.j) - (b.i + b.j));              // back to front
  const roads = el('g', { class: 'ink' }, L.art);
  el('path', { d: edges, 'stroke-opacity': 0.26 }, roads);
  el('path', { d: dash, 'stroke-opacity': 0.14, 'stroke-dasharray': '3 5' }, roads);

  // a few small cars on the roads that cross the screen
  const r = rng(7), range = (ax, strip) => {
    let lo = null, hi = null;
    for (let p = -K; p <= K; p += 0.5) {
      const q = ax ? P(strip + 0.5, p, 0) : P(p, strip + 0.5, 0);
      if (q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H) { if (lo === null) lo = p; hi = p; }
    }
    return lo === null || hi - lo < 4 ? null : { ax, strip, lo, hi };
  };
  const roadsOn = [];
  for (let s = Math.ceil(-K / R) * R; s <= K; s += R) for (const ax of [0, 1]) { const q = range(ax, s); if (q) roadsOn.push(q); }
  const cars = [], U = Math.max(1, S), unit = Math.hypot(TW / 2, TH / 2);
  for (let k = 0; k < Math.min(6, roadsOn.length); k++) {
    const q = roadsOn.splice(Math.floor(r() * roadsOn.length), 1)[0], dir = r() < 0.5 ? 1 : -1, lane = dir > 0 ? 0.32 : 0.68;
    const v = (0.012 + r() * 0.015) / 16.7, p0 = q.lo + r() * (q.hi - q.lo);
    // the road is driven from one end to the other, a little beyond the screen, so cars appear and leave out of sight
    const a = q.lo - 1, b = q.hi + 1, ends = dir > 0 ? [a, b] : [b, a];
    const at = p => q.ax ? P(q.strip + lane, p, 0) : P(p, q.strip + lane, 0);
    const pts = []; dots(pts, ...at(ends[0]), ...at(ends[1]));
    const v0 = v * unit;                                     // px per millisecond
    cars.push({ id: k, rt: route(pts), s: Math.abs(p0 - ends[0]) * unit, v0, v: v0, free: 0, wait: 0,
      n: el('circle', { r: 1.6 * U, 'fill-opacity': 0.6, class: 'solid-ink' }, L.mid), b: lights(L, 13 * U, 3.5 * U, 0) });
  }
  const place = (c, x, y, a) => {
    c.n.setAttribute('cx', r1(x)); c.n.setAttribute('cy', r1(y - 1));
    aim(c.b, x, y - 1, a * 180 / Math.PI);                 // the beam points the way the car drives
  };
  const gap = { stop: 9 * U, slow: 26 * U, half: 0.22 * TH, same: 0.8, clear: 8 * U };
  spread(cars, 16 * U, r);
  drive(cars, 0, gap, place);

  const faces = (c, h) => {
    const x0 = c.i + M, x1 = c.i + 1 - M, y0 = c.j + M, y1 = c.j + 1 - M;
    return `M${pt(x1, y0, 0)}L${pt(x1, y1, 0)}L${pt(x1, y1, h)}L${pt(x1, y0, h)}Z` +
           `M${pt(x0, y1, 0)}L${pt(x1, y1, 0)}L${pt(x1, y1, h)}L${pt(x0, y1, h)}Z` +
           `M${pt(x1, y0, h)}L${pt(x1, y1, h)}L${pt(x0, y1, h)}L${pt(x0, y0, h)}Z`;
  };
  // a tower crane standing in the middle of an empty lot (the dashed square)
  const crane = (c, h) => {
    const x = c.i + 0.5, y = c.j + 0.5, A = 0.85, B = 0.35, m = 0.06, apex = h + 24 * S, step = 9 * S;
    const dx = Math.cos(c.th), dy = Math.sin(c.th);                   // which way the jib points (grid direction)
    const tip = P(x + A * dx, y + A * dy, h), tail = P(x - B * dx, y - B * dy, h), hook = P(x + A * 0.8 * dx, y + A * 0.8 * dy, h);
    // lattice mast: two rails with cross bracing
    let d = seg(...P(x, y - m, 0), ...P(x, y - m, apex)) + seg(...P(x, y + m, 0), ...P(x, y + m, apex));
    for (let z = 0, k = 0; z + step <= apex + 0.1; z += step, k++) d += k % 2 ? seg(...P(x, y + m, z), ...P(x, y - m, z + step)) : seg(...P(x, y - m, z), ...P(x, y + m, z + step));
    const top = P(x, y, apex);
    return d + seg(...tail, ...tip) +                                  // jib and counter-jib
           seg(...top, ...tip) + seg(...top, ...tail) +
           seg(hook[0], hook[1], hook[0], hook[1] + c.hk);             // hook line
  };
  const site = c => `M${pt(c.i + M, c.j + M, 0)}L${pt(c.i + 1 - M, c.j + M, 0)}L${pt(c.i + 1 - M, c.j + 1 - M, 0)}L${pt(c.i + M, c.j + 1 - M, 0)}Z`;
  const bg = el('g', { class: 'ink' }, L.mid);
  const lg = el('g', { class: 'acc' }, L.mid);
  for (const c of cells) {
    if (c.lot) {
      c.sn = el('path', { d: site(c), 'stroke-opacity': 0.35, 'stroke-dasharray': '3 4' }, lg);
      c.h = 48 * S; c.g = 0; c.th = 0; c.thd = 0; c.hk = 20 * S; c.ph = hash(c.i, c.j, 5) * 6.28; c.n = el('path', { d: crane(c, c.h), 'stroke-opacity': 0.6 }, lg);
    }
    else { c.cur = c.h = c.b; c.g = 0; c.n = el('path', { d: faces(c, c.b), class: 'bld', 'stroke-opacity': 0.26 }, bg); }
  }

  // Tap or click an empty lot: a building rises there floor by floor in orange, then settles to the normal line colour
  // and behaves like the others. A second tap on it takes it away and the lot is empty again.
  const FH = 7 * S, RISE = 2800;
  const stack = (c, h) => {
    let d = faces(c, h);
    const x0 = c.i + M, x1 = c.i + 1 - M, y0 = c.j + M, y1 = c.j + 1 - M;
    for (let z = FH; z < h - 0.5; z += FH) d += `M${pt(x1, y0, z)}L${pt(x1, y1, z)}L${pt(x0, y1, z)}`;
    return d;
  };
  const mount = c => {                                              // put the new building in its place in the back-to-front order
    const nxt = cells.find(o => (o.bn || (!o.lot && o.n)) && (o.i + o.j) > (c.i + c.j));
    c.bn = el('path', { d: 'M0 0', class: 'bld lit grown', 'stroke-opacity': 0.85 }, null);
    bg.insertBefore(c.bn, nxt ? (nxt.bn || nxt.n) : null);
  };
  const tap = (px, py, t) => {
    const a = (px - ox) / (TW / 2), b = (py - oy) / (TH / 2), cx = Math.floor((a + b) / 2), cy = Math.floor((b - a) / 2);
    const c = cells.find(o => o.lot && o.i === cx && o.j === cy);
    if (!c) return false;
    if (c.mode) {                                                   // clear it
      c.mode = 0; c.bn.remove(); c.bn = null; c.sn.style.visibility = ''; c.n.style.visibility = '';
      return true;
    }
    c.mode = 1; c.t0 = t; c.nf = 3 + Math.floor(hash(c.i, c.j, 9) * 5); c.bh = c.nf * FH; c.bc = 0; c.bg = 0;
    c.sn.style.visibility = 'hidden'; mount(c);
    return true;
  };

  return {
    tap,
    spotR: TW * 3.4,
    idle: t => { const q = P(6 * Math.sin(t * 0.00035), -2 + 5 * Math.sin(t * 0.0005 + 1.3), 0); return q; },
    update(sx, sy, t, dt, on) {
      const a = (sx - ox) / (TW / 2), b = (sy - oy) / (TH / 2), px = (a + b) / 2, py = (b - a) / 2;
      const k = 1 - Math.pow(0.92, dt / 16.7);
      for (const c of cells) {
        const g = on ? Math.exp(-((c.i + 0.5 - px) ** 2 + (c.j + 0.5 - py) ** 2) / 9) : 0;
        if (c.mode) {
          if (c.mode === 1) {
            if (c.t0 === null) c.t0 = t;
            const p = Math.min(1, (t - c.t0) / RISE), f = p * c.nf, fl = Math.floor(f), fr = f - fl;
            c.bc = Math.min(c.bh, (fl + fr * fr * (3 - 2 * fr)) * FH);          // each floor eases up, one after the other
            c.n.style.visibility = p > 0.5 ? 'hidden' : '';                    // the crane steps aside while it is built
            c.bn.setAttribute('d', stack(c, c.bc));
            if (p >= 1) {
              c.mode = 2; c.cur = c.h2 = c.bh; c.g2 = 0; c.n.style.visibility = 'hidden';
              c.bn.setAttribute('d', faces(c, c.bh)); c.bn.classList.remove('lit'); c.bn.setAttribute('stroke-opacity', 0.26);
            }
            continue;
          }
          const tgt = c.bh + 60 * S * g;
          c.cur += reduce ? tgt - c.cur : (tgt - c.cur) * k;
          if (Math.abs(c.cur - c.h2) > 0.1) { c.h2 = c.cur; c.bn.setAttribute('d', faces(c, c.cur)); }
          if (Math.abs(g - c.g2) > 0.02 || (g === 0 && c.g2 !== 0)) {
            c.g2 = g; c.bn.setAttribute('stroke-opacity', Math.min(1, (0.26 + 0.55 * g) * (g > 0.35 ? 1.15 : 1))); c.bn.classList.toggle('lit', g > 0.35);
          }
          continue;
        }
        if (c.lot) {
          const h = (48 + 16 * g) * S;
          // the jib turns slowly toward the pointer when it is near, with a faint sway of its own; the hook bobs
          const cx = c.i + 0.5, cy = c.j + 0.5, sway = reduce ? 0 : 0.18 * Math.sin(t * 0.0004 + c.ph);
          let tgt = sway;
          if (on) {
            const ex = px - cx, ey = py - cy, w = Math.exp(-(ex * ex + ey * ey) / 30);
            if (w > 0.05) { const df = Math.atan2(Math.sin(Math.atan2(ey, ex) - sway), Math.cos(Math.atan2(ey, ex) - sway)); tgt = sway + df * w * 0.8; }
          }
          if (reduce) c.th = tgt; else glide(c, 'th', tgt, dt, 0.0005, 0.0000008, 0.003);
          const th = c.th;
          const hk = (20 + (reduce ? 0 : 3 * Math.sin(t * 0.0007 + c.ph))) * S;
          if (Math.abs(h - c.h) > 0.1 || Math.abs(th - c.thd) > 0.002 || Math.abs(hk - c.hk) > 0.15) { c.h = h; c.thd = th; c.hk = hk; c.n.setAttribute('d', crane(c, h)); }
          if (Math.abs(g - c.g) > 0.02 || (g === 0 && c.g !== 0)) { c.g = g; c.n.setAttribute('stroke-opacity', 0.6 + 0.3 * g); }
          continue;
        }
        const tgt = c.b + 60 * S * g;
        c.cur += reduce ? tgt - c.cur : (tgt - c.cur) * k;
        const moved = Math.abs(c.cur - c.h) > 0.1, tint = Math.abs(g - c.g) > 0.02 || (g === 0 && c.g !== 0);
        if (moved) { c.h = c.cur; c.n.setAttribute('d', faces(c, c.cur)); }
        if (tint) {
          c.g = g;
          c.n.setAttribute('stroke-opacity', Math.min(1, (0.26 + 0.55 * g) * (g > 0.35 ? 1.15 : 1)));
          c.n.classList.toggle('lit', g > 0.35);
        }
      }
      if (!reduce) drive(cars, dt, gap, place);
    }
  };
}

let scene = null;
start(city, s => { scene = s; });

// A mouse that rests for 4 seconds lets go of the drawing, so it drifts on its own again; the next move takes it back.
if (!reduce) {
  let timer = 0;
  window.addEventListener('pointermove', () => { clearTimeout(timer); timer = setTimeout(() => { ptr.on = false; }, 4000); }, { passive: true });
}

// Home: a tap or click on an empty lot grows a building there (not over the text, the header or any link or button)
if (!reduce) {
  document.addEventListener('click', e => {
    if (!scene || e.target.closest('a, button, input, select, textarea, label, header, h1, p')) return;
    if (String(window.getSelection && window.getSelection()).length) return;
    scene.tap(e.clientX, e.clientY, null);
  });
}
