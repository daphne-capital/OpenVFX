import { defineShape } from '../core/define.ts';

/** A pool of grazing light picks out short, crossed hairs in a matte surface. */
export const feltNap = defineShape({
  name: 'felt-nap',
  about: 'An irregular patch of lit wool with short fibres running across the nap.',
  params: { radius: 0.9, grain: 28, pile: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 off = vec2(PLAY, SEED) * 23.0;
  float tufts = vnoise(q * 5.0 + off);
  vec2 cell = q * p_grain + off;
  float fibre = 0.0;
  for (int i = 0; i < 2; ++i) {
    vec2 g = cell + float(i) * vec2(0.46, 0.53);
    float id = hash21(floor(g));
    float a = 3.14 * id + tufts;
    vec2 axis = vec2(cos(a), sin(a));
    vec2 f = fract(g) - 0.5;
    float along = dot(axis, f);
    float hair = length(f - axis * clamp(along, -0.31, 0.31));
    fibre = max(fibre, (0.35 + 0.65 * id) * (1.0 - smoothstep(0.04, 0.16, hair)));
  }
  float r = length(uv) / max(0.001, p_radius);
  float fluff = tufts * 0.14 + fibre * 0.13 + 0.12 * hash21(floor(cell * 2.0));
  float d = length(uv) - (0.69 + fluff) * p_radius;
  float lit = (1.0 - smoothstep(0.1, 1.0, r)) * (0.5 + 0.5 * tufts);
  // Alternating slants of the nap catch different colours, with brighter hairs on top.
  float nap = smoothstep(0.38, 0.59, tufts * 0.68 + 0.32 * hash21(floor(cell)));
  vec3 wool = mix(c0, c1, nap);
  wool = mix(wool, c2, min(1.0, (0.12 + 1.4 * fibre) * p_pile));
  float shade = 0.38 + 0.26 * lit + 0.26 * fibre * p_pile + 0.1 * nap;
  return vec4(inked(wool * shade, d * 6.0), fillw(d, 0.12));
}`,
});

/** A concave four-point reflection retracts to a rounded grain as it loses heat. */
export const feltGlint = defineShape({
  name: 'felt-glint',
  about: 'Four fine arms retract into a dull bead at the tip of a fibre.',
  params: { heat: 1, rays: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  float reach = p_rays * p_heat;
  float r = length(p);
  float d = r - 0.17 - reach * 0.73 * exp(-10.0 * min(p.x, p.y));
  float shine = 1.0 - smoothstep(0.05, 0.38, r);
  vec3 ray = mix(c0, c1, p_heat);
  vec3 hot = mix(ray, c2, p_heat * shine);
  float bloom = halo(r, 0.53) * EDGE * p_heat * 0.48;
  return vec4(inked(hot, d * 1.8), max(fillw(d, 0.34), bloom));
}`,
});
