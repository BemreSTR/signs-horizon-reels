// E023 · the journey as pure functions. t = film time, s = "outward time": the gaze goes out (s = t), then every scale runs backwards (25.5 -> 3.2).
import {Matrix3, Matrix4, Quaternion, Vector3} from 'three';
export const FPS = 30, LOOP = 40, END = 37;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, p) => a + (b - a) * p;
export const ss = (a, b, x) => { const c = clamp((x - a) / (b - a)); return c * c * (3 - 2 * c); };
export const sss = (a, b, x) => { const c = clamp((x - a) / (b - a)); return c * c * c * (c * (c * 6 - 15) + 10); };
const V = (x, y, z) => new Vector3(x, y, z);
/** Monotone cubic through key points (Fritsch-Carlson): smooth speed, no overshoot. */
export const pchip = (pts) => {
  const n = pts.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1] + m[0] * (x - pts[0][0]) * 0; if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const u = (x - pts[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
    return pts[i][1] * (2 * u3 - 3 * u2 + 1) + h[i] * m[i] * (u3 - 2 * u2 + u) + pts[i + 1][1] * (-2 * u3 + 3 * u2) + h[i] * m[i + 1] * (u3 - u2);
  };
};

/* ---------------------------------------------------------------- film time -> outward time */
export const T = {dive0: 2.5, dive1: 4.35, back0: 25.5, land: 28.7, eye: 29.5};
const BACK = pchip([[25.5, 25.5], [26.05, 24.6], [26.6, 21.8], [27.2, 17.2], [27.75, 11.6], [28.25, 7.4], [28.75, 4.4], [29.4, 3.6], [32, 3.0], [36, 2.0], [40, 1.9]]);
export const outward = (t) => (t <= T.back0 ? t : BACK(t));
/** Eye clock: u = t at the start of the film, t - 40 after the return, so the last frame flows into frame 0. */
export const eyeClock = (t) => (t < 20 ? t : t - LOOP);
/** 0 = the eye fills the frame, 1 = we are through the pupil. */
export const dive = (t) => (t < 20 ? sss(T.dive0, T.dive1, t) : 1 - sss(27.95, T.eye, t));

/* ---------------------------------------------------------------- the solar system, in a local frame (x right, y up, -z ahead; unit = Earth radius) */
export const EARTH = V(0, 0, 0);
const sunA = V(0.155, -0.142, -0.98).normalize(), sunB = V(0.150, -0.052, -0.985).normalize();
export const sun = (s) => sunA.clone().lerp(sunB, sss(3.6, 7.2, s)).normalize();
export const SUN = sunB;
const dirM = V(-0.86, 0.16, -0.50).normalize();
export const MOON = dirM.clone().multiplyScalar(24), RM = 0.2725;
const dirS = V(0.55, 0.20, -0.81).normalize();
export const RS = 9.45;
export const SATURN = MOON.clone().addScaledVector(dirS, 520);
// Saturn's own axes: ring normal N, with the Sun 22 degrees above the ring plane
export const SX = new Vector3(), SY = new Vector3(), SZ = new Vector3();
{ const a = dirS.clone().multiplyScalar(-1); SZ.copy(V(-0.34, 0.80, 0.42)).normalize(); SX.copy(a).addScaledVector(SZ, -a.dot(SZ)).normalize(); SY.crossVectors(SZ, SX).normalize(); }
/** At Saturn the Sun stands elsewhere: 21 degrees above the ring plane, lighting the globe from the right. */
const ph = 58 * Math.PI / 180, el = 21 * Math.PI / 180;
export const SUNS = new Vector3().addScaledVector(SX, Math.cos(el) * Math.cos(ph)).addScaledVector(SY, Math.cos(el) * Math.sin(ph)).addScaledVector(SZ, Math.sin(el)).normalize();
const satP = (x, y, z) => SATURN.clone().addScaledVector(SX, x * RS).addScaledVector(SY, y * RS).addScaledVector(SZ, z * RS);

