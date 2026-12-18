import { defineShape } from '../core/index.ts';

// All three passes use the same ground coordinates. The front bows out at the
// middle and breaks into short bristle tracks, even when the wipe is slowed.
const wipeFront = `
float cleared(vec2 q) {
  float bristles = vnoise(vec2(q.y * 32.0, PLAY * 13.0));
  return p_front - q.x - 0.48 * q.y * q.y + 0.11 * (bristles - 0.5);
}`;

export const sweptPowder = defineShape({
  name: 'swept-powder',
  about: 'Granular dust bed and the narrow, combed bank pushed ahead of a wipe.',
  params: { front: -1, bed: 0.54, bank: 0, grain: 1 },
  glsl: wipeFront + `
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.09 * uv.x);
  vec2 seed = vec2(9.0, 17.0) * PLAY;
  float lumps = vnoise(q * vec2(8.0, 13.0) + seed);
  float grit = hash21(floor(q * 42.0 / p_grain) + seed);
  float bedDistance = length(q * vec2(1.15, 1.0 / p_bed)) - 0.89;
  float edge = bedDistance + 0.33 * (lumps - 0.5) + 0.27 * (grit - 0.5);
  float sweep = cleared(q);
  float d = max(edge, sweep);
  float shade = clamp(0.64 * lumps + 0.55 * grit - 0.14, 0.0, 1.0);
  vec3 dust = mix(c0, c1, shade);
  if (p_bank > 0.0) {
    float loose = max(abs(sweep - 0.065) - 0.12, (0.89 - grit) * 0.7);
    d = max(edge - 0.05, min(loose, abs(sweep + 0.035) - p_bank * (0.35 + lumps)));
    dust = mix(c0, c1, smoothstep(0.25, 0.76, grit));
  } else {
    d = max(d, (0.26 - grit - 0.21 * lumps) * 0.3);
  }
  float coverage = fillw(d, 0.12);
  if (EDGE > 0.2 && p_bank == 0.0) coverage *= 0.24 + 0.52 * shade;
  return vec4(inked(dust, d * 3.0), coverage);
}`,
});

export const unearthedTreads = defineShape({
  name: 'unearthed-treads',
  about: 'Opposed heel blocks, arched insteps and chevron soles exposed under the powder.',
  params: { front: -1, stride: 0.32, shoe: 0.36, wear: 0, tracks: 4 },
  glsl: wipeFront + `
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.09 * uv.x);
  float side = q.y > 0.0 ? 1.0 : -1.0;
  vec2 foot = (q - vec2(-side * p_stride, side * p_shoe * 0.56)) / p_shoe;
  foot.y *= side;
  foot = vec2(foot.x + 0.105 * foot.y, foot.y - 0.105 * foot.x);
  float toe = length((foot - vec2(0.39, 0.0)) * vec2(0.72, 1.0)) - 0.398;
  float heel = length(max(abs(foot - vec2(-0.64, 0.015)) - vec2(0.152, 0.18), 0.0)) - 0.148;
  float arch = length((foot - vec2(-0.16, 0.155)) * vec2(0.49, 1.0)) - 0.166;
  float outline = min(min(toe, heel), arch);
  float ribs = abs(fract((foot.x - 0.42 * abs(foot.y)) * p_tracks + 0.35) - 0.5);
  float groove = (0.135 - ribs) / p_tracks;
  float channel = 0.039 - abs(foot.y + 0.04);
  float cut = max(channel, groove);
  float sole = max(outline, min(cut, -outline - 0.09));
  float chips = hash21(floor(uv * 52.0) + vec2(PLAY * 8.0));
  float erosion = 0.53 * vnoise(uv * 14.0 + PLAY * 11.0) + 0.47 * chips;
  float d = max(sole * p_shoe, max(-cleared(q), (p_wear - erosion) * 0.28));
  vec3 tread = mix(c0, c1, smoothstep(-0.18, 0.02, outline));
  tread = mix(tread, c2, 0.36 * chips + 0.23 * step(foot.x, -0.3));
  float coverage = fillw(d, 0.045);
  if (EDGE > 0.2) coverage *= 1.0 - smoothstep(0.18, 0.97, p_wear);
  return vec4(inked(tread, d * 6.0), coverage);
}`,
});
