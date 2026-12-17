// Dimming flower blossom shape: a bold cupped multi-petal flower head anchored at its calyx base,
// pointing along +y, with a luminous inner heart that visibly dims and curls shut as p_open and p_glow fall.
// Painted with c0 (main petals), c1 (inner accent petals & calyx), c2 (luminous stamen heart).
import { defineShape } from '../core/define.ts';

export const dimmingFlower = defineShape({
  name: 'dimming-flower',
  about:
    'A bold side-cupped multi-petal blossom anchored at its calyx along +y: c0 petals, c1 accent petals and calyx, ' +
    'c2 luminous heart. Lower p_open and p_glow to wilt and dim cleanly; lower p_scale to 0 to vanish without ghosts.',
  params: {
    /** Petal unfurl 0..1: 1 is a wide-open flower crown, 0.25 is a drooping closed tulip/bell bud. */
    open: 1,
    /** Inner luminosity 0..1: 1 is a radiant glowing blossom, 0 is a dimmed, dusky wilted flower. */
    glow: 1,
    /** Number of petals in the blossom crown (3..7); rounded to a whole number. */
    petals: 5,
    /** Overall silhouette scale 0..1: drive to 0 for a clean ghost-free exit in flat themes. */
    scale: 1,
    /** Outer soft glow strength on glowing themes (0..1.2). */
    bloom: 0.9,
  },
  glsl: `float flowerEllipse(vec2 p, vec2 r) {
  vec2 q = p / max(r, vec2(0.005));
  float k0 = length(q);
  float k1 = length(p / max(r * r, vec2(0.0001)));
  return k0 * (k0 - 1.0) / max(k1, 0.0001);
}
vec4 flowerOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.15);
  if (sc <= 0.025) return vec4(0.0);

  vec2 p = uv / max(sc, 0.025);
  float open = clamp(p_open, 0.16, 1.1);
  float lum = clamp(p_glow, 0.0, 1.1);
  float nPetals = clamp(floor(p_petals + 0.5), 3.0, 7.0);

  // Calyx base sits near (0, -0.46) so a bold flower crown fills the quad cleanly.
  vec2 base = vec2(0.0, -0.46);
  vec2 rel = p - base;

  // Fan of plump petals radiating from the calyx, curling inward into a drooping bell as open falls.
  float spread = mix(0.28, 1.28, open);
  float pLen = mix(0.50, 0.62, open);
  float pWid = mix(0.16, 0.23, open) * clamp(5.0 / nPetals, 0.74, 1.24);
  float dOuter = 10.0;
  float dAccent = 10.0;
  for (int i = 0; i < 7; i += 1) {
    float fi = float(i);
    if (fi < nPetals) {
      float t = (nPetals <= 1.0) ? 0.0 : (fi / (nPetals - 1.0)) * 2.0 - 1.0;
      float ang = t * spread;
      vec2 q = rot2(-ang) * rel;
      float centerBoost = 1.0 + 0.15 * (1.0 - abs(t));
      float dOne = flowerEllipse(q - vec2(0.0, pLen * 0.68 * centerBoost), vec2(pWid, pLen * 0.56 * centerBoost));
      float odd = mod(fi, 2.0);
      if (odd < 0.5) {
        dOuter = min(dOuter, dOne);
      } else {
        dAccent = min(dAccent, dOne);
      }
    }
  }

  // Calyx cup and twin sepals clasping the base of the petals.
  float dCup = flowerEllipse(rel - vec2(0.0, 0.04), vec2(0.22, 0.16));
  vec2 sL = rot2(0.62) * (rel - vec2(-0.16, 0.08));
  vec2 sR = rot2(-0.62) * (rel - vec2(0.16, 0.08));
  float dSepals = min(dCup, min(flowerEllipse(sL, vec2(0.18, 0.072)), flowerEllipse(sR, vec2(0.18, 0.072))));

  // Luminous stamen orb nested inside the petal crown; shrinks cleanly away as lum falls.
  vec2 heartPos = base + vec2(0.0, mix(0.36, 0.52, open));
  float heartR = mix(0.04, 0.27, lum) * mix(0.72, 1.0, open);
  float dHeart = length(p - heartPos) - heartR;

  // Dimming drops petal luminance cleanly while keeping the silhouette crisp and legible on dark & light.
  float shade = mix(0.64, 1.0, lum);
  float dAll = min(min(dOuter, dAccent), min(dSepals, dHeart));
  float edgeFade = 1.0 - smoothstep(0.82, 0.98, max(abs(uv.x), abs(uv.y)));

  // Soft outer blossom glow on glowing themes, fading out smoothly as lum drops.
  vec4 outCol = vec4(
    mix(c1, c2, 0.50 * lum),
    EDGE * 0.62 * p_bloom * lum * halo(max(dAll, 0.0), 0.24) * edgeFade * clamp(sc * 1.4, 0.0, 1.0)
  );

  // Layer 1: alternating inner/accent petals (c1).
  float accA = fillw(dAccent, 0.54);
  if (accA > 0.001) {
    float nearHeart = 1.0 - smoothstep(0.06, 0.58, length(p - heartPos));
    vec3 accCol = mix(c1 * shade, c2, nearHeart * 0.42 * lum);
    outCol = flowerOver(vec4(inked(accCol, dAccent * 1.35), accA), outCol);
  }

  // Layer 2: main petals (c0), glowing warmly near the throat when bright and dimming toward deep c0.
  float petA = fillw(dOuter, 0.56);
  if (petA > 0.001) {
    float nearHeart = 1.0 - smoothstep(0.08, 0.62, length(p - heartPos));
    vec3 petCol = mix(c0 * shade, c2, nearHeart * 0.48 * lum);
    outCol = flowerOver(vec4(inked(petCol, dOuter * 1.3), petA), outCol);
  }

  // Layer 3: glowing inner stamen orb (c2); vanishes cleanly once dimmed.
  if (lum > 0.08) {
    float heartA = fillw(dHeart, 0.40);
    if (heartA > 0.001) {
      float coreHi = 1.0 - smoothstep(0.0, max(heartR, 0.02), length(p - heartPos));
      vec3 hCol = mix(c1, c2, 0.52 + 0.48 * coreHi);
      outCol = flowerOver(vec4(inked(hCol, dHeart * 1.55), heartA), outCol);
    }
  }

  // Layer 4: calyx cup clasping the petal base (c1 shaded slightly deeper).
  float sepA = fillw(dSepals, 0.46);
  if (sepA > 0.001) {
    vec3 sepCol = mix(c1, c0, 0.28) * (0.72 + 0.28 * shade);
    outCol = flowerOver(vec4(inked(sepCol, dSepals * 1.45), sepA), outCol);
  }

  return outCol;
}`,
});