const look = (pos, target, up, pitch = 0, yaw = 0, roll = 0) => {
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(pos, target, up));
  const r = Math.PI / 180;
  return q.multiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * r)).multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), pitch * r)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), roll * r));
};
/** logistic 1 -> 0: leaves one body and approaches the next exponentially, like a powers-of-ten zoom */
const hop = (x, L) => { const f = (y) => 1 / (1 + Math.exp(L * (2 * y - 1))); const c = clamp(x); return clamp((f(c) - f(1)) / (f(0) - f(1))); };
const cr = (pts, x) => { // Catmull-Rom on [time, Vector3]
  const n = pts.length; let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++;
  const p = (k) => pts[clamp(k, 0, n - 1)][1], u = clamp((x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]));
  const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), o = V(0, 0, 0), u2 = u * u, u3 = u2 * u;
  for (const k of ['x', 'y', 'z']) o[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3);
  return o;
};
const UP = V(0, 1, 0);
const earthPose = (s) => {
  const alt = pchip([[2, 1.62], [3.4, 1.66], [8, 2.02], [9, 2.1]])(s);
  const e = 36.5 * Math.PI / 180; const p = V(0, Math.sin(e), Math.cos(e)).multiplyScalar(alt);
  const q = look(p, EARTH, UP, 36.5 - pchip([[2, 1.0], [4.5, 0.2], [8, -2.2]])(s), 0, pchip([[2, -7], [5, -4], [8, -1]])(s));
  return {p, q};
};
const moonPose = (s, P) => {
  const a = dirM.clone().multiplyScalar(-1); // Earth side
  const th = pchip([[7.4, 0.10], [8.3, 0.34], [10.4, 0.98], [11.2, 1.22]])(s), r = RM * pchip([[7.4, 2.6], [8.4, 2.28], [10.2, 2.30], [11.2, 3.0]])(s);
  const side = SUN.clone().addScaledVector(a, -SUN.dot(a)).normalize();
  const p = MOON.clone().addScaledVector(a, Math.cos(th) * r).addScaledVector(side, Math.sin(th) * r).addScaledVector(UP, 0.10 * r);
  const e = P || p, w = Math.pow(Math.asin(clamp(RM / e.distanceTo(MOON))) / Math.asin(RM / r), .8); // framing offsets grow with the disc
  const q = look(e, MOON, UP, w * pchip([[7.4, 20], [8.4, 23.5], [10.0, 27], [11, 40]])(s), w * pchip([[8, 3], [10.4, -6]])(s), pchip([[8, 9], [10.4, -7]])(s));
  return {p, q};
};
const SATK = [[9.6, satP(6.6, -1.7, 1.85)], [11.0, satP(4.7, -1.2, 1.25)], [12.2, satP(2.95, -0.75, 0.50)], [12.9, satP(2.02, -0.30, 0.02)], [13.4, satP(1.66, 0.55, -0.26)], [13.9, satP(1.60, 1.60, -0.62)]];
export const HEAD = SATK[5][1].clone().sub(SATK[4][1]).normalize();
const satPose = (s, P) => {
  const p = cr(SATK, s); if (s > 13.4) p.addScaledVector(HEAD, RS * (Math.exp((s - 13.4) * 7) - 1) * 0.25);
  const e = P || p, w = Math.min(1, Math.pow(p.distanceTo(SATURN) / e.distanceTo(SATURN), .8));
  const c = look(e, SATURN, SZ, w * pchip([[10, 7], [11.4, 6], [12.4, 9]])(s), w * pchip([[10, 0], [12.4, -3]])(s), pchip([[10, 24], [11.4, 20], [12.6, 10]])(s));
  const h = look(p, p.clone().add(HEAD), SZ, 0, 0, 0);
  return {p, q: c.slerp(h, sss(12.75, 13.65, s))};
};

