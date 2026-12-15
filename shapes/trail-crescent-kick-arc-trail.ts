// Curved tatami chalk scuff and sweeping heel glint shapes for trail.crescent-kick-arc-trail.
import { defineShape } from '../core/define.ts';

/**
 * Curved chalk scuff band dragged by a sweeping heel across woven rice-straw tatami.
 * Draws the pressed woven straw track (c2), dry-brush chalk dust band (c0), and hot heel-edge
 * chalk crest (c1) using an exact circular-arc SDF that stays smooth up to full-turn sweeps.
 */
export const tatamiScuff = defineShape({
  name: 'trail-tatami-scuff',
  about: 'Curved chalk heel scuff across woven rice-straw tatami grain with progressive sweep and settling fade.',
  thin: 'bandW',
  params: {
    arcR: 0.74,
    bandW: 0.13,
    sweep: 2.6,
    head: 1.0,
    tail: 0.0,
    grain: 1.0,
    settle: 0.0,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float keep = clamp(1.0 - p_settle, 0.0, 1.0);
  float s0 = clamp(p_tail, 0.0, 1.0);
  float s1 = clamp(p_head, 0.0, 1.0);
  if (keep < 0.04 || s1 <= s0 + 0.008) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);

  // Active angular span: sweeps from +sweep/2 down to -sweep/2.
  float aStart = p_sweep * 0.5;
  float aEnd = -p_sweep * 0.5;
  float hiA = mix(aStart, aEnd, s0);
  float loA = mix(aStart, aEnd, s1);
  float midA = 0.5 * (hiA + loA);
  float halfA = max(0.015, 0.5 * abs(hiA - loA));

  // rot2(midA) maps angle +midA onto +x (GLSL column-major mat2(c,-s,s,c) rotates clockwise by midA).
  vec2 q = rot2(midA) * uv;
  float rawA = atan(q.y, q.x);
  float qa = abs(rawA);
  float r = length(q);

  // Exact Euclidean distance to the circular arc centerline.
  vec2 tip = vec2(cos(halfA), sin(halfA)) * p_arcR;
  float dArc = qa <= halfA ? abs(r - p_arcR) : length(vec2(q.x, abs(q.y)) - tip);

  // Normalised progress along the active sweep (0 at start/tail, 1 at sweeping heel tip).
  float arcS = clamp(0.5 - rawA / max(2.0 * halfA, 0.01), 0.0, 1.0);
  float taper = smoothstep(0.0, 0.16, arcS) * (1.0 - 0.28 * smoothstep(0.8, 1.0, arcS));

  // Woven rice-straw tatami rush texture: crisp parallel straw ribs crossed by periodic woven weft threads.
  float strawRib = 0.5 + 0.5 * sin(uv.y * 34.0 + SEED * 6.2831853);
  float weft = 0.5 + 0.5 * sin(uv.x * 14.0 - SEED * 3.1415926);
  float weave = mix(strawRib, strawRib * (0.62 + 0.38 * weft), 0.48);

  // Chalk scuff band narrows smoothly as it settles into the woven grain.
  float dryNoise = 0.86 + 0.14 * sin(arcS * 16.0 + SEED * 6.2831853) * cos(uv.y * 20.0);
  float chalkHalf = p_bandW * 0.5 * (0.3 + 0.7 * taper) * dryNoise * keep;
  float strawHalf = chalkHalf * (1.75 + 0.45 * p_grain) * (0.76 + 0.24 * weave);
  float crestHalf = chalkHalf * (0.38 + 0.16 * smoothstep(0.35, 1.0, arcS));

  // Woven straw grain catches the chalk along the edges of the scuff.
  float grainBite = 0.018 * p_grain * (weave - 0.5) * keep;
  float dStraw = dArc - strawHalf;
  float dChalk = dArc - max(chalkHalf + grainBite, 0.001);
  float dCrest = abs((r - p_arcR) - chalkHalf * 0.16) - crestHalf;
  dCrest = max(dCrest, dArc - chalkHalf);

  // Clean visibility cutoff on flat themes so settling bands vanish cleanly with zero stray pixels.
  float strawKeep = mix(step(1.1 * px, strawHalf), 1.0, soft);
  float chalkKeep = mix(step(1.1 * px, chalkHalf), 1.0, soft);
  float crestKeep = mix(step(1.1 * px, crestHalf), 1.0, soft);

  // Ribbed tatami straw track flanks the chalk line, showing the woven mat texture clearly.
  float strawRibCut = step(0.36, weave + 0.32 - 0.16 * p_grain);
  float strawMask = mix(strawRibCut, 0.52 + 0.48 * smoothstep(0.22, 0.78, weave), soft);
  float strawFill = fillw(dStraw, 0.3) * strawKeep * strawMask;
  float chalkFill = fillw(dChalk, 0.25) * chalkKeep;
  float crestFill = fillw(dCrest, 0.22) * crestKeep;

  float solid = max(max(strawFill, chalkFill), crestFill);

  // Soft warm lamplight glow lingering over the chalk dust on soft themes only.
  float edgeFade = 1.0 - smoothstep(0.80, 0.97, length(uv));
  float chalkHalo = halo(max(dChalk, 0.0), chalkHalf * 3.0 + 0.12) * (0.5 + 0.2 * p_grain) * keep;
  float bloom = soft * p_bloom * edgeFade * chalkHalo;

  float cover = max(solid, bloom);
  if (cover < 0.002) return vec4(0.0);

  // Colouring: c2 woven tatami straw track, c0 pale chalk band, c1 bright heel-edge crest.
  vec3 strawCol = mix(c2, c0, 0.26 * weave);
  vec3 chalkCol = mix(c0, c1, 0.3 * weave * p_grain + 0.22 * arcS);
  vec3 crestCol = mix(c0, c1, 0.78);

  vec3 solidRgb = strawCol;
  solidRgb = mix(solidRgb, chalkCol, chalkFill);
  solidRgb = mix(solidRgb, crestCol, crestFill);

  float dOuter = min(dStraw, dChalk);
  float inkScale = max(1.0, 0.075 / max(chalkHalf * 2.0, 0.002));
  solidRgb = inked(solidRgb, dOuter * inkScale);

  vec3 bloomRgb = mix(c0, c1, 0.42);
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Compact directional heel-contact lamplight glint that rides the sweeping heel along the arc.
 * c0: accent flare rays, c1: hot core spark, c2: primary rim glow.
 */
export const heelGlint = defineShape({
  name: 'trail-heel-glint',
  about: 'Directional star-like scuff glint riding the heel tip along the crescent sweep.',
  thin: 'width',
  params: {
    width: 0.2,
    stretch: 0.88,
    bloom: 1.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_width, 0.0);
  if (w < 0.02) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float soft = smoothstep(0.15, 0.35, EDGE);

  // Sleek directional scuff streak elongated along heel travel (+x) with a fine transverse spark.
  vec2 p = abs(uv);
  float dLong = length(vec2(p.x / max(p_stretch, 0.1), p.y / max(w * 0.42, 0.015))) - 1.0;
  float dCross = length(vec2(p.x / max(w * 0.42, 0.015), p.y / max(p_stretch * 0.42, 0.08))) - 1.0;
  float dStar = min(dLong * w * 0.42, dCross * w * 0.42);
  float dCore = length(uv) - w * 0.38;

  float keepStar = mix(step(1.0 * px, w * 0.32), 1.0, soft);
  float starFill = fillw(dStar, 0.3) * keepStar;
  float coreFill = fillw(dCore, 0.28) * keepStar;
  float solid = max(starFill, coreFill);

  float edgeFade = 1.0 - smoothstep(0.72, 0.96, length(uv));
  float bloom = soft * p_bloom * edgeFade * halo(max(min(dStar, dCore), 0.0), 0.28) * 0.65;

  float cover = max(solid, bloom);
  if (cover < 0.002) return vec4(0.0);

  vec3 solidRgb = mix(c2, c0, 0.68);
  solidRgb = mix(solidRgb, c1, coreFill * 0.85);
  solidRgb = inked(solidRgb, min(dStar, dCore) * max(1.0, 0.09 / max(w, 0.01)));

  vec3 bloomRgb = mix(c0, c1, 0.45);
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 0.001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
