// Shapes for a stitched medallion: running-stitch threads that radiate from a centre, petals that slide out along
// them, and a seeded heart. All three read their colours as c0, c1 and c2 and measure in the quad's half-size.
import { defineShape } from '../core/define.ts';

/**
 * Running-stitch threads radiating from the centre, each growing outward with a small bead at its tip. `thr` is how
 * far they have grown (0 to 1 of the way from `from` to `reach`); `stag` staggers the spokes so they set off one
 * after another round the circle.
 */
export const medallionThreads = defineShape({
  name: 'medallion-threads',
  about: 'Radial running-stitch threads in c0, growing outward with a bead of c1 at each tip.',
  params: { n: 12, thr: 1, from: 0.1, reach: 0.74, dash: 12, duty: 0.6, w: 0.018, stag: 0.4, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(p_n, 3.0);
  float cell = 6.2831853 / n;
  float f = atan(uv.y, uv.x) / cell - p_phase;
  float i = floor(f + 0.5);
  float a = (i + p_phase) * cell;
  vec2 ax = vec2(cos(a), sin(a));
  float lx = dot(uv, ax);
  float ly = dot(uv, vec2(-ax.y, ax.x));
  float order = mod(i, n) / n;
  float grown = clamp(p_thr * (1.0 + p_stag) - p_stag * order, 0.0, 1.0);
  float tip = p_from + (p_reach - p_from) * grown;
  float w = max(p_w, 0.6 * PIXEL);
  float dl = abs(ly) - w;
  float dash = (abs(fract((lx - p_from) * p_dash) - 0.5) - 0.5 * p_duty) / p_dash;
  float d = max(max(dl, dash), max(p_from - lx, lx - tip));
  float bead = length(vec2(lx - tip, ly)) - w * 2.8;
  float live = step(0.001, grown) * (1.0 - step(0.999, grown));
  float cov = max(fillw(d, 0.03), fillw(bead, 0.04) * live);
  return vec4(mix(c0, c1, fillw(bead, 0.04) * live), cov);
}`,
});

/**
 * A ring of petals. Each petal is a pointed oval that starts small near the centre and slides outward along its
 * thread to its place, growing as it goes. `slide` is how far they have all come (0 to 1); `stag` staggers them
 * round the circle. `phase` turns the ring by a share of one petal's spacing, so a second ring can sit between the
 * petals of the first. c0 is the petal tip, c1 its base and c2 the stitch down the middle.
 */
export const medallionPetals = defineShape({
  name: 'medallion-petals',
  about: 'A ring of pointed petals sliding outward along their spokes: c0 tip, c1 base, c2 the stitch down each petal.',
  params: { n: 12, slide: 1, reach: 0.74, len: 0.34, wid: 0.1, stag: 0.4, phase: 0, rib: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(p_n, 3.0);
  float cell = 6.2831853 / n;
  float f = atan(uv.y, uv.x) / cell - p_phase;
  float i0 = floor(f);
  float best = 1e3;
  float gt = 0.5;
  float rib = 0.0;
  for (int k = 0; k < 2; k++) {
    float idx = i0 + float(k);
    float a = (idx + p_phase) * cell;
    vec2 ax = vec2(cos(a), sin(a));
    float lx = dot(uv, ax);
    float ly = dot(uv, vec2(-ax.y, ax.x));
    float order = mod(idx, n) / n;
    float s = clamp(p_slide * (1.0 + p_stag) - p_stag * order, 0.0, 1.0);
    float hl = max(p_len * mix(0.3, 1.0, s), 0.02);
    float hw = p_wid * mix(0.4, 1.0, s);
    float cp = mix(0.07, p_reach - p_len, s);
    float t = (lx - cp) / hl;
    float prof = hw * pow(max(1.0 - t * t, 0.0), 0.7);
    float dd = max(abs(ly) - prof, abs(lx - cp) - hl);
    float line = fillw(abs(ly) - max(0.012, 0.9 * PIXEL), 0.03) * (1.0 - step(0.72, abs(t))) * step(0.001, s);
    if (dd < best) {
      best = dd;
      gt = clamp(t * 0.5 + 0.5, 0.0, 1.0);
      rib = line * p_rib;
    }
  }
  float cov = fillw(best, 0.12);
  vec3 body = mix(c1, c0, smoothstep(0.0, 1.0, gt));
  body = mix(body, c2, rib);
  return vec4(inked(body, best), cov);
}`,
});

/**
 * The seeded heart of a sunflower: a disc of c0 with two rings of seeds in c1 and one at the centre.
 */
export const medallionHeart = defineShape({
  name: 'medallion-heart',
  about: 'A round heart of c0 with rings of c1 seeds, for the middle of a flower or a medallion.',
  params: { radius: 0.3, seeds: 10 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float n = max(p_seeds, 3.0);
  float cell = 6.2831853 / n;
  float a = atan(uv.y, uv.x);
  float k1 = floor(a / cell + 0.5);
  float a1 = k1 * cell;
  float d1 = length(uv - 0.62 * p_radius * vec2(cos(a1), sin(a1))) - 0.11 * p_radius;
  float k2 = floor(a / (cell * 2.0) + 0.5);
  float a2 = k2 * cell * 2.0 + cell;
  float d2 = length(uv - 0.3 * p_radius * vec2(cos(a2), sin(a2))) - 0.09 * p_radius;
  float d3 = r - 0.08 * p_radius;
  float seeds = max(max(fillw(d1, 0.05), fillw(d2, 0.05)), fillw(d3, 0.05));
  vec3 body = mix(c0, c1, seeds);
  return vec4(inked(body, d), fill(d));
}`,
});
