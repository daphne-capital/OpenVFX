// Shapes for weather.blizzard-tower-spiral: a frost-dusted medieval watchtower spire with glowing arched windows
// (`frostTower`) and a perspective-flattened swirling snowdrift ring around its base (`blizzardSwirl`).
// Both paint solely with c0/c1/c2 and use whole-turn periods over U so the 2 s loop has zero seam.
import { defineShape } from '../core/define.ts';

export const frostTower = defineShape({
  name: 'frost-tower',
  about:
    'A tapered stone watchtower with a plinth, crenellated battlements, a steep snow-capped conical spire and glowing arched windows.',
  // Keep the quad stationary: the flat-theme attack and the release scale the masonry about its foot.
  thin: 'rise',
  params: {
    rise: 1,
    scale: 1,
    /** Half-width of the main tower shaft in quad uv units. */
    halfW: 0.46,
    /** Constant per-play phase offset, 0..1. */
    phase: 0,
    /** 0 for active storm shimmer, 1 for calm reduced motion. */
    calm: 0,
  },
  glsl: `vec4 shape(vec2 point) {
  float yFoot = -0.84;
  vec2 foot = vec2(0.0, yFoot);
  vec2 uv = foot + (point - foot) / max(0.0001, sqrt(p_rise) * p_scale);
  float yTip = 0.84;
  float span = yTip - yFoot;
  float h = (uv.y - yFoot) / span;
  float hCl = clamp(h, 0.0, 1.0);
  float w = max(0.14, p_halfW);
  float ax = abs(uv.x);

  // 1. Wide stone plinth at the base (h: 0.00 .. 0.14)
  float yPlinthTop = yFoot + 0.14 * span;
  vec2 bPlinth = vec2(ax - w * 1.24, max(yFoot - uv.y, uv.y - yPlinthTop));
  float dPlinth = length(max(bPlinth, 0.0)) + min(max(bPlinth.x, bPlinth.y), 0.0);

  // 2. Tapered masonry tower shaft (h: 0.00 .. 0.63)
  float yShaftTop = yFoot + 0.63 * span;
  float wShaft = w * mix(1.04, 0.86, clamp(h / 0.63, 0.0, 1.0));
  vec2 bShaft = vec2(ax - wShaft, max(yFoot - uv.y, uv.y - yShaftTop));
  float dShaft = length(max(bShaft, 0.0)) + min(max(bShaft.x, bShaft.y), 0.0);

  // 3. Flared corbelled parapet gallery (h: 0.59 .. 0.70)
  float yParaLo = yFoot + 0.59 * span;
  float yParaHi = yFoot + 0.70 * span;
  vec2 bPara = vec2(ax - w * 1.24, max(yParaLo - uv.y, uv.y - yParaHi));
  float dPara = length(max(bPara, 0.0)) + min(max(bPara.x, bPara.y), 0.0);

  // 4. Crisp battlement merlons perched on the flared parapet (distinct crenels between center and outer merlons)
  float yMerLo = yParaHi - 0.02;
  float yMerHi = yFoot + 0.755 * span;
  float merW = w * 0.22;
  vec2 bMerC = vec2(ax - merW, max(yMerLo - uv.y, uv.y - yMerHi));
  float dMerC = length(max(bMerC, 0.0)) + min(max(bMerC.x, bMerC.y), 0.0);
  vec2 bMerS = vec2(abs(ax - w * 0.98) - merW, max(yMerLo - uv.y, uv.y - yMerHi));
  float dMerS = length(max(bMerS, 0.0)) + min(max(bMerS.x, bMerS.y), 0.0);

  // 5. Steep snow-capped conical turret spire rising from behind the battlements (h: 0.72 .. 1.00)
  float yRoofLo = yFoot + 0.72 * span;
  float rb = w * 1.12;
  float rh = yTip - yRoofLo;
  vec2 pR = vec2(ax, uv.y - yRoofLo);
  vec2 e1 = vec2(-rb, rh);
  vec2 q1 = pR - vec2(rb, 0.0);
  vec2 pq1 = q1 - e1 * clamp(dot(q1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = vec2(max(pR.x - rb, 0.0), pR.y);
  float s1 = q1.x * rh + q1.y * rb;
  float s2 = -pR.y;
  float dRoof = sqrt(min(dot(pq1, pq1), dot(pq2, pq2))) * (max(s1, s2) > 0.0 ? 1.0 : -1.0);

  float d = min(min(dPlinth, dShaft), min(dPara, min(min(dMerC, dMerS), dRoof)));

  // Cylindrical architectural lighting: lit front-left masonry (c0), deep shadow right flank (c1)
  float localW = hCl > 0.72 ? max(0.08, rb * (1.0 - (hCl - 0.72) / 0.28)) : wShaft;
  float xn = clamp(uv.x / max(localW, 0.08), -1.0, 1.0);
  float shade = clamp(0.56 - 0.48 * xn + 0.12 * (1.0 - xn * xn), 0.0, 1.0);
  float shadeBand = mix(fillw((0.48 - shade) * 0.24, 0.20), shade, EDGE);

  // Horizontal masonry courses & shadow tucked beneath the overhanging parapet corbels
  float course = abs(fract(hCl * 10.0) - 0.5);
  float mortar = 1.0 - smoothstep(0.40, 0.49, course);
  float eaveShadow = 1.0 - smoothstep(0.52, 0.59, hCl) * (1.0 - smoothstep(0.59, 0.63, hCl)) * 0.62;
  vec3 stoneCol = mix(c1, c0, clamp(shadeBand * 0.84 * eaveShadow + 0.14 * mortar, 0.0, 1.0));

  // Frosted snow-draped spire roof and parapet cornice ledges
  float isRoof = smoothstep(0.71, 0.75, hCl);
  float snowSlope = clamp(0.64 - 0.50 * xn + 0.26 * smoothstep(0.75, 0.96, hCl), 0.0, 1.0);
  float snowMask = mix(fillw((0.50 - snowSlope) * 0.22, 0.18), snowSlope, EDGE);
  vec3 roofCol = mix(c1, mix(c0, c2, 0.35), snowMask);
  vec3 col = mix(stoneCol, roofCol, isRoof);

  // Crisp snowdrift ledges along parapet gallery and stone plinth
  float ledge = max(
    1.0 - smoothstep(0.0, 0.026, abs(hCl - 0.70)),
    1.0 - smoothstep(0.0, 0.022, abs(hCl - 0.14))
  );
  col = mix(col, mix(c0, c2, 0.45), ledge * 0.62);

  // Distinct arched watchtower windows (lower gatehouse lancet + upper chamber beacon), clearly separated
  float winW = max(PIXEL * 1.1, w * 0.17);
  float winH = 0.036 * span;
  float yW1 = yFoot + 0.22 * span;
  float yW2 = yFoot + 0.49 * span;

  vec2 pW1 = vec2(uv.x, uv.y - yW1);
  float dW1 = length(max(vec2(abs(pW1.x) - winW, abs(pW1.y) - winH), 0.0)) + min(max(abs(pW1.x) - winW, abs(pW1.y) - winH), 0.0);
  dW1 = min(dW1, length(pW1 - vec2(0.0, winH)) - winW);

  vec2 pW2 = vec2(uv.x, uv.y - yW2);
  float dW2 = length(max(vec2(abs(pW2.x) - winW, abs(pW2.y) - winH), 0.0)) + min(max(abs(pW2.x) - winW, abs(pW2.y) - winH), 0.0);
  dW2 = min(dW2, length(pW2 - vec2(0.0, winH)) - winW);

  // Small turret watch-slit on the parapet gallery
  vec2 pW3 = vec2(uv.x, uv.y - (yFoot + 0.65 * span));
  float win3W = max(PIXEL * 0.9, w * 0.12);
  float win3H = 0.018 * span;
  float dW3 = length(max(vec2(abs(pW3.x) - win3W, abs(pW3.y) - win3H), 0.0)) + min(max(abs(pW3.x) - win3W, abs(pW3.y) - win3H), 0.0);

  float dWin = min(min(dW1, dW2), dW3);
  float shimmer = 0.86 + 0.14 * sin(6.2831853 * (U + p_phase)) * (1.0 - 0.7 * clamp(p_calm, 0.0, 1.0));
  float winFill = fillw(dWin, 0.14);
  float winHalo = EDGE * 0.34 * halo(max(dWin, 0.0), 0.055) * shimmer;
  col = mix(col, c2, clamp(max(winFill, winHalo * 0.72), 0.0, 1.0));

  float body = fill(d);
  float aura = EDGE * 0.18 * halo(max(d, 0.0), 0.065);
  return vec4(inked(col, d), max(body, aura));
}`,
});

