import { defineShape } from '../core/define.ts';

// Map each pixel back to the unstretched cloth before cutting either the hem or the flower.
export const appliqueFolds = defineShape({
  name: 'applique-folds',
  about: 'A hemmed swatch and a raised flower sewn through the same travelling pleats.',
  params: { part: 0, travel: 0, phase: 0, depth: 1, folds: 2.5, radius: 0.44, petals: 5, stitches: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float wave = p_travel + p_phase;
  float swing = sin(p_travel - 0.8);
  float x = uv.x - 0.064 * swing * (1.0 - uv.y);
  float bend = x + 0.17 * uv.y + 0.085 * sin(3.2 * uv.y + wave * 0.65);
  float a = 3.8 * p_folds * bend - wave;
  float crest = sin(a);
  float slope = cos(a);
  float relief = p_depth * (0.84 - 0.13 * uv.y);
  float drape = relief * clamp(2.5 / p_folds, 0.68, 1.0);
  vec2 cloth = vec2(x + relief * (0.108 / p_folds) * crest,
                    uv.y + drape * (0.063 * slope + 0.014 * sin(2.0 * a + 0.6)) - 0.045 * swing);
  float shade = clamp(0.55 + relief * (0.41 * crest - 0.14 * cos(2.0 * a + 1.1)), 0.06, 1.0);
  float grain = 1.0 + 0.036 * sin(154.0 * cloth.x) * sin(154.0 * cloth.y);
  if (p_part < 0.5) {
    vec2 edge = abs(cloth) - vec2(0.704, 0.557);
    float hem = length(max(edge, vec2(0.0))) + min(max(edge.x, edge.y), 0.0) - 0.074;
    vec3 fabric = mix(c1, c0, 0.14 + 0.72 * shade) * (0.46 + 0.41 * shade);
    fabric *= 1.0 - 0.29 * fillw(hem + 0.06, 0.07) * (1.0 - fillw(hem + 0.074, 0.07));
    float along = edge.x > edge.y ? cloth.y : cloth.x;
    float thread = max(abs(hem + 0.042) - 0.0065, abs(fract(along * 12.0 + 0.5) - 0.5) * 0.083 - 0.026);
    fabric = mix(fabric, c2 * (0.52 + 0.35 * shade), fillw(thread, 0.024));
    return vec4(inked(fabric * grain, hem * 2.0), fillw(hem, 0.14));
  }
  vec2 q = cloth / p_radius;
  float slice = 6.2831853 / p_petals;
  float angle = atan(q.y, q.x + 0.00001) - 1.5707963 + 0.12 * sin(p_phase);
  float local = mod(angle + 0.5 * slice, slice) - 0.5 * slice;
  float r = length(q);
  float cap = 0.424 + 0.025 * (5.0 - p_petals);
  vec2 petal = vec2(cos(local), sin(local)) * r - vec2(1.0 - cap, 0.0);
  float rim = (length(petal) - cap) * p_radius;
  float heart = (r - 0.32) * p_radius;
  float d = min(rim, heart);
  float light = 0.68 + 0.32 * shade;
  if (p_part < 1.5) {
    vec3 cut = mix(c1, c0, 0.62 + 0.35 * shade);
    cut = mix(c1 * 0.32, cut, fillw(d + 0.024, 0.03));
    cut = mix(cut, c1 * 0.45, fillw(heart - 0.016, 0.06));
    cut = mix(cut, c2, fillw(heart, 0.06));
    return vec4(inked(cut * light * grain, d * 2.3), fillw(d, 0.09));
  }
  float arc = atan(petal.y, petal.x + 0.00001) * p_stitches / 4.2;
  float gap = (abs(fract(arc + 0.5) - 0.5) - 0.31) * 1.5 * p_radius / p_stitches;
  float seam = max(abs(rim + 0.13 * p_radius) - max(0.017, PIXEL * 0.46), gap);
  seam = max(seam, 0.44 * p_radius - r * p_radius);
  float knot = (length(abs(q) - vec2(0.081)) - 0.044) * p_radius;
  return vec4(mix(c0, c1, fillw(knot, 0.03)) * light, fillw(min(seam, knot), 0.026));
}`,
});
