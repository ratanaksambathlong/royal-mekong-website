import { reduce, el, r1, rng, seg, glide, W, H, VX, start, foot } from './shared.js?v=37';

// About: blueprint elevation with a section line that follows the pointer
function blueprint(L) {
  const gy = H - 46, r = rng(5), sc = Math.max(0.55, Math.min(1, (W - VX) / 700));
  const maxH = Math.min(gy - 120, H * 0.7);
  const bs = [];
  for (let x = VX + 24; ;) {
    const w = (58 + r() * 56) * sc;
    if (x + w > W - 40) break;
    bs.push({ x, w, h: 60 + r() * (maxH - 60) });
    x += w + (30 + r() * 40) * sc;
  }
  if (bs.length >= 3) { const c = bs[bs.length - 2]; c.con = true; c.h = maxH * 0.8; }
  // faint grid
  let grid = '';
  for (let x = 0; x <= W; x += 40) grid += seg(x + 0.5, 0, x + 0.5, H);
  for (let y = 0; y <= H; y += 40) grid += seg(0, y + 0.5, W, y + 0.5);
  el('path', { d: grid, class: 'ink', 'stroke-opacity': 0.06 }, L.back);
  const art = el('g', { class: 'ink' }, L.art);
  el('path', { d: seg(0, gy, W, gy), 'stroke-opacity': 0.3 }, art);
  let tall = null, con = null;
  for (const b of bs) {
    const top = gy - b.h;
    if (b.con) { con = b; continue; }
    if (!tall || b.h > tall.h) tall = b;
    let d = `M${r1(b.x)} ${r1(top)}h${r1(b.w)}v${r1(b.h)}h${-r1(b.w)}Z`;
    for (let y = gy - 20; y > top + 8; y -= 20) d += seg(b.x, y, b.x + b.w, y);
    el('path', { d, 'stroke-opacity': 0.3 }, art);
  }
  let hook = null, hookBox = null, cx0 = 0, mt = 0;
  if (con) {
    const built = gy - con.h * 0.5, top = gy - con.h;
    let d = '';
    for (let k = 0; k <= 3; k++) { const x = con.x + k * con.w / 3; d += seg(x, gy, x, built); }
    for (let y = gy - 20; y >= built - 0.1; y -= 20) d += seg(con.x, y, con.x + con.w, y);
    el('path', { d, 'stroke-opacity': 0.3 }, art);
    el('path', { d: `M${r1(con.x)} ${r1(top)}h${r1(con.w)}v${r1(con.h * 0.5)}h${-r1(con.w)}Z`, 'stroke-opacity': 0.15, 'stroke-dasharray': '3 5' }, art);
    // crane, always orange
    cx0 = con.x + con.w * 0.7; mt = top - 22;
    const g = el('g', { class: 'acc', 'stroke-opacity': 0.75 }, L.top);
    el('path', { d: seg(cx0, gy, cx0, mt - 12) + seg(cx0 - 36, mt, cx0 + 90, mt) + seg(cx0, mt - 12, cx0 - 36, mt) + seg(cx0, mt - 12, cx0 + 90, mt) }, g);
    hook = el('path', {}, g);
    hookBox = el('rect', { width: 8, height: 6, x: r1(cx0 + 60) }, g);
  }
  if (tall) {
    const dx = tall.x + tall.w + 10;
    el('path', { d: seg(dx, gy, dx, gy - tall.h) + seg(dx - 3, gy + 3, dx + 3, gy - 3) + seg(dx - 3, gy - tall.h + 3, dx + 3, gy - tall.h - 3), 'stroke-opacity': 0.35 }, art);
  }
  // dashed section line "A"
  const y0 = 96, y1 = gy + 18, sect = el('g', {}, L.top);
  el('path', { d: seg(0, y0, 0, y1), class: 'acc', 'stroke-opacity': 0.55, 'stroke-dasharray': '10 4 2 4' }, sect);
  for (const y of [y0, y1]) {
    el('circle', { cx: 0, cy: y, r: 8, class: 'bld acc', 'stroke-opacity': 0.8 }, sect);
    const t = el('text', { x: 0, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 11 }, sect);
    t.textContent = 'A';
  }
  const setHook = t => {
    if (!con) return;
    const hy = mt + 36 + 14 * Math.sin(t * 0.001);
    hook.setAttribute('d', seg(cx0 + 64, mt, cx0 + 64, hy));
    hookBox.setAttribute('y', r1(hy));
  };
  setHook(0);
  return {
    spotR: 130, band: true,
    idle: t => [(VX + W) / 2 + (W - VX) * 0.4 * Math.sin(t * 0.0003), 0],
    update(sx, sy, t) { sect.setAttribute('transform', `translate(${r1(sx)} 0)`); if (!reduce) setHook(t); }
  };
}

start(blueprint);