export const blizzardSwirl = defineShape({
  name: 'blizzard-swirl',
  about:
    'A perspective-flattened swirling snowdrift vortex ring whipping around the base of a tower, painted with c0, c1 and c2.',
  params: {
    /** Outer radius of the snowdrift swirl in quad uv units. */
    radius: 0.80,
    /** Inner eye radius in quad uv units. */
    inner: 0.22,
    /** Constant per-play phase offset, 0..1. */
    phase: 0,
    /** 0 for fast blizzard swirl, 1 for calm reduced motion. */
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float calmAmt = clamp(p_calm, 0.0, 1.0);
  float turns = calmAmt > 0.5 ? 1.0 : 2.0;
  float rot = 6.2831853 * (turns * U + p_phase);

  float rn = r / max(p_radius, 0.05);
  float w3 = 0.5 + 0.5 * cos(3.0 * (ang - rot) - 5.4 * rn);
  float w5 = 0.5 + 0.5 * cos(5.0 * (ang - rot) - 3.2 * rn + 1.2);
  float swirl = w3 * 0.62 + w5 * 0.38;

  float outer = p_radius * (0.82 + 0.18 * swirl);
  float dOuter = r - outer;
  float dInner = p_inner * (0.88 + 0.12 * w3) - r;
  float d = max(dOuter, dInner);

  float bandA = mix(fillw((0.48 - swirl) * 0.24, 0.22), smoothstep(0.24, 0.78, swirl), EDGE);
  float crestA = mix(fillw((0.68 - swirl) * 0.20, 0.16), pow(swirl, 2.1), EDGE);
  float innerGlow = 1.0 - smoothstep(p_inner * 0.8, p_radius * 0.56, r);
  vec3 col = mix(c1, c0, clamp(0.36 + 0.58 * bandA, 0.0, 1.0));
  col = mix(col, c2, clamp(crestA * 0.88 + innerGlow * 0.28, 0.0, 1.0));

  float body = fill(d);
  float aura = EDGE * 0.36 * halo(max(d, 0.0), 0.15);
  return vec4(inked(col, d), max(body, aura));
}`,
});
