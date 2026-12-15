// Candle Smoke Cut Break shape:
// - candleWick: a tall sculpted fantasy tallow taper candle in a bone chamberstick saucer with finger-loop handle,
//   wrapped in glowing hex wax-veins and burning with a layered teardrop flame that shrinks down to a glowing ember bead:
//   c0 flame outer mantle, ember glow & glowing tallow veins; c1 tallow taper wax & bone chamberstick; c2 flame heart & dish rim.
import { defineShape } from '../core/define.ts';

const CANDLE_GLSL = `
float candleBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float candleSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float flameH = clamp(p_flame, 0.0, 1.85);
  float ember = clamp(p_ember, 0.0, 1.85);
  float scale = clamp(p_scale, 0.0, 1.2);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  if (scale < mix(0.05, 0.24, S)) {
    return vec4(0.0);
  }

  vec2 p = uv / max(scale, 0.05);

  // 1) Flared bone-white chamberstick saucer, socket collar, and curved right-side finger-loop handle.
  float dSaucer = candleBox(p - vec2(0.0, -0.58), vec2(0.49, 0.082), 0.058);
  float dSocket = candleBox(p - vec2(0.0, -0.46), vec2(0.25, 0.09), 0.048);
  float dHandle = abs(length((p - vec2(0.50, -0.47)) * vec2(1.05, 1.15)) - 0.13) - 0.036;
  float dDish = min(candleSmin(dSaucer, dSocket, 0.05), dHandle);

  // 2) Tall sculpted tallow candle column with melted top rim and hanging wax drips.
  float taper = clamp((p.y + 0.45) / 0.50, 0.0, 1.0);
  float halfW = mix(0.195, 0.162, taper);
  float meltDip = 0.028 * (1.0 - smoothstep(0.0, 0.15, abs(p.x)));
  float dColumn = candleBox(p - vec2(0.0, -0.20 - meltDip * 0.4), vec2(halfW, 0.265), 0.05);
  float dDripL = candleBox(p - vec2(-0.152, -0.06), vec2(0.042, 0.135), 0.036);
  float dDripR = candleBox(p - vec2(0.148, -0.02), vec2(0.038, 0.085), 0.032);
  float dWax = candleSmin(dColumn, min(dDripL, dDripR), 0.036);

  // 3) Thin charred wick rising cleanly out of the wax melt well.
  vec2 wp = p - vec2(0.012 * sin(p_phase * 6.2831853 + p.y * 8.0), 0.09);
  float dWick = candleBox(wp, vec2(0.026, 0.072), 0.018);

  // 4) Layered teardrop candle flame above the wick (shrinks cleanly to 0 when snuffed).
  float dFlame = 10.0;
  float dFlameCore = 10.0;
  float hasFlame = step(0.04, flameH);
  if (hasFlame > 0.5) {
    float fh = 0.305 * flameH;
    float fw = 0.165 * (0.65 + 0.35 * flameH);
    vec2 fp = p - vec2(0.0, 0.13 + fh * 0.72);
    float tipT = clamp((fp.y + fh) / max(fh * 2.0, 0.05), 0.0, 1.0);
    fp.x -= 0.036 * sin(p_phase * 6.2831853 + tipT * 3.8) * tipT * tipT;
    float pinch = mix(0.84, 2.35, tipT * tipT);
    vec2 qf = vec2(fp.x * pinch / max(fw, 0.02), fp.y / max(fh, 0.02));
    dFlame = (length(qf) - 1.0) * min(fw, fh);

    vec2 qc = vec2(fp.x * mix(0.95, 2.1, tipT * tipT) / max(fw * 0.56, 0.015), (fp.y + fh * 0.16) / max(fh * 0.56, 0.015));
    dFlameCore = (length(qc) - 1.0) * min(fw * 0.56, fh * 0.56);
  }

  // 5) Glowing wick ember bead pulsing right at the charred wick tip after snuff.
  float emberR = (0.056 + 0.050 * ember) * step(0.04, ember);
  float dEmber = emberR > 0.005 ? (length(p - vec2(0.0, 0.145)) - emberR) : 10.0;

  // Combine solid body + flame + ember silhouette.
  float dBody = min(min(dDish, dWax), dWick);
  float dAll = min(dBody, min(dFlame, dEmber));
  float dScaled = dAll * scale;
  float on = step(mix(0.01, 1.5 * px, S), 0.25 * scale);
  float fillCov = fillw(dScaled, 0.22) * on;

  // Soft warm candlelight & ember halo on soft themes only, tapered cleanly before quad edge.
  float edgeFade = 1.0 - smoothstep(0.82, 1.0, length(uv));
  float lightSrc = min(dFlame, dEmber);
  float glowStrength = max(flameH * 0.58, ember * 0.46);
  float bloom = (1.0 - S) * EDGE * clamp(glowStrength, 0.0, 0.74) * halo(max(lightSrc * scale, 0.0), 0.16) * edgeFade * on;
  float cov = max(fillCov, bloom);

  // ---- Colouring each part by theme role (c0 primary, c1 secondary, c2 accent) ----
  float cylShade = 0.78 + 0.24 * (1.0 - clamp(abs(p.x) / 0.21, 0.0, 1.0));
  float topSpill = exp(-pow(length((p - vec2(0.0, 0.06)) * vec2(2.0, 1.6)), 2.0)) * clamp(flameH * 0.55 + ember * 0.42, 0.0, 0.8);
  // Subtle spiral curse-wax veins etched along the tallow taper, lit in c0 while active and fading softly after snuff.
  float veinWave = abs(sin((p.y * 13.0 + p.x * 9.0) + p_phase * 3.14));
  float veinMask = (1.0 - smoothstep(0.0, 0.22, veinWave)) * step(-0.40, p.y) * step(p.y, 0.02);
  float veinGlow = clamp(0.42 + 0.45 * clamp(flameH * 0.5 + ember * 0.5, 0.0, 1.0), 0.0, 0.9);
  vec3 waxCol = mix(c1 * mix(cylShade, 0.92, S * 0.6), c0 * 1.06, clamp(topSpill * 0.62 + veinMask * veinGlow * 0.55, 0.0, 0.88));

  // Bone-white chamberstick saucer with crisp c2 accent rim & warm c0 collar ring.
  float dishRim = (1.0 - smoothstep(0.0, 0.036, abs(p.y + 0.53))) * step(abs(p.x), 0.47);
  float socketBand = (1.0 - smoothstep(0.0, 0.032, abs(p.y + 0.43))) * step(abs(p.x), 0.24);
  vec3 dishCol = mix(c1 * (0.76 + 0.18 * (1.0 - abs(p.x) / 0.52)), c2 * 0.96, dishRim * 0.82);
  dishCol = mix(dishCol, c0 * 0.92, socketBand * 0.58);

  // Darkened charred wick stem.
  vec3 wickCol = c1 * 0.26;

  vec3 bodyCol = waxCol;
  float isDish = mix(1.0 - smoothstep(-0.02, 0.02, dDish - dWax), step(dDish, dWax), S);
  bodyCol = mix(bodyCol, dishCol, isDish);
  float isWick = mix(1.0 - smoothstep(-0.012, 0.012, dWick - min(dWax, dDish)), step(dWick, min(dWax, dDish)), S);
  bodyCol = mix(bodyCol, wickCol, isWick);

  // Layered teardrop flame: vibrant c0 outer mantle with bright c2 teardrop inner heart.
  float flameMask = hasFlame * mix(fillw(dFlame * scale, 0.18), step(dFlame, 0.0), S);
  float coreMask = hasFlame * mix(fillw(dFlameCore * scale, 0.18), step(dFlameCore, 0.0), S);
  vec3 flameCol = mix(c0 * 1.08, c2 * 1.15, coreMask);

  // Glowing wick ember bead: bright c0 outer ember with hot c2 core.
  float emberMask = step(0.005, emberR) * mix(fillw(dEmber * scale, 0.16), step(dEmber, 0.0), S);
  float emberInner = step(0.005, emberR) * (1.0 - smoothstep(0.0, max(emberR * 0.62, 0.01), length(p - vec2(0.0, 0.145))));
  vec3 emberCol = mix(c0 * 1.12, c2 * 1.2, emberInner);

  vec3 col = bodyCol;
  col = mix(col, flameCol, clamp(flameMask, 0.0, 1.0));
  col = mix(col, emberCol, clamp(emberMask * (1.0 - flameMask * 0.5), 0.0, 1.0));

  vec3 haloCol = mix(c0, c2, 0.35);
  vec3 rgb = mix(haloCol, inked(col, dScaled), clamp(fillCov / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}
`;

/** Tall sculpted tallow taper candle in a bone chamberstick saucer whose flame pinches down to a glowing ember bead. */
export const candleWick = defineShape({
  name: 'candle-wick',
  about:
    'A tallow taper candle in a handled saucer dish with subtle wax veins and a layered flame shrinking to a glowing wick ember bead: c0 flame & veins, c1 wax & dish, c2 flame heart & rim.',
  params: {
    flame: 1,
    ember: 0,
    scale: 1,
    solid: 0,
    phase: 0,
  },
  glsl: CANDLE_GLSL,
});
