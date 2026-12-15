// Shapes for a telephone switchboard: a panel of jacks with a lamp above each, and cords with plugs that are pushed
// home one after another. All four share one design world (units, y up) and the same numbers, so they line up: the
// quad is `halfw` x `halfh` units, centred at height `cy`. Time is U, 0..1 over one 3 s period; connection i runs the
// same cycle shifted by i / calls, so the loop closes: its lamp lights and calls, its plug travels and lands, the cord
// snaps taut and rings, the plug is drawn back out.
import { defineShape } from '../core/define.ts';

/** The numbers every shape here shares, so the effect hands one set to all of them. */
const GEO = {
  halfw: 3, halfh: 2, cy: -0.4, cols: 6, calls: 3, slack: 0.6, speed: 1, glow: 1, snap: 0.4, sh: 3, lampSize: 1,
  cordW: 1, bright: 1, calm: 0,
};

const COMMON = `
const float PITCH = 0.7;
const float PERIOD = 3.0;
const float LAMPY = 1.05;
const float JACKY = 0.55;
const float SEATY = -0.45;
const float ANCHY = -1.0;
float cnt() { return clamp(floor(p_calls + 0.5), 1.0, 5.0); }
float flatTheme() { return 1.0 - step(0.2, EDGE); }
float colX(float c) { return (c - (p_cols - 1.0) * 0.5) * PITCH; }
float plugCol(float i) { return floor(i * p_cols / cnt()); }
float jackCol(float i) { return mod(plugCol(i) + p_sh, p_cols); }
float tau(float i) { return fract(U - i / cnt()); }
float landAt() { return 0.4 + 0.2 / p_speed; }
// How far along its trip the plug is: 0 at its seat, 1 in the jack.
float plugPos(float t) {
  float go = smoothstep(0.4, landAt(), t);
  float back = smoothstep(0.88, 0.97, t);
  return go * go * (3.0 - 2.0 * go) * (1.0 - back);
}
// Seconds since the plug landed, 0 before.
float sinceLand(float t) { return max(0.0, t - landAt()) * PERIOD * step(landAt(), t); }
float held(float t) { return step(landAt(), t) * (1.0 - smoothstep(0.88, 0.93, t)); }
// The lamp: it comes up, blinks while the call waits, and goes out the moment the plug lands.
float lampLit(float t, float fi) {
  float rise = smoothstep(0.0, 0.12, t);
  float blink = mix(1.0, 0.62 + 0.38 * sin(6.2831853 * 6.0 * U + 1.7 * fi), (1.0 - p_calm) * step(0.12, t));
  return rise * blink * (1.0 - smoothstep(landAt() - 0.01, landAt() + 0.015, t));
}
// The glow round the jack: a flash as the plug lands that settles to a faint ring while it is connected.
float jackFlash(float t) {
  float tl = sinceLand(t);
  return held(t) * (0.3 + exp(-tl * 5.0));
}
// x: lamp, y: jack glow, z: 1 when column c is a jack some connection calls.
vec3 colState(float c) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float act = step(fi + 0.5, cnt()) * (1.0 - abs(sign(jackCol(fi) - c)));
    float t = tau(fi);
    s = max(s, act * vec3(lampLit(t, fi), jackFlash(t), 1.0));
  }
  return s;
}
vec2 seat(float i) { return vec2(colX(plugCol(i)), SEATY); }
vec2 anchor(float i) { return vec2(colX(plugCol(i)), ANCHY); }
vec2 jack(float i) { return vec2(colX(jackCol(i)), JACKY); }
vec2 headAt(float i, float t) {
  float pos = plugPos(t);
  return mix(seat(i), jack(i), pos) + vec2(0.0, 0.3 * sin(3.14159265 * pos));
}
// How slack the cord is, as a share of its length: hanging while the plug travels, pulled taut as it lands, and
// ringing for a moment after.
float cordSlack(float t) {
  float pos = plugPos(t);
  float tl = sinceLand(t);
  float air = p_slack * (1.0 - 0.4 * pos);
  float landed = (1.0 - exp(-tl * 60.0)) * held(t);
  float ring = exp(-tl * 9.0) * cos(30.0 * tl) * p_snap * held(t) * (1.0 - p_calm);
  return mix(air, 0.03, landed) + p_slack * 0.5 * ring;
}
// Distance to a cord hanging between a and h, sagging by s of its length toward the ground.
float cordDist(vec2 p, vec2 a, vec2 h, float s, out float along) {
  vec2 c = h - a;
  float len = max(length(c), 0.001);
  vec2 cn = c / len;
  vec2 n = vec2(-cn.y, cn.x);
  if (n.y > 0.0) n = -n;
  vec2 r = p - a;
  float tp = dot(r, cn);
  float off = dot(r, n);
  float tt = clamp(tp / len, 0.0, 1.0);
  along = tt;
  float sag = s * len * 0.5 * 4.0 * tt * (1.0 - tt);
  return length(vec2(off - sag, max(max(-tp, tp - len), 0.0)));
}
`;