// Pointer reactions of the small drawing (a mouse, or a finger dragged across it). Nothing here is needed to read the page,
// and it is all off for reduced motion and data saver.
if (!reduce && foot) {
  const { art, svg, lock, clamp, watch } = foot;
  const ov = el('g', { class: 'ov' }, svg);
  // About: the crane trolley slides to the pointer and the hook follows its height. Each building and the excavator
  // grows a little and turns orange under the pointer; over a building the nearest floor line lights with a level
  // marker, and over the excavator its arm reaches for the pointer.
  const hook = art.querySelector('.hook'), cable = art.querySelector('.cable'), boom = art.querySelector('.boom'), stick = art.querySelector('.stick');
  const objs = {}; art.querySelectorAll('.obj').forEach((g) => { objs[g.dataset.k] = g; });
  const trolley = el('rect', { x: 368, y: 13.5, width: 8, height: 5, class: 'solidov', opacity: 0 }, ov);
  const cr = { on: false, x: 372, y: 78, tx: 372, ty: 78, raf: 0, last: 0 };
  const craneFrame = (now) => {
    cr.raf = requestAnimationFrame(craneFrame);
    const dt = Math.min(100, now - cr.last || 16.7); cr.last = now;
    const T = cr.on ? 320 : 700, v = cr.on ? 0.12 : 0.045;        // unhurried to the pointer, slower still when let go
    glide(cr, 'x', cr.tx, dt, T, v); glide(cr, 'y', cr.ty, dt, T, v);
    cr.x = clamp(cr.x, 312, 402); cr.y = clamp(cr.y, 40, 172);     // never off the arm
    cable.setAttribute('d', `M${cr.x.toFixed(1)} 16V${cr.y.toFixed(1)}`);
    hook.setAttribute('x', (cr.x - 4).toFixed(1)); hook.setAttribute('y', cr.y.toFixed(1)); trolley.setAttribute('x', (cr.x - 4).toFixed(1));
    if (!cr.on && Math.abs(cr.x - 372) < 0.3 && Math.abs(cr.y - 78) < 0.3) {
      cancelAnimationFrame(cr.raf); cr.raf = 0;
      cable.setAttribute('d', 'M372 16V78'); hook.setAttribute('x', 368); hook.setAttribute('y', 78); trolley.setAttribute('opacity', 0);
      art.classList.remove('aim-crane'); lock();
    }
  };
  const lnl = el('path', { d: 'M0 0', class: 'ovl', opacity: 0 }, objs.tall), tri = el('path', { d: 'M0 0', class: 'solidov', opacity: 0 }, objs.tall);
  const lines = { tall: [[180, 158, 136, 114, 92, 70], 40, 110], frame: [[180, 158, 136, 114, 90, 70, 50], 150, 270], small1: [[180, 150, 120], 430, 520], small2: [[180, 148, 122, 96], 545, 610] };
  const lvOff = () => { lnl.setAttribute('opacity', 0); tri.setAttribute('opacity', 0); };
  const zone = (p) => (p.x > 30 && p.x < 120 && p.y > 55 && p.y < 186 ? 'tall' : p.x > 140 && p.x < 280 && p.y > 38 && p.y < 186 ? 'frame'
    : p.x > 420 && p.x < 530 && p.y > 105 && p.y < 186 ? 'small1' : p.x > 535 && p.x < 620 && p.y > 85 && p.y < 186 ? 'small2'
    : p.x > 640 && p.x < 790 && p.y > 80 && p.y < 186 ? 'exc' : null);
  let hotK = null;
  const hot = (k) => { if (k === hotK) return; hotK = k; Object.keys(objs).forEach((n) => objs[n].classList.toggle('hot', n === k)); };
  // the excavator arm: boom, stick and bucket, each with its own joint and its own limits. The pointer sets where the tip
  // of the stick should be (kept in front of the cab, above the ground); the joints are solved from that and
  // eased towards it at a limited speed, like hydraulics. Leaving, the arm eases back into the idle loop.
  const bucket = art.querySelector('.bucket');
  const RAD = Math.PI / 180, BX = 690, BY = 150, L1 = 51.2, L2 = 35.6, R1 = Math.atan2(-32, 40), R2 = Math.atan2(28, 22), B0 = Math.PI / 2 - R2, deg = 180 / Math.PI;
  const LIM = [[-75 * RAD, 4 * RAD], [25 * RAD, 150 * RAD], [0, 110 * RAD]];      // boom angle, elbow angle, bucket angle
  const TAU = 110, VMAX = [120, 180, 260];                                          // easing time (ms) and the fastest each joint may turn (degrees a second)
  const solve = (tx, ty, alpha) => {
    tx = clamp(tx, 722, 776); ty = clamp(ty, 112, 160);
    let dx = tx - BX, dy = ty - BY; const d = Math.hypot(dx, dy), dd = Math.min(d, 84);
    dx *= dd / d; dy *= dd / d;
    const phi = Math.atan2(dy, dx), al = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
    const t1 = clamp(phi - al, LIM[0][0], LIM[0][1]);
    const t2 = Math.atan2(BY + dy - (BY + L1 * Math.sin(t1)), BX + dx - (BX + L1 * Math.cos(t1)));
    const psi = clamp(t2 - t1, LIM[1][0], LIM[1][1]);
    return [t1, psi, clamp(alpha - (t1 + psi), LIM[2][0], LIM[2][1])];
  };
  const lerp = (a, b, u) => a + (b - a) * u;
  const target = (p) => solve(p.x, p.y, 90 * RAD);   // the tip of the stick follows the pointer, the bucket hangs level
  // where the idle loop (CSS) is right now, so the arm can hand over to it without a jump
  const kf = (pts, ph) => {
    for (let i = 1; i < pts.length; i++) if (ph <= pts[i][0]) { const u = (ph - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], u * u * (3 - 2 * u)); }
    return 0;
  };
  const idle = () => {
    const ph = ((document.timeline.currentTime || performance.now()) % 10000) / 100;
    return [R1 + kf([[0, 0], [25, 0], [42, 6], [56, 6], [72, -5], [88, 0], [100, 0]], ph) * RAD,
            (R2 - R1) + kf([[0, 0], [25, 0], [42, -6], [58, 16], [72, 16], [90, 0], [100, 0]], ph) * RAD, B0];
  };
  const D = { cur: [R1, R2 - R1, B0], tg: [R1, R2 - R1, B0], on: false, raf: 0, last: 0 };
  const dig = (now) => {
    D.raf = requestAnimationFrame(dig);
    const dt = Math.min(100, now - D.last || 16.7); D.last = now;
    if (!D.on) D.tg = idle();
    let rest = true;
    for (let i = 0; i < 3; i++) {
      const vm = VMAX[i] * RAD / 1000 * (D.on ? 0.5 : 0.25);        // slower when let go, so it settles back into its loop
      glide(D.cur, i, D.tg[i], dt, D.on ? 320 : 700, vm);
      D.cur[i] = clamp(D.cur[i], LIM[i][0], LIM[i][1]);              // never past what the joint allows
      if (Math.abs(D.tg[i] - D.cur[i]) > 0.5 * RAD) rest = false;
    }
    if (!D.on && rest) {                                  // back in step with the idle loop: hand over
      cancelAnimationFrame(D.raf); D.raf = 0;
      boom.style.transform = stick.style.transform = bucket.style.transform = '';
      art.classList.remove('aim-dig'); lock();
      return;
    }
    boom.style.transform = `rotate(${((D.cur[0] - R1) * deg).toFixed(2)}deg)`;
    stick.style.transform = `rotate(${((D.cur[1] - (R2 - R1)) * deg).toFixed(2)}deg)`;
    bucket.style.transform = `rotate(${((D.cur[2] - B0) * deg).toFixed(2)}deg)`;
  };
  const digTo = (p) => {
    if (!D.on) { D.on = true; if (!art.classList.contains('aim-dig')) D.cur = idle(); art.classList.add('aim-dig'); }
    D.tg = target(p);
    if (!D.raf) { D.last = 0; D.raf = requestAnimationFrame(dig); }
  };
  const digOff = () => {
    if (!D.on) return;
    D.on = false;
    if (!D.raf) { D.last = 0; D.raf = requestAnimationFrame(dig); }
  };
  const allOff = () => { cr.on = false; cr.tx = 372; cr.ty = 78; lvOff(); hot(null); digOff(); };
  watch((p) => {
    if (p.x > 290 && p.x < 420 && p.y > 0 && p.y < 182) {
      cr.on = true; cr.tx = clamp(p.x, 312, 402); cr.ty = clamp(p.y - 4, 40, 172);
      art.classList.add('aim-crane'); trolley.setAttribute('opacity', 1);
      if (!cr.raf) { cr.last = 0; cr.raf = requestAnimationFrame(craneFrame); }
    } else { cr.on = false; cr.tx = 372; cr.ty = 78; }
    const z = zone(p); hot(z);
    if (z && z !== 'exc') {
      const [ys, x1, x2] = lines[z];
      const y = ys.reduce((a, b) => (Math.abs(b - p.y) < Math.abs(a - p.y) ? b : a));
      if (lnl.parentNode !== objs[z]) { objs[z].appendChild(lnl); objs[z].appendChild(tri); }
      lnl.setAttribute('d', `M${x1} ${y}H${x2}`); lnl.setAttribute('opacity', 1);
      tri.setAttribute('d', `M${x2 + 3} ${y}l7 -4v8z`); tri.setAttribute('opacity', 1);
    } else lvOff();
    if (z === 'exc') digTo(p); else digOff();
  }, allOff);
}
