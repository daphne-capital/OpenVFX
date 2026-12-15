// Bespoke shapes for light.level-streaming-rings:
// 1. lanternGroundRing: warm packed-earth light pool with a notched streaming boundary rim.
// 2. paperLantern: traveller's lifted ribbed paper lantern with glowing flame core and tassel.
// 3. villageRoof: gabled miniature cottage roof with chimney and waking warm window.
import { defineShape } from '../core/define.ts';

const HELPERS = `
float lsBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float lsSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
float lsEllipse(vec2 p, vec2 r) {
  vec2 k = p / max(r, vec2(1e-4));
  return (length(k) - 1.0) * min(r.x, r.y);
}
vec4 lsOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const lanternGroundRing = defineShape({
  name: 'lantern-ground-ring',
  about:
    'A warm circular ground pool (c0) brightened toward the lantern heart (c2) and bounded by a crisp notched streaming rim (c1). ' +
    'Leave room outside radius (~0.72) for soft outer glow.',
  params: {
    /** Outer streaming boundary radius as a share of the quad half-size (keep <= 0.74 for glow room). */
    radius: 0.72,
    /** Warmth and fullness of the ground pool, 0.35..1.8. */
    warmth: 1,
    /** Streaming pulse passes per period; rounded to an integer for seamless looping. */
    waves: 2,
    /** Notches around the streaming boundary rim. */
    ticks: 16,
    /** Boundary rotation turns per period; rounded to an integer (0 for reduced motion). */
    spin: 1,
    /** 1 for flat themes (opaque crisp bands, no see-through haze), 0 for soft glowing themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_radius, 0.15, 0.74);
  float W = clamp(p_warmth, 0.25, 2.0);
  float r = length(uv);
  float dDisc = r - R;
  float normR = clamp(r / max(R, 1e-4), 0.0, 1.4);

  vec4 col = vec4(0.0);

  // 1. Warm packed-earth light pool inside the streaming circle.
  float waves = max(1.0, floor(p_waves + 0.5));
  float ripple = 0.5 + 0.5 * cos((normR * 2.0 - U * waves) * TURN);
  float centerGlow = pow(clamp(1.0 - normR, 0.0, 1.0), 1.45);
  float softPoolA = fill(dDisc) * clamp((0.16 + 0.38 * centerGlow + 0.12 * ripple) * (0.55 + 0.35 * W), 0.0, 0.84);
  vec3 softPoolC = mix(c0, c2, clamp(centerGlow * 0.65 + 0.12 * ripple, 0.0, 1.0));
  if (S < 0.5) {
    col = lsOver(vec4(softPoolC, softPoolA), col);
  } else {
    // Flat themes: open central courtyard with un-inked warm concentric guide bands so the lantern and cottages pop cleanly.
    float innerRingD = abs(r - R * (0.36 + 0.04 * clamp(W - 0.5, 0.0, 1.0))) - 0.026;
    float midRingD = abs(r - R * 0.68) - 0.022;
    col = lsOver(vec4(c0, fillw(innerRingD, 0.16)), col);
    col = lsOver(vec4(c0, fillw(midRingD, 0.16)), col);
  }

  // 2. Crisp streaming boundary rim at r = R in c1 with a bright c2 inner highlight line.
  float rimW = mix(0.032, 0.042, S);
  float dRim = abs(r - R) - rimW;
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * 0.62 * halo(max(dRim, 0.0), 0.08));
  float innerLine = stroke(r - (R - rimW * 0.35), max(0.014, 0.75 * PIXEL));
  vec3 rimRgb = mix(c1, c2, clamp(innerLine * (0.45 + 0.25 * W), 0.0, 1.0));
  col = lsOver(vec4(inked(rimRgb, dRim * 1.35), rimA), col);

  // 3. Compass/streaming tick notches evenly spaced around the boundary rim.
  float spinTurns = floor(p_spin + 0.5);
  float ang = atan(uv.y, uv.x) - U * spinTurns * TURN;
  float ticks = max(8.0, floor(p_ticks + 0.5));
  float sector = fract((ang / TURN) * ticks + 0.5) - 0.5;
  float arcDist = abs(sector) * (TURN / ticks) * max(r, 0.1);
  float tickD = max(arcDist - 0.018, abs(r - (R + 0.035)) - 0.044);
  float tickA = max(fillw(tickD, 0.15), (1.0 - S) * EDGE * 0.35 * halo(max(tickD, 0.0), 0.04));
  col = lsOver(vec4(inked(c1, tickD * 1.4), tickA), col);

  return col;
}`,
});