const WORLD = `
  float x = uv.x * p_halfw;
  float y = p_cy + uv.y * p_halfh;
  float iy = 1.0 / p_halfh;
  float fl = flatTheme();
  float pxw = PIXEL * p_halfh;
`;

/** The panel: plate, rows of jacks, lamp bezels and the grommets the cords come out of. */
export const telephonyBoard = defineShape({
  name: 'telephony-board',
  about: 'A switchboard panel with a row of jacks, a row of plug seats and a lamp bezel above each jack. c0 is the plate, c1 the brass rings, c2 the rivets and grommets.',
  params: { ...GEO },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {${WORLD}
  float bw = (p_cols - 1.0) * 0.5 * PITCH + 0.55;
  vec2 qp = abs(vec2(x, y - 0.2)) - vec2(bw - 0.1, 1.2 - 0.1);
  float dPlate = length(max(qp, 0.0)) + min(max(qp.x, qp.y), 0.0) - 0.1;
  float cc = clamp(floor(x / PITCH + (p_cols - 1.0) * 0.5 + 0.5), 0.0, p_cols - 1.0);
  float cx = colX(cc);
  float dJack = length(vec2(x - cx, y - JACKY)) - 0.17;
  float dSeat = length(vec2(x - cx, y - SEATY)) - 0.17;
  float dLamp = abs(length(vec2(x - cx, y - LAMPY)) - 0.15 * p_lampSize) - 0.035;
  float dRing = min(dJack, min(dSeat, dLamp));
  float dHole = min(length(vec2(x - cx, y - JACKY)) - 0.085, length(vec2(x - cx, y - SEATY)) - 0.085);
  // Rivets at the corners and a thin line between the lamp and jack rows.
  vec2 rv = vec2(abs(x) - (bw - 0.2), abs(y - 0.2) - 1.0);
  float dRivet = length(rv) - 0.045;
  float dLine = abs(y - 0.8) - max(0.012, pxw * 0.4);
  dLine = max(dLine, abs(x) - (bw - 0.25));
  // Grommets where the live cords come out of the bottom edge.
  float dGrom = 9.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, cnt());
    dGrom = min(dGrom, mix(9.0, length(vec2(x, y) - vec2(colX(plugCol(fi)), ANCHY + 0.02)) - 0.07, on));
  }
  float aPlate = fillw(dPlate * iy, 0.25);
  float aRing = fillw(dRing * iy, 0.06);
  float aHole = fillw(dHole * iy, 0.04);
  vec3 col = c0 * 0.55;
  col = mix(col, c1, aRing * 0.9);
  col = mix(col, c0 * 0.2, aHole);
  float aRiv = fillw(dRivet * iy, 0.03);
  col = mix(col, c2, max(aRiv, stroke(dLine * iy, 0.001) * 0.5));
  float aGrom = fillw(dGrom * iy, 0.04);
  col = mix(col, c2, aGrom);
  col = inked(col, dPlate * iy * 2.0);
  return vec4(col, max(aPlate, aGrom));
}`,
});

/** The lamps above the jacks, and the glow that flashes round a jack as its plug lands. */
export const telephonyLamps = defineShape({
  name: 'telephony-lamps',
  about: 'The lamp above each jack: dark lens when idle, lit and blinking while a call waits, out when the plug lands, with a ring of light round the jack. c0 is the lit lamp, c1 its hot centre and the jack ring, c2 the dark lens.',
  params: { ...GEO },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {${WORLD}
  float cc0 = clamp(floor(x / PITCH + (p_cols - 1.0) * 0.5 + 0.5), 0.0, p_cols - 1.0);
  float lensA = 0.0;
  float litA = 0.0;
  float hotA = 0.0;
  float haloA = 0.0;
  float ringA = 0.0;
  float ringHalo = 0.0;
  float dLensBest = 9.0;
  float r = 0.115 * p_lampSize;
  for (int j = -1; j <= 1; j++) {
    float c = cc0 + float(j);
    float inside = step(0.0, c) * step(c, p_cols - 1.0);
    vec3 st = colState(clamp(c, 0.0, p_cols - 1.0)) * inside;
    float cx = colX(c);
    float dl = length(vec2(x - cx, y - LAMPY)) - r;
    float lit = st.x * p_bright;
    lensA = max(lensA, fillw(dl * iy, 0.05) * inside);
    litA = max(litA, fillw(dl * iy, 0.05) * lit);
    hotA = max(hotA, fillw((length(vec2(x - cx, y - LAMPY)) - r * 0.45) * iy, 0.03) * lit);
    haloA = max(haloA, (1.0 - fl) * halo(max(dl, 0.0), 0.34 * p_lampSize + 0.05) * lit * 0.8);
    dLensBest = min(dLensBest, mix(9.0, dl, inside));
    // The jack's ring of light.
    float dj = abs(length(vec2(x - cx, y - JACKY)) - 0.22) - 0.035 * max(1.0, 1.0 / max(p_halfh * 0.5, 0.5));
    float gl = st.y * p_glow;
    ringA = max(ringA, fillw(dj * iy, 0.03) * min(1.0, gl));
    ringHalo = max(ringHalo, (1.0 - fl) * halo(max(dj, 0.0), 0.3) * min(1.2, gl) * 0.6);
  }
  vec3 col = mix(c2, c0, litA);
  col = mix(col, c1, max(hotA, ringA));
  float a = max(max(lensA * 0.0 + max(litA, 0.0), max(haloA, ringHalo)), max(ringA, 0.0));
  // The dark lens is drawn too, so an idle row of lamps reads: lensA at partial strength.
  float idle = lensA * (1.0 - litA);
  vec3 outc = mix(col, c2, idle * (1.0 - max(hotA, ringA)));
  float aa = max(a, idle * 0.85);
  outc = inked(outc, dLensBest * iy * 2.5);
  return vec4(outc, clamp(aa, 0.0, 1.0));
}`,
});

