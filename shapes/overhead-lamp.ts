import { defineShape } from '../core/define.ts';

export const pendantShade = defineShape({
  name: 'pendant-shade',
  about: 'Suspension wire, vented enamel reflector and turned lip seen slightly from below.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y * 0.81 + 0.50);
    float wire = max(q.x - max(0.026, PIXEL * 0.54), abs(q.y - 0.93) - 0.32);
    float cap = max(q.x - 0.185, abs(q.y - 0.59) - 0.155);
    float shoulder = max(q.x - 0.31, abs(q.y - 0.46) - 0.09);
    float skirt = max(abs(q.y - 0.24) - 0.20, q.x * 0.55 + q.y * 0.84 - 0.52);
    float lip = max(q.x - 0.925, abs(q.y - 0.035) - 0.062);
    float d = min(min(wire, cap), min(shoulder, min(skirt, lip)));
    float panel = uv.x / max(0.18, 0.94 - 1.48*q.y);
    vec3 col = mix(c0, c1, 0.26 + 0.22 * panel);
    col = mix(col, c1, 0.75 * fillw(abs(panel + 0.54) - 0.105, 0.08));
    col = mix(col, c0, fillw(min(cap, shoulder), 0.12));
    float slit = max(abs(q.y - 0.467) - 0.029, abs(q.x - 0.144) - 0.071);
    col = mix(col, c2, p_power * fillw(slit, 0.05));
    col = mix(col, c1, fillw(lip, 0.08));
    float inside = length(vec2(q.x, (q.y + 0.018) * 7.4)) - 0.91;
    col = mix(col, mix(c0 * 0.48, c2, p_power * (0.9 - 0.68*q.x)), fillw(inside, 0.10));
    d = min(d, inside / 7.4);
    return vec4(inked(col, d), fillw(d, 0.13));
  }`,
});

export const pendantCast = defineShape({
  name: 'pendant-cast',
  about: 'Diverging shafts of light with gaps between the facets of the reflector.',
  params: { mouth: 0.25, power: 1, split: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp(0.5 - uv.y / 1.60, 0.0, 1.0);
    float w = mix(p_mouth, 0.88, t);
    float x = uv.x / w;
    float edge = abs(uv.x) - w;
    float end = abs(uv.y) - 0.80;
    float groove = abs(abs(x - p_split) - 0.61);
    float ridge = abs(x + 0.19);
    vec3 col = mix(c1, c0, 1.0 - smoothstep(0.1, 1.0, abs(x)));
    col = mix(col, c2, (1.0 - t) * (1.0 - t));
    if (EDGE < 0.2) {
      float facets = min(groove - 0.105, ridge - 0.065);
      float d = max(max(edge, end), -facets*w);
      return vec4(col * (0.90 - 0.39*t), fillw(d, 0.12) * step(0.23, p_power));
    }
    float beam = (1.0 - smoothstep(0.58, 1.08, abs(x))) * (0.56 + 0.44*smoothstep(0.0, 0.14, groove));
    return vec4(col, fillw(end, 0.26) * beam * (0.76 - 0.60*t) * p_power);
  }`,
});

export const pendantGlare = defineShape({
  name: 'pendant-glare',
  about: 'Short solid rays below the lip of the lamp in cut-paper and pixel styles.',
  params: { reach: 0.86 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), -uv.y);
    float r = length(q);
    float ray = min(abs(q.y - 0.34*q.x), abs(q.x - 0.74*q.y));
    float d = max(max(0.28-r, r-p_reach), ray - 0.119*(1.15-r));
    return vec4(mix(c0,c1,r), fillw(max(-q.y, d), 0.08));
  }`,
});

export const pendantPool = defineShape({
  name: 'pendant-pool',
  about: 'Oval footprint with a hot centre and a narrow reflected rim.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.88;
    float rim = stroke(r - 0.80, 0.05);
    vec3 col = mix(c0, c1, smoothstep(0.18, 0.83, r));
    col = mix(col, c2, 0.72 * rim);
    if (EDGE < 0.2) return vec4(col, fill(d));
    return vec4(col, (0.78 * (1.0 - smoothstep(0.0, 0.99, r)) + rim * 0.26) * p_power);
  }`,
});