export const paperLantern = defineShape({
  name: 'light-level-streaming-rings-paper-lantern',
  about:
    'A lifted ribbed paper lantern on a short traveller hook: glowing paper shell (c0), bamboo ribs, caps and tassel (c1), ' +
    'and bright inner flame core (c2).',
  params: {
    /** Warmth and flame glow strength, 0.35..1.8. */
    warmth: 1,
    /** Gentle sway angle in radians. */
    sway: 0,
    /** Flame flicker pulses per period; rounded to an integer (0 for reduced motion). */
    flicker: 3,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float FIT = 1.34;
  float S = clamp(p_solid, 0.0, 1.0);
  float W = clamp(p_warmth, 0.3, 2.0);
  vec2 p = rot2(p_sway) * (uv * FIT);
  float flkCycles = floor(p_flicker + 0.5);
  float pulse = flkCycles > 0.5 ? (0.5 + 0.5 * sin(U * flkCycles * TURN)) : 0.5;

  vec4 col = vec4(0.0);

  // 1. Short wooden hanging handle / bail ring above the top cap in c1.
  float dHandle = (abs(length(p - vec2(0.0, 0.58)) - 0.14) - 0.04) / FIT;
  float handleMask = step(0.46, p.y);
  col = lsOver(vec4(inked(c1, dHandle * 1.3), fillw(dHandle, 0.18) * handleMask), col);

  // 2. Hanging silk tassel beneath the lantern bottom cap in c1.
  float dCord = (lsSeg(p, vec2(0.0, -0.44), vec2(0.0, -0.66)) - 0.036) / FIT;
  float dTassel = lsEllipse(p - vec2(0.0, -0.71), vec2(0.095, 0.125)) / FIT;
  float dTail = min(dCord, dTassel);
  col = lsOver(vec4(inked(c1, dTail * 1.3), fillw(dTail, 0.18)), col);

  // 3. Main ovoid paper lantern body in c0 warmed to c2 at the inner flame heart.
  float dBody = lsEllipse(p - vec2(0.0, 0.02), vec2(0.46, 0.50)) / FIT;
  float flameDist = length((p - vec2(0.0, 0.0)) / vec2(0.28, 0.34));
  float heart = clamp(1.0 - flameDist, 0.0, 1.0);
  // Crisp bamboo horizontal ribs across the paper lantern shell.
  float rib = 1.0 - smoothstep(0.025, 0.065, abs(fract((p.y + 0.36) * 3.4) - 0.5));
  vec3 shellRgb = mix(c0, c2, clamp(pow(heart, 1.3) * (0.55 + 0.25 * W + 0.12 * pulse), 0.0, 1.0));
  shellRgb = mix(shellRgb, c1, rib * mix(0.36, 0.55, S));
  float bodyA = max(fill(dBody), (1.0 - S) * EDGE * (0.45 + 0.22 * W) * halo(max(dBody, 0.0), 0.12));
  col = lsOver(vec4(inked(shellRgb, dBody), bodyA), col);

  // 4. Crisp inner flame tear highlight in c2.
  float flameScale = 0.88 + 0.15 * pulse;
  float dFlame = lsEllipse(p - vec2(0.0, -0.02), vec2(0.15, 0.22) * flameScale) / FIT;
  float flameA = max(fillw(dFlame, 0.2), (1.0 - S) * EDGE * 0.65 * halo(max(dFlame, 0.0), 0.09));
  col = lsOver(vec4(c2, flameA * mix(0.92, 1.0, S)), col);

  // 5. Top and bottom wooden lantern collars in c1.
  float dTopCap = lsBox(p - vec2(0.0, 0.50), vec2(0.26, 0.06), 0.03) / FIT;
  float dBotCap = lsBox(p - vec2(0.0, -0.46), vec2(0.24, 0.06), 0.03) / FIT;
  float dCaps = min(dTopCap, dBotCap);
  col = lsOver(vec4(inked(c1, dCaps * 1.35), fillw(dCaps, 0.2)), col);

  return col;
}`,
});

export const villageRoof = defineShape({
  name: 'village-roof',
  about:
    'A miniature gabled village house silhouette that wakes into view as the lantern ring reaches it: ' +
    'pitched roof (c0), cottage walls and chimney (c1), and glowing warm window and ridge gleam (c2).',
  params: {
    /** 0 = dormant/dim, 1 = fully woken warm cottage. */
    wake: 1,
    /** Warmth of the lit window and roof highlight, 0.35..1.8. */
    warmth: 1,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  const float FIT = 1.36;
  float S = clamp(p_solid, 0.0, 1.0);
  float K = clamp(p_wake, 0.0, 1.0);
  float W = clamp(p_warmth, 0.3, 2.0);
  // Subtle lift as the house wakes into view.
  vec2 p = uv * FIT - vec2(0.0, (K - 1.0) * 0.14);

  vec4 col = vec4(0.0);

  // 1. Stone chimney rising off the right roof slope in c1.
  float dChim = lsBox(p - vec2(0.34, 0.36), vec2(0.09, 0.20), 0.025) / FIT;
  col = lsOver(vec4(inked(c1, dChim * 1.35), fillw(dChim, 0.18)), col);

  // 2. Cottage wall box below the eaves in c1.
  float dWall = lsBox(p - vec2(0.0, -0.26), vec2(0.48, 0.26), 0.04) / FIT;
  vec3 wallRgb = mix(c1, c0, 0.26 * K);
  col = lsOver(vec4(inked(wallRgb, dWall), fill(dWall)), col);

  // 3. Warm glowing cottage window in c2 (brightens dramatically as K rises).
  float dWin = lsBox(p - vec2(-0.08, -0.26), vec2(0.16, 0.15), 0.025) / FIT;
  float winGlow = (0.2 + 0.8 * K) * clamp(0.65 + 0.35 * W, 0.5, 1.4);
  float winA = max(fillw(dWin, 0.2), (1.0 - S) * EDGE * 0.78 * winGlow * halo(max(dWin, 0.0), 0.13));
  vec3 winRgb = mix(c1, c2, clamp(0.25 + 0.75 * K, 0.0, 1.0));
  col = lsOver(vec4(inked(winRgb, dWin * 1.6), winA), col);

  // 4. Pitched gabled roof in c0 with c2 sunlit ridge gleam as the house wakes.
  vec2 rp = p - vec2(0.0, 0.17);
  float slopeL = dot(rp - vec2(-0.66, -0.26), normalize(vec2(-0.66, 0.75)));
  float slopeR = dot(rp - vec2(0.66, -0.26), normalize(vec2(0.66, 0.75)));
  float baseRoof = -0.26 - rp.y;
  float dRoof = (max(max(slopeL, slopeR), baseRoof) - 0.048) / FIT;
  float ridge = smoothstep(-0.08, 0.34, rp.y);
  vec3 roofRgb = mix(c0, c2, clamp(ridge * (0.15 + 0.6 * K), 0.0, 0.88));
  float roofA = max(fill(dRoof), (1.0 - S) * EDGE * 0.45 * K * halo(max(dRoof, 0.0), 0.09));
  col = lsOver(vec4(inked(roofRgb, dRoof), roofA), col);

  return col;
}`,
});

