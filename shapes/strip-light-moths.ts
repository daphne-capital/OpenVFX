import { defineShape } from '../core/define.ts';

// The metal sleeves bridge two parallel tubes. Work in units of fixture half-height.
export const stripFitting = defineShape({
  name: 'strip-moth-fitting',
  about: 'Twin fluorescent tubes with crimped sockets, or a small pendant globe.',
  params: { lamp: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(abs(uv.x) * ASPECT, uv.y);
    if (p_lamp > 0.5) {
      float globe = length(p - vec2(0., -0.13)) - 0.72;
      float socket = max(p.x - 0.32, abs(p.y - 0.65) - 0.27);
      float d = min(globe, socket);
      float thread = step(0., cos(44. * p.y));
      vec3 metal = mix(c1, c0, 0.42 * thread);
      vec3 glass = mix(c0, c2, p_power * fillw(globe + 0.16, 0.24));
      return vec4(inked(mix(metal, glass, fillw(globe, 0.18)), d), fillw(d, 0.32));
    }
    float end = ASPECT - 0.54;
    float sleeve = max(abs(p.x - end) - 0.27, abs(p.y) - 0.71) - 0.09;
    float gap = abs(abs(p.y) - 0.43);
    float tubes = max(gap - 0.29, p.x - end);
    float d = min(tubes, sleeve);
    vec3 glass = mix(c0, c2, p_power * fillw(gap - max(0.18, 0.48 * PIXEL), 0.16));
    vec3 cap = mix(c1, c0, 0.72 * fillw(abs(p.x - end - 0.13) - 0.07, 0.15));
    cap = mix(cap, c2, fillw(length(vec2(p.x - end + 0.12, p.y)) - 0.085, 0.14));
    return vec4(inked(mix(glass, cap, fillw(sleeve, 0.16)), d), fillw(d, 0.25));
  }`,
});

export const stripFalloff = defineShape({
  name: 'strip-moth-falloff',
  about: 'A pool of light that softens around the ends of a line source.',
  params: { run: 0.6, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float d = length(vec2(max(0., abs(uv.x) - p_run) * ASPECT, uv.y));
    float w = halo(d, 0.91);
    vec3 tint = mix(c1, c0, w);
    if (EDGE < 0.2) return vec4(c1, fillw(d - 0.34 * p_power, 0.2));
    return vec4(tint, w * w * p_power);
  }`,
});

export const stripMoth = defineShape({
  name: 'strip-moth-wing',
  about: 'Swept forewings with pale bands, scalloped hindwings and a tapered abdomen.',
  params: { open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(abs(uv.x) / p_open, uv.y);
    float outer = length((p - vec2(0.48, 0.035 + 0.39 * p.x)) * vec2(0.73, 1.)) - 0.34;
    float lower = length((p - vec2(0.34, -0.25)) * vec2(0.97, 1.14)) - 0.305;
    float wing = min(outer, lower) * p_open;
    float thorax = length(vec2(uv.x, (uv.y + 0.064) * 0.22)) - 0.135;
    float feeler = max(abs(abs(uv.x) - (uv.y - 0.37) * 0.62) - 0.028, abs(uv.y - 0.58) - 0.19);
    float d = min(min(wing, thorax), feeler);
    float stripe = abs(p.x + 0.19 * sin(6. * p.y) - 0.65) - 0.07;
    vec3 scale = mix(c0, c2, 0.86 * fillw(stripe, 0.16));
    scale = mix(scale, c1, 0.65 * fillw(wing + 0.065, 0.12) * fillw(0.08 - outer, 0.1));
    scale = mix(scale, c1, fillw(thorax, 0.16));
    return vec4(inked(scale, d), fillw(d, 0.22));
  }`,
});
