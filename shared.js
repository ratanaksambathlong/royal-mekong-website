const NS = 'http://www.w3.org/2000/svg';
export const svg = document.getElementById('bg');
const kind = document.body.dataset.bg;       // 'city' is Home: a full-screen drawing, also on phones
// still drawing for reduced motion, and for phones in data-saver mode
const saveData = !!(navigator.connection && navigator.connection.saveData);
export const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || saveData;

export const el = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
export const r1 = n => Math.round(n * 10) / 10;
export const r2 = n => Math.round(n * 100) / 100;
export const rng = seed => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };
// the same cell always gets the same number, whatever the screen size
export const hash = (a, b, s) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const seg = (x1, y1, x2, y2) => `M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`;
// dark mode: every car gets a warm glow and a headlight beam (hidden by CSS in light mode)
export const lights = (L, len, hw, rad, x0 = 0) => {                  // x0: how far in front of the vehicle's centre the beam starts (the front of the vehicle)
  const g = el('g', { class: 'beam' }, L.mid);
  if (rad) el('circle', { r: rad, fill: 'url(#halog)' }, g);
  el('path', { d: `M${r1(x0)} 0L${r1(x0 + len)} ${-hw}L${r1(x0 + len)} ${hw}Z`, fill: 'url(#beamg)' }, g);
  return g;
};
export const aim = (g, x, y, deg, hidden) => {
  g.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) rotate(${deg})`);
  g.style.visibility = hidden ? 'hidden' : '';
};

// Smooth motion for everything that follows the pointer or goes back to its idle movement: like a well-damped spring. It speeds up and slows
// down softly, never snaps and never overshoots. o[k] is the value, tg where it should go, dt in ms, T how long it takes to catch up (ms), vmax its top speed (per ms).
export const glide = (o, k, tg, dt, T, vmax) => {
  if (!dt) return;
  const vk = '_v' + k, w = 2 / T, x = w * dt, f = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const d = Math.max(-vmax * T, Math.min(vmax * T, o[k] - tg)), v = o[vk] || 0, m = (v + w * d) * dt, to = o[k] - d + (d + m) * f;
  if ((tg - o[k]) * (to - tg) > 0) { o[k] = tg; o[vk] = 0; } else { o[k] = to; o[vk] = (v - w * m) * f; }
};

// ---- traffic (Home, Services, Contact) ----
// A car follows a route (a smooth line it drives along, round the roundabout where there is one) and never
// disappears. It keeps its distance: behind another car on the same line it slows down; where two roads cross,
// the car with the lower number goes first and the other waits a moment. Cars only reappear at the edge of the screen.
export const route = (pts, soft, turns) => {
  pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6);   // a repeated point would give a zero-length piece with no heading
  if (soft) {                                                   // round the corners: each point moves to the average of its neighbours
    pts = pts.map((p, i) => {
      const w = Math.min(soft, i, pts.length - 1 - i);
      let sx = 0, sy = 0;
      for (let j = i - w; j <= i + w; j++) { sx += pts[j][0]; sy += pts[j][1]; }
      return [sx / (2 * w + 1), sy / (2 * w + 1)];
    });
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  // turns: the speed a car may keep on each stretch of this route so that it never swings round faster than about 70 degrees a second
  const hv = pts.map((p, i) => {                                 // heading at each point: the average direction of the pieces on either side
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  });
  let vm = null;
  if (turns) {
    const hd = (i) => Math.atan2(pts[Math.min(i + 1, pts.length - 1)][1] - pts[i][1], pts[Math.min(i + 1, pts.length - 1)][0] - pts[i][0]);
    const cap = pts.map((_, i) => {
      const a = Math.max(0, i - 4), b = Math.min(pts.length - 2, i + 4);
      let d = Math.abs(hd(b) - hd(a)); if (d > Math.PI) d = 2 * Math.PI - d;
      const l = cum[b] - cum[a] || 1;
      return d < 0.02 ? 1 : Math.min(1, 0.0012 * l / d);         // radians a millisecond: 0.0012 is about 70 degrees a second; px/ms = rate / curvature
    });
    vm = s => {                                                  // slowest allowed speed over the next 32 px
      let m = 1;
      for (let i = Math.floor(Math.min(Math.max(s, 0), len) / (len / (pts.length - 1 || 1))); i < pts.length && cum[i] < s + 32; i++) m = Math.min(m, cap[i]);
      return m;
    };
  }
  return {
    len, vmax: vm,
    at(s) {
      s = Math.min(Math.max(s, 0), len - 1e-6);
      let a = 0, b = cum.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= s) a = m; else b = m; }
      const f = (s - cum[a]) / ((cum[b] - cum[a]) || 1), p = pts[a], q = pts[b];
      let dh = hv[b] - hv[a]; if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI;
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, hv[a] + dh * f];   // the heading eases from one point's heading to the next, so the nose swings smoothly
    }
  };
};
// points every 2 px along a straight line
export const dots = (out, x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2)); for (let i = 0; i <= n; i++) out.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
// cars: { rt, s, v0, v, id, n, b }. o: { stop, slow, half } in px. place(c, x, y, rad) draws one.
// Optional in o: acc / dec (px per ms per ms the car may speed up / slow down by, default 0.0001 / 0.0004), ease (1 / ms: eases the speed towards its target instead of changing at the full rate),
// look / lead / ramp (ms: how far ahead a crossing car is looked for, and when a car starts to give way and has stopped), smooth (continuous version of the give-way rules: no flicker between go and wait).
export const drive = (cars, dt, o, place) => {
  while (dt > 0) {
    const h = Math.min(dt, 33); dt -= h;
    for (const c of cars) { const q = c.rt.at(c.s); c.x = q[0]; c.y = q[1]; c.a = q[2]; c.cx = Math.cos(q[2]); c.cy = Math.sin(q[2]); }
    for (const c of cars) {
      let tgt = c.rt.vmax ? Math.max(0.005, Math.min(c.v0, c.rt.vmax(c.s))) : c.v0;
      for (const d of cars) {
        if (d === c) continue;
        const dx = d.x - c.x, dy = d.y - c.y;
        if (o.smooth && d.rt === c.rt) {                                        // two cars on the same route (a circuit): the one behind keeps its distance along the route, round the corners too
          let ds = d.s - c.s; if (ds < 0) ds += c.rt.len;
          if (ds <= o.slow) tgt = Math.min(tgt, c.v0 * Math.min(1, Math.max(0, (ds - o.stop) / (o.slow - o.stop))));
          continue;
        }
        if (c.cx * d.cx + c.cy * d.cy > o.same) {                               // roughly the same direction: wait for the car in front
          const along = dx * c.cx + dy * c.cy, side = Math.abs(dx * c.cy - dy * c.cx);
          const back = -(dx * d.cx + dy * d.cy);                                // would the other car also count me as ahead of it (two lanes meeting at a shallow angle)? then only one of us waits
          if (o.smooth) {                                                       // smooth: the wish to slow down grows and fades gradually, so a car never flickers between 'go' and 'wait'
            if (along > 0 && !(back > 0 && d.id > c.id)) {
              const f = Math.min(1, Math.max(0, (along - o.stop) / (o.slow - o.stop))), sw = Math.min(1, Math.max(0, (o.half * 1.5 - side) / (o.half * 0.5)));
              tgt = Math.min(tgt, c.v0 * (1 - sw * (1 - f)));
            }
          } else if (along > 0 && along <= o.slow && side <= o.half && !(back > 0 && d.id > c.id)) tgt = Math.min(tgt, c.v0 * Math.min(1, Math.max(0, (along - o.stop) / (o.slow - o.stop))));
        } else if (d.id < c.id && !(c.free > 0) && o.smooth) {                  // crossing (smooth): where do the two lines cross, and who is there when?
          const den = c.cx * d.cy - c.cy * d.cx;
          if (Math.abs(den) > 0.15) {
            const u = (dx * d.cy - dy * d.cx) / den, wd = (dx * c.cy - dy * c.cx) / den;   // u: my distance to the crossing; wd: the other car's (negative once it has gone past)
            if (u > -2) {
              const ta = Math.max(0, wd) / Math.max(d.v, 0.004), tb = Math.max(0, u) / c.v0;      // the other car's real speed counts: a car creeping round a corner is in the junction for longer
              const together = Math.min(1, Math.max(0, 1 - (Math.abs(ta - tb) - 1800) / 1500)), inside = Math.min(1, Math.max(0, (18 - Math.abs(wd)) / 5));   // together: 1 when we'd be there at about the same time; inside: the other car is in the junction right now
              const w = Math.max(together, inside) * Math.min(1, Math.max(0, (wd + 14) / 10));   // fades out smoothly once it has gone by
              // give way by stopping a car's length before the crossing, at a speed that still lets the car brake gently to rest there
              const room = Math.max(0, u - o.clear * 1.1 - c.v * 350), vs = Math.sqrt(2 * 0.6 * (o.dec || 0.0004) * room);
              if (!(c.v > 0.012 && room < c.v * c.v / (2 * (o.dec || 0.0004)) * 0.5 && ta > 400)) tgt = Math.min(tgt, tgt + w * (Math.min(tgt, vs) - tgt));   // too close to stop gently: keep going and clear the junction, unless the other car is already in it
            }
          }
        } else if (d.id < c.id && !(c.free > 0)) {                              // crossing: the lower number goes first. Look 1.5 s ahead for a meeting.
          for (let t = 0; t <= (o.look || 1500); t += 250) {
            const ex = dx + (d.cx * d.v0 - c.cx * c.v0) * t, ey = dy + (d.cy * d.v0 - c.cy * c.v0) * t;
            if (ex * ex + ey * ey < o.clear * o.clear) { tgt = Math.min(tgt, c.v0 * Math.min(1, Math.max(0, (t - (o.lead || 500)) / (o.ramp || 1000)))); break; }
          }
        }
      }
      c.v += Math.max(-(o.dec || 0.0004) * h, Math.min((o.acc || 0.0001) * h, o.ease ? (tgt - c.v) * Math.min(1, o.ease * h) : tgt - c.v));
      c.wait = c.v < c.v0 * 0.1 ? c.wait + h : 0;
      if (c.wait > 8000) { c.free = 60; c.wait = 0; }                              // never stuck for good
      if (c.free > 0) c.free = Math.max(0, c.free - c.v * h);
      c.s += c.v * h;
      if (c.s >= c.rt.len) { if (o.end) o.end(c); else c.s -= c.rt.len; }
    }
  }
  for (const c of cars) { const q = c.rt.at(c.s); place(c, q[0], q[1], q[2]); }
};
// starting places: no two cars closer than 'gap' (checked along the roads where they are drawn)
export const spread = (cars, gap, r) => {
  for (const c of cars) {
    for (let tries = 0; tries < 60; tries++) {
      c.s = r() * c.rt.len;
      const q = c.rt.at(c.s); c.x = q[0]; c.y = q[1];
      if (cars.every(d => d === c || d.x === undefined || Math.hypot(d.x - c.x, d.y - c.y) > gap)) break;
    }
  }
};

export let W = 0, H = 0, VX = 0;                                // the window, and where the drawing starts
let scene = null, spot = null, make = null;                     // make: the page's own drawing
// About, Services and Contact keep their text in a solid
// left column (min(60rem, 64vw), see style.css), so the drawing lives to its right.

// Every page's drawing (home.js, about.js ...) draws its lines once. update() only touches what moves.
// L.art: still lines (copied in orange under a spotlight that follows the pointer)
// L.mid: lines that move, faded like the rest   L.top: details drawn at full strength

// ---- put a drawing on the page ----
function build() {
  W = window.innerWidth; H = window.innerHeight;
  VX = kind === 'city' || W < 721 ? 0 : Math.min(960, W * 0.64);
  if (scene && scene.remove) scene.remove();
  scene = null; spot = null;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.replaceChildren();
  if (kind !== 'city' && W < 721) return;       // phones: a plain solid page, no drawing
  const defs = el('defs', {}, svg);
  const bm = el('linearGradient', { id: 'beamg', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#f2f4f8', 'stop-opacity': 0.3 }, bm);
  el('stop', { offset: 1, 'stop-color': '#f2f4f8', 'stop-opacity': 0 }, bm);
  const hl = el('radialGradient', { id: 'halog' }, defs);
  el('stop', { offset: 0, 'stop-color': '#ffe6a8', 'stop-opacity': 0.75 }, hl);
  el('stop', { offset: 1, 'stop-color': '#ffe6a8', 'stop-opacity': 0 }, hl);
  const L = {};
  for (const n of ['back', 'art']) L[n] = el('g', {}, svg);
  const hotG = el('g', { class: 'hot', mask: 'url(#spot)' }, svg);
  for (const n of ['mid']) L[n] = el('g', {}, svg);
  const scrimG = el('g', {}, svg);
  L.top = el('g', {}, svg);

  scene = make(L);
  if (scene.spotMove) { hotG.remove(); return; }                  // this drawing lights its own lines (Contact)
  hotG.append(...[...L.art.cloneNode(true).childNodes]);

  // spotlight: shows the orange copy only near the pointer
  const m = el('mask', { id: 'spot', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);
  const sg = el('radialGradient', { id: 'sg' }, defs);
  el('stop', { offset: 0, 'stop-color': '#fff' }, sg);
  el('stop', { offset: 0.5, 'stop-color': '#fff', 'stop-opacity': 0.55 }, sg);
  el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, sg);
  if (scene.band) {
    const bgd = el('linearGradient', { id: 'bandg', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }, bgd);
    el('stop', { offset: 0.5, 'stop-color': '#fff' }, bgd);
    el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, bgd);
    spot = el('rect', { y: 0, width: scene.spotR * 2, height: H, fill: 'url(#bandg)' }, m);
  } else {
    spot = el('circle', { r: scene.spotR, fill: 'url(#sg)' }, m);
  }

  // Home only: a soft fade in the page colour behind the header and the headline
  if (kind === 'city') {
    const stop = (g, o, a) => el('stop', { offset: o, class: 'sc', 'stop-opacity': a }, g);
    let f;
    if (W >= 721) {
      f = el('radialGradient', { id: 'f1', cx: 0, cy: 1, r: 1 }, defs);       // headline sits bottom left
      stop(f, 0, 0.82); stop(f, 0.4, 0.75); stop(f, 1, 0);
    } else {
      f = el('linearGradient', { id: 'f1', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      stop(f, 0, 0.2); stop(f, 0.5, 0.7); stop(f, 1, 0.82);
    }
    el('rect', { width: W, height: H, fill: 'url(#f1)' }, scrimG);
    const tg = el('linearGradient', { id: 'f2', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    stop(tg, 0, 0.85); stop(tg, 1, 0);
    el('rect', { width: W, height: Math.max(90, Math.round(W * 0.075)), fill: 'url(#f2)' }, scrimG);
  }
}

// ---- pointer ----
let lastInput = performance.now();
export const touched = () => { lastInput = performance.now(); };
export const ptr = { x: 0, y: 0, on: false };
const point = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; touched(); };
if (!reduce) {
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', point, { passive: true });
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr.on = false; });
  window.addEventListener('pointercancel', () => { ptr.on = false; });
  document.addEventListener('mouseleave', () => { ptr.on = false; });
}

const moveSpot = (x, y) => {
  if (scene.spotMove) scene.spotMove(x, y);
  else if (scene.band) spot.setAttribute('x', r1(x - scene.spotR));
  else { spot.setAttribute('cx', r1(x)); spot.setAttribute('cy', r1(y)); }
};

// ---- light / dark switch, remembered on this device ----
const themeBtn = document.getElementById('theme');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const isDark = () => document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === 'dark' : darkQuery.matches;
const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
function applyTheme() {
  const dark = isDark();
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeMetas.forEach(m => m.setAttribute('content', dark ? '#0b1530' : '#ffffff'));
  if (scene && scene.restyle) scene.restyle();
}
// pressing the button cross-fades the whole page at once (header, text, drawings, map); with reduced motion, or in a
// browser without view transitions, it switches at once
let want = null, fades = 0;                                    // want: the choice not yet put on screen
const setTheme = () => {
  if (!want) return;
  document.documentElement.dataset.theme = want;
  want = null;
  applyTheme();
};
themeBtn.addEventListener('click', () => {
  want = (want ? want === 'dark' : isDark()) ? 'light' : 'dark';   // quick presses count from the last one, not from what is on screen
  try { localStorage.setItem('theme', want); } catch (e) {}
  if (!document.startViewTransition || reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setTheme(); return; }
  const root = document.documentElement;
  root.classList.add('theme-fade');
  fades++;
  const t = document.startViewTransition(setTheme);
  t.ready.catch(() => {});                                     // a second press cuts the running fade short
  t.finished.finally(() => { if (!--fades) root.classList.remove('theme-fade'); });
});
// while a fade runs the browser does not let a press reach the button itself, so catch a press on its spot here
document.addEventListener('click', e => {
  if (!fades || themeBtn.contains(e.target)) return;
  const r = themeBtn.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) themeBtn.click();
});
darkQuery.addEventListener('change', applyTheme);

// ---- menu: on phones the links open as a full-screen list ----
export const bar = document.querySelector('.bar');
const menuBtn = document.getElementById('menu-btn');
const page = document.querySelector('main');
const phone = window.matchMedia('(max-width: 720px)');
function setMenu(open, focusBack = true) {
  bar.classList.toggle('open', open);
  document.documentElement.classList.toggle('locked', open);
  page.inert = open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) bar.querySelector('nav a').focus();
  else if (focusBack) menuBtn.focus();
}
menuBtn.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
phone.addEventListener('change', () => { if (!phone.matches) setMenu(false, false); });
document.addEventListener('keydown', e => {
  if (!bar.classList.contains('open')) return;
  if (e.key === 'Escape') { setMenu(false); return; }
  if (e.key !== 'Tab') return;
  // keep Tab inside the open menu
  const items = [...bar.querySelectorAll('a, button')];
  const first = items[0], last = items[items.length - 1];
  if (!bar.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

// the bar gets a background once the page scrolls under it
const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

let sx = 0, sy = 0;
const still = () => {
  if (!scene) return;
  const hot = svg.querySelector('.hot'); if (hot) hot.style.display = 'none';
  if (scene.hot) scene.hot(false);
  scene.update(sx, sy, 0, 0, false);
};

// Runs at the display's own refresh rate (60, 90, 120, 144 Hz and so on). Movement uses the real time
// between frames, so it is equally fast at any rate. If a slow device starts missing frames, it draws every
// second frame instead (and tries full rate again later), which looks steadier than stuttering.
const sp = {};
let last = 0, prev = 0, count = 0, late = 0, skip = 1, parity = 0, retryAt = 0, wait = 8000, refresh = 1000 / 60;
const gaps = [];
function frame(now) {
  requestAnimationFrame(frame);
  const iv = now - prev; prev = now;
  if (iv > 0 && iv < 100) {
    if (gaps.length < 40) {
      gaps.push(iv);
      if (gaps.length === 40) refresh = Math.max(6, gaps.slice().sort((a, b) => a - b)[10]);   // typical gap = the refresh interval
    } else {
      count++; if (iv > refresh * 1.6) late++;
      if (count === 90) {
        if (skip === 1 && late > 25) { skip = 2; retryAt = now + wait; }
        else if (skip === 2 && now >= retryAt) { skip = 1; wait = Math.min(wait * 2, 120000); }
        count = 0; late = 0;
      }
    }
  }
  if (!scene) return;
  if (scene.density) scene.density();
  if (scene.ring) scene.ring(now);
  if (skip === 2 && (parity ^= 1)) return;
  // the home page (the front of the house) always runs at the display's full rate; the other pages drop to about 30 fps after a minute untouched, which saves battery
  if (kind !== 'city' && now - last < (now - lastInput > 60000 ? 30 : 0)) return;
  const dt = Math.min(100, now - last || 16.7);
  last = now;
  // the pointer only steers the drawing while it is fully over the drawing: over the text column, the header or the
  // screen edge (where the drawing is cut off) the drawing carries on with its own idle movement, and glides back to the pointer when it returns
  const over = ptr.on && (kind === 'city' || (ptr.x >= VX + 14 && ptr.x <= W - 14 && ptr.y >= bar.offsetHeight));
  let [tx, ty] = over ? [ptr.x, ptr.y] : scene.idle(now);
  // Handing over: when the pointer lets go or takes hold again, the drawing does not race to its new target. The target slides there from where
  // the drawing is, softly at both ends: at about the drift's own pace when let go, quicker (but never a snap) when the pointer takes hold.
  if (sp.held === undefined) { sx = tx; sy = ty; }                 // just opened: start on the idle path
  if (over !== sp.held) {
    const d = Math.hypot(tx - sx, ty - sy);
    sp.held = over; sp.fx = sx; sp.fy = sy; sp.t0 = now;
    sp.T = over ? Math.min(2000, d * 2.2) : Math.min(16000, Math.max(2500, d * 14));
  }
  if (now < sp.t0 + sp.T) {
    const u = (now - sp.t0) / sp.T, e = u * u * u * (u * (u * 6 - 15) + 10);
    tx = sp.fx + (tx - sp.fx) * e; ty = sp.fy + (ty - sp.fy) * e;
  }
  sp.x = sx; sp.y = sy;
  glide(sp, 'x', tx, dt, 170, 1.4); glide(sp, 'y', ty, dt, 170, 1.4);
  sx = sp.x; sy = sp.y;
  moveSpot(sx, sy);
  scene.update(sx, sy, now, dt, true);
}

// start(drawing, after): puts the page's drawing on screen and keeps it moving. after() runs each time it has been drawn again.
export function start(drawing, after = () => {}) {
  make = drawing;
  const show = () => {
    build();
    after(scene);
    if (scene) [sx, sy] = scene.idle(0);
    sp.held = undefined;
    if (reduce) still();
  };
  show();
  // The drawing is made again once, when the size has settled. Until then it stays as it is, from the top left corner.
  // Phone toolbars change the height while scrolling: that is not a real size change.
  let timer = 0;
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    clearTimeout(timer);
    if (w === W && h <= H && H - h < 200) { svg.setAttribute('viewBox', `0 0 ${W} ${H}`); return; }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    timer = setTimeout(show, 120);
  });
  if (!reduce) { requestAnimationFrame(frame); return; }
  // no frame loop to notice a screen with a different pixel density, so wait for the browser to say so
  const watch = () => window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener('change', () => { if (scene && scene.density) scene.density(); watch(); }, { once: true });
  watch();
}

// small line drawings at the foot of the text column: every animation runs on the page clock (same start,
// same 10 s loop, the pin pulse is half of it), and stops while the drawing is off screen or the tab is hidden
export const foot = (() => {
  const art = document.querySelector('.art');
  if (!art) return null;
  // keep the lines about 1 screen pixel wide whatever size the drawing is shown at (small phones, large screens)
  const svg = art.querySelector('svg'), vb = svg.viewBox.baseVal;
  const fit = () => {
    const r = svg.getBoundingClientRect(), scale = Math.min(r.width / vb.width, r.height / vb.height);
    if (scale > 0) art.style.setProperty('--sw', Math.min(3, Math.max(1.2, 1.1 / scale)).toFixed(2));
  };
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(svg); else window.addEventListener('resize', fit);
  const lock = () => document.getAnimations().forEach((a) => { if (/^art-/.test(a.animationName || '')) a.startTime = 0; });
  lock();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pt = (e) => { const m = svg.getScreenCTM(); return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null; };
  const watch = (onMove, onLeave) => {
    art.addEventListener('pointermove', (e) => { const p = pt(e); if (p) onMove(p); }, { passive: true });
    art.addEventListener('pointerleave', onLeave);
    art.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') onLeave(); });
    art.addEventListener('pointercancel', onLeave);
  };
  const foot = { art, svg, lock, clamp, pt, watch, run: () => {} };   // run(on): the page's own moving part, stopped and started with the rest
  if (!('IntersectionObserver' in window)) return foot;
  let seen = true;
  const apply = () => {
    const off = !seen || document.hidden;
    art.classList.toggle('off', off);
    foot.run(!off);
    if (!off) lock();      // after a pause, line up with the page clock again
  };
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; apply(); }).observe(art);
  document.addEventListener('visibilitychange', apply);
  return foot;
})();
