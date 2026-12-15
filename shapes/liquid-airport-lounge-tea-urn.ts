// Shapes for liquid.airport-lounge-tea-urn: curved brass urn tap, glossy pouring hot water stream, and porcelain lounge teacup.
import { defineShape } from '../core/define.ts';

/**
 * A curved brass lounge urn tap spout with a hinged top lever handle that tilts open during the pour.
 * c0 = accent brass barrel, c1 = secondary deeper metallic shadow, c2 = core specular gleam.
 */
export const urnTap = defineShape({
  name: 'urn-tap',
  about: 'A curved brass lounge urn tap with a tilting lever handle: c0 brass, c1 metallic underside, c2 specular gleam.',
  params: {
    open: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Horizontal brass collar & main barrel extending from left (-0.75) to spout bend (+0.28).
  float dCollar = max(abs(uv.x + 0.66) - 0.13, abs(uv.y - 0.04) - 0.34);
  float dBarrel = max(abs(uv.x + 0.16) - 0.44, abs(uv.y - 0.04) - 0.17);
  // Downward-curved spout nozzle at right (+0.28, -0.18).
  float dNozzle = max(abs(uv.x - 0.24) - 0.13, abs(uv.y + 0.16) - 0.3);
  float dLip = max(abs(uv.x - 0.24) - 0.17, abs(uv.y + 0.44) - 0.06);

  // Hinged top tap lever handle pivots upward as p_open goes 0 -> 1.
  float ang = mix(-0.12, 0.62, clamp(p_open, 0.0, 1.0));
  vec2 piv = rot2(-ang) * (uv - vec2(0.06, 0.24));
  float dStem = max(abs(uv.x - 0.06) - 0.08, abs(uv.y - 0.24) - 0.12);
  float dLever = max(abs(piv.x + 0.18) - 0.32, abs(piv.y - 0.14) - 0.085);
  float dKnob = length(piv - vec2(-0.5, 0.14)) - 0.12;

  float dTap = min(min(min(dCollar, dBarrel), min(dNozzle, dLip)), min(dStem, min(dLever, dKnob)));
  float body = fillw(dTap, 0.18);

  // Metallic cylinder shading: warm brass c0 top, deeper c1 underside, crisp c2 top-edge highlight.
  float shadeY = smoothstep(-0.32, 0.26, uv.y);
  float gleam = smoothstep(0.08, 0.18, uv.y) * (1.0 - smoothstep(0.18, 0.34, uv.y));
  vec3 brass = mix(c1 * 0.78, c0, mix(shadeY, step(0.42, shadeY), S));
  brass = mix(brass, c2, clamp(mix(gleam * 0.82, step(0.45, gleam) * 0.85, S), 0.0, 1.0));

  float edgeGlow = (1.0 - S) * EDGE * 0.32 * halo(max(dTap, 0.0), 0.12) * (1.0 - smoothstep(0.85, 1.0, max(abs(uv.x), abs(uv.y))));
  float aSoft = clamp(max(body, edgeGlow), 0.0, 1.0);
  float aFlat = body * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c0, brass, clamp(body / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(brass, dTap), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A slender, rippling stream of hot water/tea falling from top (+0.9) to bottom (-0.9) of its quad,
 * with animated leading head drop and trailing detach tail so it pours cleanly with zero pop.
 * c0 = primary liquid body, c1 = core bright specular highlight, c2 = secondary deeper fluid edge.
 */
export const pourStream = defineShape({
  name: 'pour-stream',
  about: 'A slender glossy hot-water stream pouring vertically from top to bottom: c0 liquid, c1 highlight, c2 edge.',
  params: {
    width: 0.16,
    head: 1,
    tail: 0,
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Vertical progress t runs 0 at spout top (uv.y = +0.76) to 1 at cup surface (uv.y = -0.76), leaving generous glow margin.
  float t = clamp((0.76 - uv.y) / 1.52, 0.0, 1.0);
  float topY = mix(0.76, -0.76, clamp(p_tail, 0.0, 1.0));
  float botY = mix(0.76, -0.76, clamp(p_head, 0.0, 1.0));
  float span = max(topY - botY, 0.0);

  // Subtle flowing liquid shimmer ripples sliding downward along the stream.
  float rip = sin(t * 14.0 - U * 18.85) * 0.014;
  float taper = mix(1.08, 0.78, t) * (1.0 + 0.14 * sin(t * 10.0 - U * 12.56));
  float w = max(p_width * taper, 0.9 * PIXEL * S);
  float on = step(0.03, span) * step(max(0.015, 0.75 * px), p_width);

  float dx = abs(uv.x - rip) - w;
  float dy = max(uv.y - topY, botY - uv.y);
  float d = max(dx, dy);

  float body = fillw(d, max(w * 1.6, 0.08)) * on;
  float spec = 1.0 - smoothstep(0.0, max(w * 0.52, 0.01), abs(uv.x - rip + w * 0.22));
  vec3 col = mix(c2 * 0.82, c0, 0.65 + 0.35 * (1.0 - clamp(abs(uv.x - rip) / max(w, 1e-4), 0.0, 1.0)));
  col = mix(col, c1, clamp(mix(spec * 0.85, step(0.45, spec) * 0.85, S), 0.0, 1.0));

  float quadFade = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float edgeGlow = (1.0 - S) * EDGE * 0.45 * halo(max(d, 0.0), w * 1.6 + 0.035) * on * quadFade;
  float aSoft = clamp(max(body * 0.94, edgeGlow), 0.0, 1.0);
  float aFlat = body;

  vec3 softRgb = mix(c0, col, clamp(body / max(aSoft, 1e-4), 0.0, 1.0));
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  vec3 outRgb = mix(softRgb, inked(col, inkD), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * A classic airport-lounge porcelain teacup and saucer seen from a slight elevated angle,
 * with a glowing liquid tea ellipse at the rim that fills and ripples as hot water pours in.
 * c0 = secondary porcelain cup & saucer body, c1 = primary hot tea liquid, c2 = accent gilded rim & handle.
 */
export const teaCup = defineShape({
  name: 'tea-cup',
  about: 'A lounge teacup and saucer with filling hot tea inside: c0 porcelain body, c1 hot tea liquid, c2 gilt rim & handle.',
  params: {
    fillLevel: 0.6,
    ripple: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Saucer ellipse sitting under the cup base.
  vec2 sRel = (uv - vec2(0.0, -0.44)) / vec2(0.76, 0.18);
  float dSaucer = (length(sRel) - 1.0) * 0.18;

  // Tapered porcelain cup body from rim (y = +0.26) down to foot (y = -0.42).
  float cupT = clamp((uv.y + 0.42) / 0.68, 0.0, 1.0);
  float cupHalfW = mix(0.32, 0.52, pow(cupT, 0.65));
  float dCupBody = max(abs(uv.x) - cupHalfW, max(uv.y - 0.26, -0.42 - uv.y));

  // Curved right-hand teacup ear handle.
  vec2 hRel = (uv - vec2(0.49, -0.06)) / vec2(0.24, 0.22);
  float dHandle = abs(length(hRel) - 0.82) * 0.2 - 0.055;
  dHandle = max(dHandle, -uv.x + 0.34);

  // Top elliptical opening & rising hot tea liquid surface inside the rim.
  vec2 rimRel = (uv - vec2(0.0, 0.26)) / vec2(0.52, 0.145);
  float dRimOuter = (length(rimRel) - 1.0) * 0.145;
  float dRimInner = (length(rimRel) - 0.84) * 0.145;

  float fillScale = mix(0.45, 0.82, clamp(p_fillLevel, 0.0, 1.0));
  vec2 teaRel = (uv - vec2(0.0, 0.245)) / vec2(0.52 * fillScale, 0.145 * fillScale);
  float dTea = (length(teaRel) - 1.0) * 0.12;

  float covSaucer = fillw(dSaucer, 0.14);
  float covCup = fillw(dCupBody, 0.14);
  float covHandle = fillw(dHandle, 0.1);
  float covRim = fillw(dRimOuter, 0.12);
  float covInner = fillw(dRimInner, 0.1);
  float covTea = fillw(dTea, 0.1);

  // Sculpted two-tone porcelain shading with gilded c2 rim & handle stripe.
  float cupShade = smoothstep(-0.48, 0.38, -uv.x);
  vec3 porcCol = mix(c0 * 0.72, c0, mix(0.35 + 0.65 * cupShade, step(0.42, cupShade) * 0.6 + 0.4, S));
  vec3 saucerCol = mix(c0 * 0.65, mix(c0, c2, 0.32), smoothstep(-0.6, 0.5, -uv.x));
  float giltBand = smoothstep(0.14, 0.2, uv.y) * (1.0 - smoothstep(0.2, 0.26, uv.y));
  vec3 cupSurf = mix(porcCol, c2, clamp(giltBand * 0.85, 0.0, 1.0));

  // Steaming hot tea liquid surface with subtle bright concentric ripple wave.
  float rWave = 0.5 + 0.5 * sin(length(teaRel) * 9.0 - U * 12.56);
  vec3 teaCol = mix(c1 * 0.78, mix(c1, c2, 0.45), rWave * clamp(p_ripple * 0.65, 0.0, 1.0));
  vec3 rimSurf = mix(c2, mix(c0 * 0.6, teaCol, covTea), covInner);

  // Composite saucer -> handle -> cup body -> top rim & tea surface.
  float tot = max(max(covSaucer, covHandle), max(covCup, covRim));
  vec3 col = saucerCol;
  col = mix(col, mix(c0, c2, 0.65), covHandle * (1.0 - covCup));
  col = mix(col, cupSurf, covCup);
  col = mix(col, rimSurf, covRim);

  float dAll = min(min(dSaucer, dHandle), min(dCupBody, dRimOuter));
  float edgeGlow = (1.0 - S) * EDGE * 0.32 * halo(max(dAll, 0.0), 0.11) * (1.0 - smoothstep(0.86, 1.0, max(abs(uv.x), abs(uv.y))));
  float aSoft = clamp(max(tot * 0.96, edgeGlow), 0.0, 1.0);
  float aFlat = tot * step(2.0 * px, 0.4);

  vec3 softRgb = mix(c1, col, clamp(tot / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softRgb, inked(col, dAll), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
