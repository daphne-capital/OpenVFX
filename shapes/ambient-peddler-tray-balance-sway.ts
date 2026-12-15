// Shapes for ambient.peddler-tray-balance-sway: a folded cloth kerchief ring resting on a seller's head,
// absorbing rhythmic walking steps beneath a level wooden tray of upright clay cups.
import { defineShape } from '../core/define.ts';

/** Folded cloth kerchief ring cushion with diagonal cloth pleats, arched hairline fit, and rhythmic step compression. */
export const peddlerKerchiefRing = defineShape({
  name: 'peddler-kerchief-ring',
  about: 'A thick folded cloth head-ring cushion with diagonal pleats that hugs the hairline and compresses on each step.',
  params: {
    thickness: 1.0,
    squash: 0,
    open: 1,
  },
  glsl: `
float sdPill(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 p = vec2(uv.x * ASPECT, uv.y) / max(op, 0.08);
  // Cloth compresses vertically and bulges wider as it absorbs a walking step.
  float sq = clamp(p_squash, 0.0, 1.0);
  float halfW = (ASPECT - 0.34) * (1.0 + 0.09 * sq);
  float halfH = clamp(0.46 * p_thickness, 0.26, 0.72) * (1.0 - 0.30 * sq);
  // Gentle downward arch at the sides so the folded kerchief hugs the crown of the seller's head.
  float nx = clamp(p.x / max(halfW, 0.1), -1.0, 1.0);
  vec2 q = vec2(p.x, p.y + 0.11 * nx * nx);
  float radius = min(halfH * 0.92, halfW * 0.42);
  float dRing = sdPill(q, vec2(max(halfW, 0.1), max(halfH, 0.09)), radius);
  float body = fillw(dRing * op, 0.42);

  // Diagonal folded kerchief cloth pleats wrapping smoothly around the cushioned coil.
  float pleat = 0.5 + 0.5 * sin((q.x * 5.6 + q.y * 3.4) * 1.55);
  float foldCrease = smoothstep(0.64, 0.95, pleat);
  float topLight = smoothstep(-halfH, halfH, q.y);
  // Subtle concave cradle shadow where the wooden tray presses into the top of the ring.
  float cradle = (1.0 - smoothstep(0.0, halfW * 0.62, abs(q.x))) * smoothstep(0.05 * halfH, halfH, q.y);
  // Woven crossover cloth tuck near the right side: soft crease + woven edge, no circular button.
  float tuckCoord = (q.x - halfW * 0.56) * 0.78 - q.y * 0.62;
  float tuckFold = (1.0 - smoothstep(0.0, 0.14, abs(tuckCoord))) * body;
  float tuckShade = (1.0 - smoothstep(0.0, 0.10, abs(tuckCoord - 0.12))) * body;

  // Vivid folded cloth in c0 (accent), deep pleat/cradle shadow in c2 (secondary), woven highlight in c1 (core).
  vec3 col = c0 * (0.58 + 0.36 * topLight);
  col = mix(col, c2 * 0.50, (1.0 - pleat) * 0.44 + cradle * 0.36 + tuckShade * 0.32);
  col = mix(col, c1, foldCrease * topLight * (EDGE < 0.2 ? 0.48 : 0.68));
  col = mix(col, mix(c0, c1, 0.42), tuckFold * 0.28);

  float haloA = EDGE * 0.24 * op * halo(max(dRing * op, 0.0), 0.11)
    * (1.0 - smoothstep(0.86, 0.98, abs(uv.x)))
    * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float a = max(body, haloA);
  vec3 finalCol = mix(c0, inked(col, dRing * op), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Wide bevelled wooden peddler tray with upturned side rims resting squarely atop the kerchief cushion. */
export const peddlerWoodenTray = defineShape({
  name: 'peddler-wooden-tray',
  about: 'A level bevelled wooden peddler platter with raised upturned side rims and decorative trim.',
  params: {
    open: 1,
  },
  glsl: `
float sdTray(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 p = vec2(uv.x * ASPECT, uv.y) / max(op, 0.08);
  float halfW = ASPECT - 0.30;
  // Gently flared wooden platter body.
  float flare = clamp((p.y + 0.34) / 0.68, 0.0, 1.0);
  float wAtY = halfW * (0.89 + 0.11 * flare);
  float dBase = sdTray(p - vec2(0.0, -0.04), vec2(max(wAtY, 0.1), 0.31), 0.10);
  // Subtle upturned left & right carrying rim lips at the ends of the tray.
  float endX = abs(p.x) - (halfW - 0.18);
  float dLip = sdTray(vec2(endX, p.y - 0.18), vec2(0.18, 0.22), 0.08);
  float dPlatter = min(dBase, dLip);
  float body = fillw(dPlatter * op, 0.42);

  // Wood grain streaks running horizontally along the platter + bright upper lip bevel + painted side stripe.
  float grain = 0.5 + 0.5 * sin(p.y * 32.0 + vnoise(p * 4.2) * 2.8);
  float topLip = smoothstep(0.06, 0.28, p.y) * body;
  float trimBand = (1.0 - smoothstep(0.0, 0.075, abs(p.y + 0.06))) * body;

  // Rich wood tray in c0 (secondary), warm polished upper lip in c1 (primary), decorative side stripe in c2 (accent).
  vec3 col = c0 * (0.48 + 0.28 * flare + 0.12 * grain);
  col = mix(col, c1, topLip * 0.56);
  col = mix(col, c2, trimBand * 0.64);

  float haloA = EDGE * 0.18 * op * halo(max(dPlatter * op, 0.0), 0.10)
    * (1.0 - smoothstep(0.86, 0.98, abs(uv.x)))
    * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float a = max(body, haloA);
  vec3 finalCol = mix(c1, inked(col, dPlatter * op), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Neat row of upright hand-thrown clay cups standing level along the top of the wooden tray. */
export const peddlerClayCups = defineShape({
  name: 'peddler-clay-cups',
  about: 'A tidy row of flared hand-thrown terracotta clay cups standing upright and level on a tray.',
  params: {
    cups: 5,
    span: 2.2,
    open: 1,
  },
  glsl: `
float sdCupBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 p = vec2(uv.x * ASPECT, uv.y) / max(op, 0.08);
  float nCups = max(2.0, floor(p_cups + 0.5));
  float halfSpan = max(0.3, p_span * 0.5);
  float stepX = (halfSpan * 2.0) / max(nCups - 1.0, 1.0);

  // Nearest cup slot along the horizontal tray without loops (O(1) per fragment).
  float raw = (p.x + halfSpan) / max(stepX, 0.05);
  float idx = clamp(floor(raw + 0.5), 0.0, nCups - 1.0);
  float cx = -halfSpan + idx * stepX;
  vec2 q = p - vec2(cx, -0.02);

  // Cup width fits comfortably inside stepX with crisp air gaps between adjacent cups.
  float cupW = min(0.42, stepX * 0.39);
  float cupH = 0.56;
  float yn = clamp((q.y + cupH) / (cupH * 2.0), 0.0, 1.0);
  // Hand-thrown flared pottery silhouette: narrower foot, gently widening belly, rolled rim lip at top.
  float profileW = cupW * (0.68 + 0.34 * pow(yn, 0.72));
  float dCup = sdCupBox(q, vec2(max(profileW, 0.06), cupH), 0.09);

  // Rolled top rim collar sitting at y = +cupH - 0.06.
  float dRim = sdCupBox(q - vec2(0.0, cupH - 0.05), vec2(cupW * 1.08, 0.095), 0.06);
  float dAll = min(dCup, dRim);
  float body = fillw(dAll * op, 0.38);

  // Cylindrical terracotta lighting (bright left-center highlight, deeper right shadow, wheel-thrown horizontal ribs).
  float cyl = clamp(1.0 - abs(q.x + cupW * 0.22) / max(profileW * 1.15, 0.05), 0.0, 1.0);
  float ribs = 0.5 + 0.5 * sin(yn * 22.0);
  float rimMask = fillw(dRim * op, 0.28);
  float footShade = smoothstep(0.0, 0.28, yn);

  // Warm terracotta clay in c0 (primary), shaded foot/belly in c2 (secondary), rolled glaze highlight in c1 (core).
  float light = (0.58 + 0.42 * cyl + 0.08 * ribs) * (0.72 + 0.28 * footShade);
  if (EDGE < 0.2) {
    light = 0.65 + 0.35 * step(0.42, cyl);
  }
  vec3 col = mix(c2 * 0.58, c0 * light, 0.72 + 0.28 * footShade);
  col = mix(col, mix(c0, c1, 0.65), rimMask * (0.45 + 0.45 * cyl));
  // Crisp vertical glaze glint on the upper-left curve of each cup + subtle hollow mouth recess at top edge.
  float glint = fillw(sdCupBox(q - vec2(-cupW * 0.34, 0.08), vec2(cupW * 0.14, 0.26), 0.04) * op, 0.22) * body;
  col = mix(col, c1, glint * 0.75);
  float mouth = fillw(sdCupBox(q - vec2(0.0, cupH - 0.01), vec2(cupW * 0.68, 0.04), 0.025) * op, 0.22) * body;
  col = mix(col, c2 * 0.42, mouth * 0.52);

  float haloA = EDGE * 0.22 * op * halo(max(dAll * op, 0.0), 0.09)
    * (1.0 - smoothstep(0.86, 0.98, abs(uv.x)))
    * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float a = max(body, haloA);
  vec3 finalCol = mix(c0, inked(col, dAll * op), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});
