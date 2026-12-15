// Shapes for ui.currency-coin-counter-roll:
// - brassCasing: bevelled Tarvan brass odometer housing with rivets and lock-in metallic sheen sweep
// - odometerReels: staggered spinning cylindrical brass numeral drums with damped settle-bounce
// - coinCrest: spinning stamped currency coin badge mounted above the odometer
import { defineShape } from '../core/define.ts';

export const brassCasing = defineShape({
  name: 'brass-casing',
  about: 'A bevelled brass odometer frame with corner rivets and a celebratory sheen sweep (c0 casing, c1 bevel trim, c2 sheen).',
  params: {
    /** Half-width of the housing in uv units. */
    halfW: 0.84,
    /** Half-height of the housing in uv units. */
    halfH: 0.48,
    /** Diagonal sheen sweep progress (-1..2; active across 0..1). */
    sheen: -1,
    /** Vertical recoil offset in uv units on digit lock. */
    recoil: 0,
  },
  thin: '',
  glsl: `
float sdBoxC(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundBoxC(vec2 p, vec2 b, float r) {
  return sdBoxC(p, b - vec2(r)) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, uv.y - p_recoil);
  float dOuter = sdRoundBoxC(p, vec2(p_halfW, p_halfH), 0.12);
  float dInner = sdRoundBoxC(p, vec2(p_halfW - 0.08, p_halfH - 0.08), 0.06);
  float dBevel = max(dOuter, -dInner);

  float bodyA = fill(dOuter);
  float bevelA = fillw(dBevel, 0.11);

  // Corner brass rivets
  vec2 rp = abs(p) - vec2(p_halfW - 0.055, p_halfH - 0.055);
  float dRivet = length(rp) - max(0.028, PIXEL * 0.85);
  float rivetA = fillw(dRivet, 0.06);

  // Cylindrical metallic casing gradient + diagonal lock-in sheen sweep
  float shade = 0.58 + 0.34 * cos((p.y / max(p_halfH, 0.1)) * 1.45);
  vec3 colBody = c0 * shade;
  colBody = mix(colBody, c1 * (0.85 + 0.25 * shade), bevelA * 0.90);
  colBody = mix(colBody, c2, rivetA * 0.85);

  float sweepX = p.x * 0.65 + p.y * 0.45 - (p_sheen * 2.2 - 1.1);
  float sheenBand = (1.0 - smoothstep(0.0, 0.22, abs(sweepX))) * step(-0.2, p_sheen) * step(p_sheen, 1.2);
  colBody = mix(colBody, c2, sheenBand * 0.72);

  float edgeGuard = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float bloom = EDGE * 0.38 * halo(max(dOuter, 0.0), 0.12) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  vec3 col = mix(c1, inked(colBody, dOuter), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const odometerReels = defineShape({
  name: 'odometer-reels',
  about:
    'A row of spinning cylindrical numeral drums that settle sequentially with a spring bounce (c0 stamped numerals, c1 drum face, c2 lock flash).',
  params: {
    /** Number of digit drums in the row (3..6). */
    digits: 4,
    /** Half-width of the reel bank inside the quad. */
    bankW: 0.72,
    /** Half-height of each drum window inside the quad. */
    bankH: 0.34,
    /** Relative gap between adjacent drum windows (0.45..1.75). */
    spacing: 1.0,
    /** Spin speed multiplier before each drum locks. */
    rollSpeed: 1.0,
    /** Damped settle-bounce amplitude as each drum clicks into place. */
    bounce: 1.0,
    /** Vertical recoil offset matching brassCasing. */
    recoil: 0,
  },
  thin: '',
  glsl: `
float sdSeg(vec2 p, vec2 c, vec2 b) {
  vec2 d = abs(p - c) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
// Crisp stamped 7-segment Tarvan numeral SDF in local cell coordinates (-1..1).
float sdNumeral(vec2 p, float id) {
  float k = floor(mod(abs(id), 8.0));
  // Distinct, readable stamped digits (0, 2, 3, 5, 6, 7, 8, 9)
  float top = 1.0;
  float mid = step(0.5, k) * (1.0 - step(4.5, k) * step(k, 5.5));
  float bot = 1.0 - step(4.5, k) * step(k, 5.5);
  float ul  = (1.0 - step(0.5, k)) + step(2.5, k) * (1.0 - step(4.5, k) * step(k, 5.5));
  float ur  = 1.0 - step(2.5, k) * step(k, 4.5);
  float ll  = (1.0 - step(0.5, k)) + step(0.5, k) * step(k, 1.5) + step(3.5, k) * step(k, 4.5) + step(5.5, k) * step(k, 6.5);
  float lr  = 1.0 - step(0.5, k) * step(k, 1.5);

  float t = 0.165;
  float w = 0.45;
  float h = 0.29;
  float d = 10.0;
  if (top > 0.5) d = min(d, sdSeg(p, vec2(0.0,  0.56), vec2(w, t)));
  if (mid > 0.5) d = min(d, sdSeg(p, vec2(0.0,  0.00), vec2(w, t)));
  if (bot > 0.5) d = min(d, sdSeg(p, vec2(0.0, -0.56), vec2(w, t)));
  if (ul  > 0.5) d = min(d, sdSeg(p, vec2(-0.42,  0.28), vec2(t, h)));
  if (ur  > 0.5) d = min(d, sdSeg(p, vec2( 0.42,  0.28), vec2(t, h)));
  if (ll  > 0.5) d = min(d, sdSeg(p, vec2(-0.42, -0.28), vec2(t, h)));
  if (lr  > 0.5) d = min(d, sdSeg(p, vec2( 0.42, -0.28), vec2(t, h)));
  return d;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, uv.y - p_recoil);
  float n = max(1.0, floor(p_digits + 0.5));
  float span = p_bankW * 2.0;
  float cellW = span / n;
  // Map x into column index 0..n-1
  float relX = (p.x + p_bankW) / max(cellW, 1e-4);
  float idx = clamp(floor(relX), 0.0, n - 1.0);
  float cx = -p_bankW + (idx + 0.5) * cellW;

  // Window half-size inside each column, narrowed cleanly as spacing grows
  float gapFrac = clamp(0.11 * p_spacing, 0.04, 0.26);
  float winHW = cellW * (0.5 - gapFrac);
  float winHH = p_bankH;
  vec2 lp = vec2(p.x - cx, p.y);
  vec2 dWinVec = abs(lp) - vec2(winHW, winHH);
  float dWin = length(max(dWinVec, 0.0)) + min(max(dWinVec.x, dWinVec.y), 0.0);
  float winA = fillw(dWin, 0.08);
  if (winA <= 0.001) return vec4(0.0);

  // Staggered sequential settle: rightmost (or leftmost -> right) wheel rolls and clicks into place in sequence
  float order = idx / max(n - 1.0, 1.0);
  float tLock = 0.22 + 0.40 * order;
  float scroll = 0.0;
  float lockFlash = 0.0;
  if (U < tLock) {
    float rem = tLock - U;
    scroll = p_rollSpeed * (rem * 9.5 + rem * rem * 8.0);
  } else {
    float dt = U - tLock;
    // Springy mechanical settle-bounce right as each digit locks
    scroll = -0.32 * p_bounce * exp(-14.0 * dt) * sin(dt * 36.0);
    lockFlash = exp(-15.0 * dt);
  }

  // Normalized coordinates inside the drum window (-1..1)
  vec2 np = vec2(lp.x / max(winHW, 0.02), lp.y / max(winHH, 0.02));
  // Cylindrical drum curvature shading (darker at top and bottom lips of the recessed slot)
  float cylShade = 0.42 + 0.58 * cos(clamp(np.y, -1.0, 1.0) * 1.38);

  // Vertically tiled stamped numerals rolling along the curved wheel
  float v = np.y + scroll;
  float cellV = fract(v * 0.5 + 0.5) * 2.0 - 1.0;
  float digitId = floor(v * 0.5 + 0.5) + idx * 3.0 + floor(SEED * 19.0);
  float dNum = sdNumeral(vec2(np.x * 1.15, cellV * 1.18), digitId);
  float numA = fillw(dNum * min(winHW, winHH), max(min(winHW, winHH) * 0.55, PIXEL * 1.1));

  // Thin horizontal seam engraved between consecutive digits on the wheel
  float dSeam = abs(abs(cellV) - 0.94) - 0.045;
  float seamA = fillw(dSeam * winHH, 0.06);

  // Recessed cylindrical brass/slate drum interior darkened so bright stamped numerals pop cleanly on every theme & backdrop
  vec3 drumCol = c1 * (0.16 + 0.30 * cylShade);
  drumCol *= 1.0 - 0.35 * seamA;
  // Bright stamped Tarvan numerals in c0 (accent), flashing hot toward c2 (core) on lock
  vec3 numCol = mix(c0, c2, 0.18 + 0.68 * lockFlash);
  vec3 col = mix(drumCol, numCol, numA * (0.88 + 0.12 * cylShade));
  col = mix(col, c2, lockFlash * 0.35 * cylShade);

  float inkD = dWin * max(1.0, 0.10 / max(winHW, 0.04));
  return vec4(inked(col, inkD), winA);
}`,
});

export const coinCrest = defineShape({
  name: 'coin-crest',
  about: 'A spinning stamped brass currency coin crest with embossed diamond seal and specular gleam (c0 face, c1 emblem, c2 sheen).',
  params: {
    /** Coin radius in uv units. */
    radius: 0.72,
    /** Horizontal flip angle in turns (cos scales x for 3D spin). */
    turn: 0,
    /** Specular sheen position (-1..2). */
    sheen: -1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float c = cos(p_turn * 6.2831853);
  float flipX = max(abs(c), 0.16);
  vec2 q = vec2(uv.x / flipX, uv.y);
  float r = length(q);
  float dCoin = (r - p_radius) * flipX;
  float bodyA = fill(dCoin);

  // Embossed inner coin rim + Tarvan 4-point currency diamond stamp
  float rimW = max(0.085 * p_radius, PIXEL * 1.1);
  float dRim = abs(r - p_radius * 0.78) - rimW * 0.5;
  float rimA = fillw(dRim * flipX, 0.09);

  vec2 dp = abs(q);
  float dDiamond = (dp.x + dp.y) * 0.70710678 - p_radius * 0.38;
  float embossA = fillw(dDiamond * flipX, 0.10);

  vec3 face = c0 * (0.72 + 0.28 * (1.0 - r / max(p_radius, 0.1)));
  face = mix(face, c1, max(rimA * 0.85, embossA * 0.95));

  float sweep = (q.x + q.y) * 0.7 - (p_sheen * 2.0 - 1.0);
  float glint = (1.0 - smoothstep(0.0, 0.28, abs(sweep))) * step(-0.2, p_sheen) * step(p_sheen, 1.2);
  face = mix(face, c2, glint * 0.82);

  float edgeGuard = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float bloom = EDGE * 0.45 * halo(max(dCoin, 0.0), 0.14) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  vec3 col = mix(c0, inked(face, dCoin), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