export const streamingRimArcs = defineShape({
  name: 'streaming-rim-arcs',
  about:
    'Orbiting tapered streaming arcs (c0 fading to c1) along a circular boundary rim at p_radius. ' +
    'Leave room outside p_radius (~0.72) for soft outer glow.',
  params: {
    /** Rim radius as a share of the quad half-size (keep <= 0.74 for glow margin). */
    radius: 0.72,
    /** Number of evenly spaced boundary arcs; rounded to an integer. */
    count: 4,
    /** Fraction of each sector covered by an arc, 0.2..0.8. */
    span: 0.5,
    /** Half-thickness of each arc at its centre in uv units. */
    width: 0.036,
    /** Full turns per layer period; rounded to an integer (0 for reduced motion). */
    spin: 1,
    /** 1 for flat themes (opaque tapered arcs), 0 for soft glowing themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_radius, 0.15, 0.74);
  float count = max(2.0, floor(p_count + 0.5));
  float spinTurns = floor(p_spin + 0.5);
  float r = length(uv);
  float ang = atan(uv.y, uv.x) - U * spinTurns * TURN;
  float sector = fract((ang / TURN) * count + 0.5) - 0.5;
  float halfArc = clamp(p_span, 0.15, 0.82) * 0.5;
  float uArc = clamp(abs(sector) / max(halfArc, 1e-4), 0.0, 1.0);
  float taper = pow(max(0.0, 1.0 - uArc * uArc), 0.65);
  float halfW = max(p_width * taper, 0.002);
  float arcD = (abs(sector) - halfArc) * (TURN / count) * max(r, 0.1);
  float radD = abs(r - R) - halfW;
  float d = length(max(vec2(radD, arcD), 0.0)) + min(max(radD, arcD), 0.0);
  float a = max(fillw(d, 0.18), (1.0 - S) * EDGE * 0.65 * halo(max(d, 0.0), 0.075));
  float shade = clamp((sector / max(halfArc, 1e-4)) * 0.5 + 0.5, 0.0, 1.0);
  vec3 rgb = mix(c1, c0, smoothstep(0.0, 0.42, shade));
  return vec4(inked(rgb, d * 1.4), a);
}`,
});
