// Shapes for ambient.harness-saddle-stitching:
// - leatherStrap: a strip of vegetable-tanned leather with bold bevelled edge trim, scribed chalk stitch channel
//   and an evenly growing row of 4..8 four-sided diamond awl holes, each with a tiny dark rim and pale sheen.
// - harnessAwl: a craftsman's four-sided diamond awl with turned wood handle, brass ferrule/bolster and faceted steel blade.
import { defineShape } from '../core/define.ts';

/**
 * Strip of vegetable-tanned leather with a scribed guide line and a growing row of 4..8 diamond awl holes.
 * Uses ASPECT-corrected coordinates and keeps geometry padded inside uv [-0.78, +0.78] so halos never clip.
 * Loop runs fixed 8 steps (exact cap) with branchless `live` gating to preserve screen-space derivatives.
 * c0 is tanned leather body & dark hole rims (secondary), c1 is scribed chalk channel & fresh hole sheen (primary),
 * c2 is bevelled edge piping, bolster end-caps & guide border (accent).
 */
export const leatherStrap = defineShape({
  name: 'ambient-harness-saddle-stitching-strap',
  about: 'A strip of vegetable-tanned leather with bevelled edge trim, a scribed line and a growing row of four-sided awl holes.',
  thin: '',
  params: {
    rowX: 0.68, strapH: 0.44, holes: 6, holeR: 0.095,
    doneCount: 0.0, open: 1.0,
  },
  glsl: `float sBoxL(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.5);
  vec2 p = vec2(uv.x * asp, uv.y);
  float halfL = (p_rowX + 0.12) * asp * smoothstep(0.0, 0.28, op);
  float halfH = max(p_strapH * op, PIXEL * 1.4);
  float cornerR = min(halfH * 0.42, 0.16);

  // Main beveled vegetable-tanned leather strap.
  float dStrap = sBoxL(p, vec2(halfL, halfH), cornerR);
  float cov = fillw(dStrap, 0.24);
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.34 * halo(max(dStrap, 0.0), 0.12) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  // Organic leather hide grain + bold contrasting edge bevel border & creased stitching channel!
  float distIn = max(-dStrap, 0.0);
  float grain1 = vnoise(p * 13.0 + vec2(SEED * 23.0, 4.0));
  float grain2 = vnoise(p * 28.0 - vec2(7.0, SEED * 19.0));
  float grain = grain1 * 0.65 + grain2 * 0.35;
  float edgeBand = 1.0 - smoothstep(halfH * 0.16, halfH * 0.26, distIn);
  edgeBand = mix(edgeBand, step(0.45, edgeBand), hard * 0.85);
  float crease = 1.0 - smoothstep(0.008, 0.028, abs(distIn - halfH * 0.32));

  vec3 hideCol = mix(c0 * 0.78, c0 * 1.08, 0.4 + 0.44 * grain);
  // Distinct skived & burnished edge binding in c2 (accent) so all 3 colours read boldly on the strap itself.
  hideCol = mix(hideCol, mix(c2, c0 * 0.72, 0.28), edgeBand * 0.86);
  hideCol = mix(hideCol, c2, 0.68 * crease);

  // Broad luminous scribed chalk groove running horizontally down the centre of the strap in c1 (primary).
  float rowSpan = p_rowX * asp * 0.88;
  float inRow = step(abs(p.x), rowSpan + 0.08);
  float scribeW = max(0.042 * op, PIXEL * 1.25);
  float scribeMask = (1.0 - smoothstep(scribeW * 0.35, scribeW, abs(p.y))) * inRow;
  float scribeGlow = (1.0 - smoothstep(scribeW, scribeW * 3.0, abs(p.y))) * inRow;
  hideCol = mix(hideCol, c1, clamp(0.84 * scribeMask + 0.28 * scribeGlow, 0.0, 1.0));

  // Evenly spaced growing row of 4..8 four-sided diamond awl holes along the scribed line!
  float count = clamp(floor(p_holes + 0.5), 4.0, 8.0);
  float stepX = (2.0 * rowSpan) / max(count - 1.0, 1.0);
  float baseR = max(p_holeR * op, PIXEL * 1.45);

  float holeDark = 0.0;
  float rimRing = 0.0;
  float freshGlow = 0.0;
  float settleHalo = 0.0;

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float live = fi < count ? 1.0 : 0.0;
    float prog = clamp(p_doneCount - fi, 0.0, 1.0);
    float openH = live * smoothstep(0.0, 0.35, prog);
    float fresh = live * smoothstep(0.0, 0.18, prog) * (1.0 - smoothstep(0.32, 1.0, prog));

    float hx = -rowSpan + fi * stepX;
    vec2 hp = p - vec2(hx, 0.0);
    // Four-sided awl diamond cut tilted ~28 deg like a saddlery diamond awl.
    vec2 rp = rot2(0.48) * hp;
    float dDia = (abs(rp.x) * 0.8 + abs(rp.y) * 1.22) - baseR * openH;
    float dRim = abs(dDia) - max(baseR * 0.44, PIXEL * 1.15);

    float hCov = fillw(dDia, 0.2) * step(0.05, openH);
    float rCov = fillw(dRim, 0.22) * step(0.05, openH);
    float gCov = (1.0 - smoothstep(baseR * 0.55, baseR * 2.4, length(hp))) * fresh;
    float sCov = (1.0 - smoothstep(baseR * 0.85, baseR * 1.9, length(hp))) * openH * 0.52;

    holeDark = max(holeDark, hCov);
    rimRing = max(rimRing, rCov * (1.0 - hCov));
    freshGlow = max(freshGlow, gCov);
    settleHalo = max(settleHalo, sCov);
  }

  // Pale raised grain sheen around opened holes (c1), tiny dark rim (c0 * 0.26), deep pierced hole core!
  vec3 col = mix(hideCol, c1, clamp(freshGlow * 0.92 + settleHalo * 0.65, 0.0, 1.0));
  col = mix(col, c0 * 0.26, rimRing * 0.9);
  col = mix(col, mix(c0 * 0.12, c2 * 0.28, 0.3), holeDark * 0.96);
  col = mix(col, c1, rimRing * 0.38 * (1.0 - hard * 0.35));

  float inkScale = max(1.0, 0.095 / max(halfH, 0.025));
  vec3 bodyRgb = inked(col, dStrap * inkScale);
  vec3 outRgb = mix(c1, c2, 0.5);
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * A craftsman's four-sided diamond saddlery awl: turned pear-shaped wooden handle (c0 = secondary),
 * burnished brass ferrule collar & pommel ring (c1 = accent), and tapered four-sided diamond steel blade (c2 = core).
 * Tip of the blade sits cleanly at uv = (0, -0.74).
 */
export const harnessAwl = defineShape({
  name: 'ambient-harness-saddle-stitching-awl',
  about: 'A four-sided saddlery awl with a turned wooden handle, brass ferrule and tapered faceted steel blade.',
  thin: '',
  params: { open: 1.0, glint: 0.0 },
  glsl: `float sBoxW(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.025) return vec4(c0, 0.0);

  float asp = max(ASPECT, 0.35);
  float sc = smoothstep(0.0, 0.32, op);
  // Scale uniformly toward the handle centre during entry/exit so pixel art never leaves a thin vertical toothpick.
  vec2 p = vec2(uv.x * asp, uv.y) / max(sc, 0.05);
  float scW = 1.0;

  // 1. Tapered four-sided diamond steel blade from tip (y = -0.74) up to brass ferrule (y = -0.06).
  float tipY = -0.74;
  float bladeTop = -0.06;
  float bt = clamp((p.y - tipY) / max(bladeTop - tipY, 0.05), 0.0, 1.0);
  float bladeW = mix(0.014, 0.098, pow(bt, 0.72)) * scW;
  float dBlade = max(abs(p.x) - bladeW, max(tipY - p.y, p.y - bladeTop));

  // 2. Bold turned brass ferrule collar gripping the blade base (y = -0.09 .. +0.13).
  float ferHW = 0.132 * scW;
  float dFerrule = sBoxW(p - vec2(0.0, 0.02), vec2(ferHW, 0.112 * scW), 0.022);

  // 3. Turned pear-shaped wooden saddler's handle (y = +0.11 .. +0.74).
  float hBot = 0.11;
  float hTop = 0.74;
  float ht = clamp((p.y - hBot) / max(hTop - hBot, 0.05), 0.0, 1.0);
  float swell = sin(ht * 3.14159) * 0.14 + ht * 0.065;
  float handleW = (0.102 + swell) * scW;
  float dHandle = max(abs(p.x) - handleW, max(hBot - p.y, p.y - hTop));
  float capR = 0.185 * scW;
  float dPalm = length(p - vec2(0.0, hTop - capR * 0.55)) - capR;
  dHandle = min(dHandle, dPalm);

  float dAll = min(dBlade, min(dFerrule, dHandle)) * sc;
  float cov = fillw(dAll, 0.22);
  float edgeFade = 1.0 - smoothstep(0.84, 0.96, max(abs(uv.x), abs(uv.y)));
  float gl = EDGE * 0.36 * halo(max(dAll, 0.0), 0.11) * edgeFade;
  float a = max(cov, gl);
  if (a < 0.004) return vec4(c0, 0.0);

  float onBlade = step(dBlade, min(dFerrule, dHandle) + 0.002);
  float onFerrule = step(dFerrule, min(dBlade, dHandle) + 0.002) * (1.0 - onBlade);

  // Turned wooden handle with warm brass pommel band and wood grain rings.
  float hCyl = 0.55 + 0.45 * cos(clamp(p.x / max(handleW, 0.02), -1.0, 1.0) * 1.45);
  float woodGrain = sin((p.y * 22.0 + abs(p.x) * 18.0)) * 0.5 + 0.5;
  float pommelBand = 1.0 - smoothstep(0.02, 0.055, abs(p.y - 0.56));
  vec3 woodCol = mix(c0 * 0.65, c0 * 1.06, 0.48 + 0.36 * hCyl + 0.16 * woodGrain);
  woodCol = mix(woodCol, c1, 0.72 * pommelBand + 0.16 * (1.0 - smoothstep(0.0, 0.06, abs(p.x + handleW * 0.38))));

  // Burnished brass ferrule with bright vertical specular glint.
  float fSpec = 1.0 - smoothstep(0.0, ferHW * 0.55, abs(p.x + ferHW * 0.28));
  vec3 brassCol = mix(c1 * 0.8, c1 * 1.08, 0.5 + 0.5 * fSpec);
  brassCol = mix(brassCol, c2, 0.48 * fSpec);

  // Four-sided diamond steel blade: crisp central facet ridge dividing bright left facet from shaded right facet!
  float sideFace = smoothstep(-0.015, 0.015, p.x);
  float ridge = 1.0 - smoothstep(0.0, 0.024, abs(p.x));
  vec3 steelCol = mix(c2, mix(c1, c2, 0.45), sideFace * 0.72);
  steelCol = mix(steelCol, c2, clamp(ridge * 0.88 + clamp(p_glint, 0.0, 1.0) * 0.55, 0.0, 1.0));

  vec3 col = mix(woodCol, brassCol, onFerrule);
  col = mix(col, steelCol, onBlade);

  float inkScale = max(1.0, 0.09 / max(ferHW, 0.02));
  vec3 bodyRgb = inked(col, dAll * inkScale);
  vec3 outRgb = mix(c1, c2, 0.55);
  vec3 rgb = mix(outRgb, bodyRgb, clamp(cov / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
