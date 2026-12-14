// Upright shock collar shape for mid-air dashes: a foreshortened ring standing across the line of motion (+x).
import { defineShape } from '../core/define.ts';

/**
 * A foreshortened upright air shock collar. Converts `uv` into isotropic quad-height coordinates via `ASPECT`, so the
 * quad can be trimmed tight around the narrow ellipse while outlines, pixel snapping and bloom stay uniform in world
 * space. The ring vanishes uniformly once its rim thins under the pixel threshold so flat themes never leave dots.
 */
export const airCollar = defineShape({
  name: 'air-collar',
  about: 'An upright foreshortened air shock collar standing across +x, shading from c2 at the back rim through c0 to a hot c1 inner lip.',
  params: {
    /** Vertical half-axis as a fraction of the quad half-height. */
    radius: 0.62,
    /** Horizontal foreshortening (width over height): 0.2 nearly edge-on, 0.65 wide three-quarter ring. */
    tilt: 0.36,
    /** Rim thickness in quad half-height units; animates to 0 to vanish cleanly on flat themes. */
    width: 0.12,
    /** Subtle compressed-air sheen inside the ring on soft themes (0..1). */
    sheen: 0.18,
    /** Soft glow strength on glowing themes (0..1). */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  float px = max(PIXEL, 0.7071 * length(fwidth(p)));
  float b = max(p_radius, 0.04);
  float a = max(b * clamp(p_tilt, 0.12, 0.95), 0.03);
  vec2 q = p / vec2(a, b);
  float k0 = length(q);
  float k1 = length(p / vec2(a * a, b * b));
  // First-order Euclidean signed distance to the upright ellipse in isotropic quad-height units.
  float sd = k0 < 1e-4 ? -min(a, b) : k0 * (k0 - 1.0) / max(k1, 1e-4);

  vec2 nrm = k0 < 1e-4 ? vec2(1.0, 0.0) : q / k0;
  float baseHalf = p_width * 0.5;
  // Uniform visibility cutoff on baseHalf so the whole collar clears on the same frame in pixel art.
  float cutoff = PIXEL > 0.0 ? 1.15 * PIXEL : 0.65 * px;
  float visible = step(cutoff, baseHalf);

  // Subtle pole accent on smooth themes; uniform solid step on pixel themes so the ring never breaks into dots.
  float halfW = baseHalf * mix(1.0, 0.88 + 0.12 * abs(nrm.y), step(PIXEL, 0.0));
  float d = abs(sd) - halfW;
  float ringCover = PIXEL > 0.0 ? step(abs(sd), max(halfW, 1.15 * PIXEL)) * visible : fill(d) * visible;

  // Soft outer halo kept strictly inside the quad's bloom margin so glowing rings never clip into flat sides.
  float haloR = min(0.2, p_width * 0.95 + 0.04);
  float edgeFade = (1.0 - smoothstep(0.92, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.92, 1.0, abs(uv.y)));
  float glowA = EDGE * 0.62 * p_bloom * halo(max(d, 0.0), haloR) * edgeFade * visible;
  float innerBand = smoothstep(-halfW * 3.5, 0.0, sd) * step(sd, 0.0);
  float sheenA = EDGE * p_sheen * 0.45 * innerBand * visible;
  float cover = max(ringCover, max(glowA, sheenA));

  // Scale ink distance so thinning bands keep a crisp proportional outline instead of turning all ink in toon.
  float inkD = d * max(1.0, 0.11 / max(halfW, 1e-4));
  // Depth cue: trailing (-x) arc deeper c2, leading (+x) arc bright c0, inner shock lip hot c1.
  float front = smoothstep(-0.85, 0.85, nrm.x);
  float hotLip = clamp(1.0 - (sd + halfW) / max(halfW * 1.4, 1e-4), 0.0, 1.0);
  vec3 base = mix(c2, c0, 0.35 + 0.65 * front);
  vec3 rimRgb = inked(mix(base, c1, hotLip * (0.5 + 0.35 * EDGE)), inkD);
  vec3 outRgb = mix(c0, rimRgb, clamp(ringCover / max(cover, 1e-4), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
