import { reduce, el, r1, seg, lights, aim, glide, W, H, VX, ptr, start } from './shared.js?v=35';

// Equipment: a construction site seen from above. A haul road loops round a building going up; a tower
// crane (always orange) swings over it and follows the pointer; dump trucks and a water tanker drive the
// loop, an excavator swings its arm and a roller works a lane in the yard by the gate.
function worksite(L) {
  // how fast a machine may turn (radians a ms): slowly to a pointer that rests, and as fast as the pointer itself when that circles round it
  const pace = (o, to, held, dt, slow, fast) => {
    const was = held && o._held ? o._to : to, d = Math.abs(Math.atan2(Math.sin(to - was), Math.cos(to - was)));
    if (!held || !o._held) o._rate = 0;
    o._held = held; o._to = to; o._rate += (d / dt - o._rate) * (1 - Math.exp(-dt / (d / dt > o._rate ? 60 : 350)));
    return Math.min(fast, Math.max(slow, o._rate * 2));
  };
  const s = Math.max(0.9, Math.min(1.3, (W - VX) / 520));
  const left = VX + 26, right = W - 26, top = 122, bot = H - 26, aw = right - left;
  const hw = 12 * s, cr = 26 * s, R = cr + hw, ir = cr - hw;
  const OX0 = left + 18, OY0 = top + 18, OX1 = right - 18, OY1 = bot - 118 * s;
  const cx0 = OX0 + hw, cy0 = OY0 + hw, cx1 = OX1 - hw, cy1 = OY1 - hw;       // centre line of the loop
  const gx = left + aw * 0.2;                                                  // gate
  const yy = (OY1 + bot) / 2;                                                  // middle of the yard
  const art = el('g', { class: 'ink' }, L.art);
  const rr = (x0, y0, x1, y1, r) =>
    `M${r1(x0 + r)} ${r1(y0)}H${r1(x1 - r)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x1)} ${r1(y0 + r)}V${r1(y1 - r)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x1 - r)} ${r1(y1)}H${r1(x0 + r)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x0)} ${r1(y1 - r)}V${r1(y0 + r)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x0 + r)} ${r1(y0)}Z`;
  // site boundary with a gate (dashed), gate posts
  el('path', { d: `M${r1(gx - hw)} ${r1(bot)}H${r1(left)}V${r1(top)}H${r1(right)}V${r1(bot)}H${r1(gx + hw)}`, 'stroke-opacity': 0.3, 'stroke-dasharray': '3 5' }, art);
  el('path', { d: seg(gx - hw, bot, gx - hw, bot - 12) + seg(gx + hw, bot, gx + hw, bot - 12), 'stroke-opacity': 0.4 }, art);
  // haul road: outer edge (open at the gate), inner edge, dashed centre line, entry road
  const outer = `M${r1(gx - hw)} ${r1(OY1)}H${r1(OX0 + R)}A${r1(R)} ${r1(R)} 0 0 1 ${r1(OX0)} ${r1(OY1 - R)}V${r1(OY0 + R)}A${r1(R)} ${r1(R)} 0 0 1 ${r1(OX0 + R)} ${r1(OY0)}H${r1(OX1 - R)}A${r1(R)} ${r1(R)} 0 0 1 ${r1(OX1)} ${r1(OY0 + R)}V${r1(OY1 - R)}A${r1(R)} ${r1(R)} 0 0 1 ${r1(OX1 - R)} ${r1(OY1)}H${r1(gx + hw)}`;
  el('path', { d: outer + rr(OX0 + 2 * hw, OY0 + 2 * hw, OX1 - 2 * hw, OY1 - 2 * hw, ir) + seg(gx - hw, bot, gx - hw, OY1) + seg(gx + hw, bot, gx + hw, OY1), 'stroke-opacity': 0.3 }, art);
  el('path', { d: rr(cx0, cy0, cx1, cy1, cr) + seg(gx, bot, gx, cy1), 'stroke-opacity': 0.16, 'stroke-dasharray': '6 6' }, art);
  // the building: columns and floor edges where it is built, dashed where the next bays will go
  const m = 22 * s, bx0 = cx0 + hw + m, by0 = cy0 + hw + m, bx1 = cx1 - hw - m, by1 = cy1 - hw - m;
  const nx = Math.max(3, Math.round((bx1 - bx0) / (56 * s))), ny = Math.max(3, Math.round((by1 - by0) / (56 * s)));
  const kb = Math.max(1, Math.round(nx * 0.6)), bxm = bx0 + (bx1 - bx0) * kb / nx;
  let solid = `M${r1(bx0)} ${r1(by0)}H${r1(bxm)}V${r1(by1)}H${r1(bx0)}Z`, grid = '', cols = '', dash = '', dgrid = '';
  for (let i = 1; i < kb; i++) grid += seg(bx0 + (bx1 - bx0) * i / nx, by0, bx0 + (bx1 - bx0) * i / nx, by1);
  for (let j = 1; j < ny; j++) grid += seg(bx0, by0 + (by1 - by0) * j / ny, bxm, by0 + (by1 - by0) * j / ny);
  for (let i = 0; i <= kb; i++) for (let j = 0; j <= ny; j++) {
    const x = bx0 + (bx1 - bx0) * i / nx, y = by0 + (by1 - by0) * j / ny;
    cols += `M${r1(x - 2)} ${r1(y - 2)}h4v4h-4Z`;
  }
  dash = `M${r1(bxm)} ${r1(by0)}H${r1(bx1)}V${r1(by1)}H${r1(bxm)}`;
  for (let i = kb + 1; i < nx; i++) dgrid += seg(bx0 + (bx1 - bx0) * i / nx, by0, bx0 + (bx1 - bx0) * i / nx, by1);
  for (let j = 1; j < ny; j++) dgrid += seg(bxm, by0 + (by1 - by0) * j / ny, bx1, by0 + (by1 - by0) * j / ny);
  el('path', { d: solid + cols, 'stroke-opacity': 0.34 }, art);
  el('path', { d: grid, 'stroke-opacity': 0.14 }, art);
  el('path', { d: dash, 'stroke-opacity': 0.3, 'stroke-dasharray': '3 5' }, art);
  el('path', { d: dgrid, 'stroke-opacity': 0.12, 'stroke-dasharray': '3 5' }, art);
  // yard left of the gate: two stockpiles
  const w1 = gx - hw - left;
  for (const [fx, fy, rad] of [[0.34, -0.1, 16], [0.7, 0.18, 11]]) {
    const x = left + w1 * fx, y = yy + 59 * s * fy, q = rad * s;
    el('circle', { cx: r1(x), cy: r1(y), r: r1(q), 'stroke-opacity': 0.3 }, art);
    el('circle', { cx: r1(x), cy: r1(y), r: r1(q * 0.5), 'stroke-opacity': 0.2 }, art);
  }
  // yard right of the gate: the excavator's swing circle and tracks, and the roller's lane
  const ex = gx + hw + 74 * s, ey = yy, es = s * 0.9;
  el('circle', { cx: r1(ex), cy: r1(ey), r: r1(56 * es), 'stroke-opacity': 0.16, 'stroke-dasharray': '3 5' }, art);
  for (const dy of [-15, 7]) el('rect', { x: r1(ex - 17 * es), y: r1(ey + dy * es), width: r1(34 * es), height: r1(8 * es), rx: r1(3 * es), class: 'bld', 'stroke-opacity': 0.4 }, art);
  const rl0 = ex + 74 * es, rl1 = right - 22, lh = 15 * s;
  el('path', { d: `M${r1(rl0 - 14)} ${r1(yy - lh)}H${r1(rl1 + 14)}V${r1(yy + lh)}H${r1(rl0 - 14)}Z`, 'stroke-opacity': 0.2, 'stroke-dasharray': '3 5' }, art);
  // ---- moving parts ----
  const cls = { class: 'ink bld', 'stroke-opacity': 0.55 };
  // trucks on the loop (clockwise, keeping to the lane on the right of the centre line)
  const wx = cx1 - cx0 - 2 * cr, wy = cy1 - cy0 - 2 * cr, qa = cr * Math.PI / 2;
  const segs = [
    [wx, u => [cx1 - cr - u, cy1, 180]],
    [qa, u => { const a = 90 + 90 * u / qa; return [cx0 + cr + cr * Math.cos(a * Math.PI / 180), cy1 - cr + cr * Math.sin(a * Math.PI / 180), a + 90]; }],
    [wy, u => [cx0, cy1 - cr - u, 270]],
    [qa, u => { const a = 180 + 90 * u / qa; return [cx0 + cr + cr * Math.cos(a * Math.PI / 180), cy0 + cr + cr * Math.sin(a * Math.PI / 180), a + 90]; }],
    [wx, u => [cx0 + cr + u, cy0, 0]],
    [qa, u => { const a = 270 + 90 * u / qa; return [cx1 - cr + cr * Math.cos(a * Math.PI / 180), cy0 + cr + cr * Math.sin(a * Math.PI / 180), a + 90]; }],
    [wy, u => [cx1, cy0 + cr + u, 90]],
    [qa, u => { const a = 90 * u / qa; return [cx1 - cr + cr * Math.cos(a * Math.PI / 180), cy1 - cr + cr * Math.sin(a * Math.PI / 180), a + 90]; }],
  ];
  const perim = segs.reduce((a, q) => a + q[0], 0);
  const onLoop = d => { d = ((d % perim) + perim) % perim; for (const [len, f] of segs) { if (d <= len) return f(d); d -= len; } return segs[0][1](0); };
  const truck = (tank) => {
    const g = el('g', {}, L.mid), k = s * 1.05;
    el('rect', { x: r1(-15 * k), y: r1(-4.5 * k), width: r1(20 * k), height: r1(9 * k), rx: tank ? r1(4.5 * k) : 0, ...cls }, g);
    el('rect', { x: r1(6 * k), y: r1(-4 * k), width: r1(7 * k), height: r1(8 * k), ...cls }, g);
    return g;
  };
  const veh = [
    { g: truck(false), d: perim * 0.06, v: 0.030 * s, b: lights(L, 26 * s, 5 * s, 0, 13.5 * s * 1.05) },
    { g: truck(false), d: perim * 0.55, v: 0.026 * s, b: lights(L, 26 * s, 5 * s, 0, 13.5 * s * 1.05) },
    { g: truck(true), d: perim * 0.8, v: 0.022 * s, b: lights(L, 26 * s, 5 * s, 0, 13.5 * s * 1.05) },
  ];
  const putVeh = c => { const [x, y, a] = onLoop(c.d); aim(c.g, x, y, a); aim(c.b, x, y, a); };
  veh.forEach(putVeh);
  // excavator: the upper part turns, the arm is orange
  const exg = el('g', {}, L.mid);
  el('rect', { x: r1(-11 * es), y: r1(-9 * es), width: r1(20 * es), height: r1(18 * es), rx: r1(3 * es), ...cls }, exg);
  el('rect', { x: r1(-1 * es), y: r1(-9 * es), width: r1(9 * es), height: r1(8 * es), ...cls }, exg);
  el('rect', { x: r1(-15 * es), y: r1(-8 * es), width: r1(4 * es), height: r1(16 * es), ...cls }, exg);
  el('path', { d: `M${r1(9 * es)} 0H${r1(34 * es)}M${r1(34 * es)} 0H${r1(50 * es)}M${r1(50 * es)} ${r1(-4 * es)}L${r1(56 * es)} ${r1(-6 * es)}V${r1(6 * es)}L${r1(50 * es)} ${r1(4 * es)}Z`, class: 'acc', 'stroke-opacity': 0.85, fill: 'none' }, exg);
  let eA = -0.6, rA = 0;
  // roller working back and forth along its lane
  const rol = el('g', {}, L.mid), k2 = s;
  for (const dx of [-13, 8]) el('rect', { x: r1((dx - 3) * k2), y: r1(-8 * k2), width: r1(6 * k2), height: r1(16 * k2), rx: r1(2 * k2), ...cls }, rol);
  el('rect', { x: r1(-9 * k2), y: r1(-5 * k2), width: r1(18 * k2), height: r1(10 * k2), ...cls }, rol);
  el('rect', { x: r1(-2 * k2), y: r1(-4 * k2), width: r1(7 * k2), height: r1(8 * k2), ...cls }, rol);
  // tower crane: mast in the unbuilt bays; the jib turns slowly, or towards the pointer
  // the mast stands in the dashed bays; the jib has a fixed length that is chosen so that its whole circle (and the
  // counter-jib's) stays inside the dotted site boundary, so it never has to be cut short or bent
  const mx = Math.min(bx1 - 10 * s, Math.max(bxm + 10 * s, (left + right) / 2 + aw * 0.1));
  const J = Math.max(40 * s, Math.min(190 * s, mx - left - 16 * s, right - mx - 16 * s, (bot - top) / 2 - 16 * s));
  const my = Math.max(top + J + 12 * s, Math.min(bot - J - 12 * s, by0 + (by1 - by0) * 0.4));
  const cg = el('g', { class: 'acc', 'stroke-opacity': 0.8, fill: 'none' }, L.top);
  // mast: a square tower section with its diagonals
  el('path', { d: `M${r1(mx - 6 * s)} ${r1(my - 6 * s)}h${r1(12 * s)}v${r1(12 * s)}h${r1(-12 * s)}Z` + seg(mx - 6 * s, my - 6 * s, mx + 6 * s, my + 6 * s) + seg(mx + 6 * s, my - 6 * s, mx - 6 * s, my + 6 * s) }, cg);
  const jib = el('path', {}, cg), cnt = el('path', {}, cg), trol = el('path', {}, cg), cwt = el('path', { class: 'solid' }, cg);
  const Lmax = J / 0.92, CJ = Math.max(24 * s, 0.32 * J);
  let cTh = Math.PI, cQ = 0.6;
  const CR = { a: cTh, q: cQ };
  const reach = (th, ln) => [mx + ln * Math.cos(th), my + ln * Math.sin(th)];
  const setCrane = (t, dt, live) => {
    let th = Math.PI + 0.42 * Math.sin(t * 0.0003), tq = 0.6 + 0.2 * Math.sin(t * 0.0005);
    // only a pointer over the circle the jib can reach (or just beside it) steers it; anywhere else it idles
    const held = live && ptr.on && Math.hypot(ptr.x - mx, ptr.y - my) < J + 24 * s;
    if (held) {
      const dd = Math.hypot(ptr.x - mx, ptr.y - my);
      th = Math.atan2(ptr.y - my, ptr.x - mx);
      tq = Math.max(0.3, Math.min(0.95, dd / J));
    }
    if (dt) {
      // eased with a speed limit and a gentle start and stop, so it never snaps (also when the pointer leaves)
      let dth = th - CR.a; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
      const v = pace(CR, th, held, dt, 0.0005, 0.003);
      glide(CR, 'a', CR.a + dth, dt, held ? v : 0.00026, held ? v / 250 : 0.0000008, held ? 0.008 : 0.003);
      glide(CR, 'q', tq, dt, held ? 0.0012 : 0.00015, held ? 0.000006 : 0.0000006, held ? 0.008 : 0.003);
      cTh = CR.a; cQ = CR.q;
    } else { cTh = CR.a = th; cQ = CR.q = tq; CR._va = CR._vq = 0; }
    const [tx, ty] = reach(cTh, J);
    const [ux, uy] = reach(cTh + Math.PI, CJ);
    // draw the arms as lattice booms: two rails with zig-zag bracing, in the arm's own direction
    const c = Math.cos(cTh), sn = Math.sin(cTh), P = (a, w) => `${r1(mx + a * c - w * sn)} ${r1(my + a * sn + w * c)}`;
    const Lj = Math.hypot(tx - mx, ty - my), Lc = Math.hypot(ux - mx, uy - my), hw = 3 * s, a0 = 7 * s;
    // bracing has a fixed pitch measured from the mast, so a longer arm shows more cells and a shorter one
    // fewer, and the last cell is cut off smoothly at the arm's end (the count never jumps)
    const pitch = 11 * s;
    const boom = (len, w, sg) => {
      let d = `M${P(sg * a0, -w)}L${P(sg * len, -w)}L${P(sg * len, w)}L${P(sg * a0, w)}`;
      for (let i = 0; a0 + i * pitch < len; i++) {
        const a = a0 + i * pitch, b = Math.min(len, a + pitch), w0 = i % 2 ? w : -w, w1 = -w0;
        d += `M${P(sg * a, w0)}L${P(sg * b, w0 + (w1 - w0) * (b - a) / pitch)}`;
      }
      return d;
    };
    jib.setAttribute('d', Lj > a0 + 8 * s ? boom(Lj, hw, 1) : '');
    // the counter-jib is short; its counterweight is a solid block at the end
    const cl = Math.max(a0 + 10 * s, Lc), bk = (a, b, w) => `M${P(-a, -w)}L${P(-b, -w)}L${P(-b, w)}L${P(-a, w)}Z`;
    cnt.setAttribute('d', boom(cl, hw, -1) + `M${P(-3 * s, hw + 3 * s)}L${P(5 * s, hw + 3 * s)}L${P(5 * s, hw + 9 * s)}L${P(-3 * s, hw + 9 * s)}Z`);   // plus the operator's cab
    cwt.setAttribute('d', bk(cl - 9 * s, cl, hw + 2 * s));
    // trolley with its hook, running along the arm
    const q = cQ * Lj, tw = hw + 2 * s;
    trol.setAttribute('d', `M${P(q - 3 * s, -tw)}L${P(q + 3 * s, -tw)}L${P(q + 3 * s, tw)}L${P(q - 3 * s, tw)}Z`);
  };
  setCrane(0, 0, false);
  const EX = { a: -0.6 };
  const place2 = (t, live, dt) => {
    if (live) {
      // excavator: turns slowly, or towards the pointer when it is near
      let a = -0.6 + 0.9 * Math.sin(t * 0.0004);
      const held = ptr.on && Math.hypot(ptr.x - ex, ptr.y - ey) < 190;
      if (held) a = Math.atan2(ptr.y - ey, ptr.x - ex);
      let d = a - EX.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const v = pace(EX, a, held, dt || 16.7, 0.0007, 0.003);
      glide(EX, 'a', EX.a + d, dt || 16.7, held ? v : 0.00035, held ? v / 250 : 0.0000012, held ? 0.008 : 0.003); eA = EX.a;
    } else eA = EX.a = -0.6;
    exg.setAttribute('transform', `translate(${r1(ex)} ${r1(ey)}) rotate(${r1(eA * 180 / Math.PI)})`);
    const len = rl1 - rl0, u = live ? ((t * 0.02 * s) / len) % 2 : 0.3, f = u < 1 ? u : 2 - u;
    aim(rol, rl0 + f * len, yy, u < 1 ? 0 : 180);
  };
  place2(0, false);
  return {
    spotR: Math.min(240, (W - VX) * 0.5),
    idle: t => [(VX + W) / 2 + (W - VX) * 0.3 * Math.sin(t * 0.00035), H / 2 + H * 0.25 * Math.sin(t * 0.0005 + 1)],
    ring: () => {},
    update(sx, sy, t, dt, live) {
      if (!reduce && dt) for (const c of veh) { c.d += c.v * dt; putVeh(c); }
      if (live === false || reduce) { place2(0, false); setCrane(0, 0, false); } else { place2(t, true, dt); setCrane(t, dt, true); }
    }
  };
}

start(worksite);