/* ---------------------------------------------------------------- the Galaxy (galactic axes, kpc, Sun at the origin) and beyond */
export const GC = V(8.2, 0, 0);
const vdir = (s) => { const a = pchip([[13, -0.32], [16, -0.10], [19, 0.22], [23, 0.62], [26, 0.92]])(s), el = pchip([[13, 1.08], [16, 1.0], [18.5, 0.78], [22, 0.55], [26, 0.46]])(s); return V(-Math.cos(el) * Math.cos(a), -Math.cos(el) * Math.sin(a) - 0.0, Math.sin(el)); };
/** Distance from the Galactic centre in kpc (log). Box units later: 1 Mpc = 1000. */
export const LOGD = pchip([[15.0, Math.log(24)], [16.3, Math.log(52)], [17.9, Math.log(74)], [18.6, Math.log(420)], [19.3, Math.log(3600)], [20.2, Math.log(18000)], [21.3, Math.log(62000)], [22.5, Math.log(210000)], [23.4, Math.log(480000)], [25.5, Math.log(640000)]]);
export const dist = (s) => Math.exp(LOGD(s));
// solar-local -> galactic rotation: HEAD maps to the direction in which we leave the Sun
const leave = GC.clone().addScaledVector(vdir(15.2), dist(15.2)).normalize();
export const L2G = (() => {
  const lz = HEAD.clone().negate(), lx = new Vector3().crossVectors(SZ, lz).normalize(), ly = new Vector3().crossVectors(lz, lx);
  const gz = leave.clone().negate(), up = V(0.75, -0.65, 0.1); const gx = new Vector3().crossVectors(up, gz).normalize(), gy = new Vector3().crossVectors(gz, gx);
  const A = new Matrix4().makeBasis(lx, ly, lz), B = new Matrix4().makeBasis(gx, gy, gz); return B.multiply(A.transpose());
})();
export const QL2G = new Quaternion().setFromRotationMatrix(L2G);
export const M3L2G = new Matrix3().setFromMatrix4(L2G);

export const camera = (s) => {
  const o = {solar: s < 14.6, stars: s < 16.2, galaxy: s > 13.6 && s < 19.9, web: s > 16.0, s};
  // solar pose
  let P, Q; const E = earthPose(s), M = moonPose(s), S = satPose(s);
  if (s < 8.9) { const k = hop((s - 7.3) / (8.5 - 7.3), 5.4); P = M.p.clone().lerp(E.p, k); Q = moonPose(s, s < 8.5 ? P : null).q.slerp(E.q, 1 - sss(7.15, 7.95, s)); if (s < 7.3) { P = E.p; } }
  else { const k = hop((s - 9.65) / (11.05 - 9.65), 5.6); P = S.p.clone().lerp(M.p, k); if (s < 9.65) P = M.p; Q = satPose(s, s < 11.05 ? P : null).q.slerp(M.q, 1 - sss(9.55, 10.3, s)); }
  o.pos = P; o.qLocal = Q;
  // galactic pose
  const Qh = QL2G.clone().multiply(Q); const D = dist(s), v = vdir(s);
  const far = GC.clone().addScaledVector(v, D); const e = s < 12.7 ? 0 : Math.exp(-Math.log(3e5) * (1 - clamp((s - 12.7) / (15.35 - 12.7)))) * ss(12.7, 13.2, s);
  o.gal = far.clone().multiplyScalar(s >= 15.35 ? 1 : e); // kpc from the Sun
  const roll = pchip([[14, 40], [16, 24], [18, 6], [22, -26], [25.5, -44]])(s);
  const pit = pchip([[14, 0], [16.5, 2.6], [18, 2.4], [19.5, 1.2], [23, 2.6], [25.5, 3.0]])(s);
  const Qg = look(far, GC, V(0, 0, 1), 0, 0, roll);
  Qg.multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), pit * Math.PI / 180));
  o.q = Qh.slerp(Qg, sss(13.75, 15.45, s)); o.D = D;
  o.fov = pchip([[3, 50], [7.3, 50], [8.05, 62], [8.8, 50], [9.8, 50], [10.7, 60], [11.5, 50], [13.0, 52], [14.1, 76], [15.6, 50], [26, 50]])(s);
  return o;
};

/** The tired eye: the pupil flinches on three text beats after the return (u = eye clock), then rests. */
export const flinch = (u) => [-10.6, -7.6, -6.2].reduce((a, h, i) => { const x = u - h; return x < 0 ? a : a + [.030, .020, .034][i] * Math.exp(-x * 2.1) * Math.sin(Math.min(x * 7, Math.PI * .5) ) * Math.cos(x * 3.2); }, 0);