/** The cords: thin lines that droop from the board's bottom edge to each plug, snap taut as it lands, and ring. */
export const telephonyCords = defineShape({
  name: 'telephony-cords',
  about: 'A cord from its grommet to its plug, drooping while the plug travels, snapping taut as it lands and ringing briefly. c0 is the cord, c1 a highlight along it.',
  params: { ...GEO },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {${WORLD}
  float best = 9.0;
  float tBest = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, cnt());
    float t = tau(fi);
    float along;
    float d = cordDist(vec2(x, y), anchor(fi), headAt(fi, t), cordSlack(t), along);
    d = mix(9.0, d, on);
    tBest = mix(tBest, along, step(d, best));
    best = min(best, d);
  }
  float w = max(0.04 * p_cordW, mix(0.0, 0.07, fl) * p_cordW);
  w = max(w, pxw * 0.8);
  float a = fillw((best - w) * iy, 0.02);
  float shine = (1.0 - fl) * smoothstep(0.0, 1.0, 1.0 - abs(best) / w) * 0.45;
  vec3 col = mix(c0, c1, shine);
  col = inked(col, (best - w) * iy * 6.0);
  return vec4(col, a);
}`,
});

/** The plugs: a brass tip and a sleeve, pointing back along the cord. */
export const telephonyPlugs = defineShape({
  name: 'telephony-plugs',
  about: 'A plug at the end of each cord: a bright metal tip and a coloured sleeve that points back along the cord. c0 is the tip, c1 the sleeve, c2 the collar.',
  params: { ...GEO },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {${WORLD}
  float best = 9.0;
  float tipBest = 0.0;
  float collarBest = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, cnt());
    float t = tau(fi);
    vec2 h = headAt(fi, t);
    vec2 back = anchor(fi) - h;
    vec2 dir = back / max(length(back), 0.001);
    vec2 r = vec2(x, y) - h;
    float s = clamp(dot(r, dir), 0.0, 0.34);
    float d = length(r - dir * s) - mix(0.06, 0.08, smoothstep(0.1, 0.16, s));
    d = mix(9.0, d, on);
    float sel = step(d, best);
    tipBest = mix(tipBest, 1.0 - smoothstep(0.1, 0.13, s), sel);
    collarBest = mix(collarBest, smoothstep(0.1, 0.13, s) * (1.0 - smoothstep(0.16, 0.19, s)), sel);
    best = min(best, d);
  }
  float a = fillw(best * iy, 0.04);
  vec3 col = mix(c1, c0, tipBest);
  col = mix(col, c2, collarBest);
  col = inked(col, best * iy * 3.0);
  return vec4(col, a);
}`,
});
