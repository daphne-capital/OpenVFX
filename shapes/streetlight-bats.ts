import { defineShape } from '../core/define.ts';

export const streetBat = defineShape({
  name: 'street-bat',
  about: 'A banked bat with ears, jointed leading edges and three scallops in each wing.',
  params: { beat: 0, rim: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float span = 0.94 - 0.16 * abs(p_beat);
  float s = x / span;
  float lift = p_beat * s * (0.34 + 0.13 * s);
  float knuckle = 1.0 - abs(s - 0.54) / (s < 0.54 ? 0.54 : 0.46);
  float top = 0.035 + 0.12 * s + 0.30 * knuckle + lift;
  float bay = fract(s * 3.0);
  float arch = sqrt(max(0.0, 4.0 * bay * (1.0 - bay)));
  float bottom = -0.36 + 0.515 * s + 0.19 * arch * (1.0 - s * s) + lift;
  float wing = max(max(y - top, bottom - y), x - span);
  float chest = length(vec2(x, y * 0.53)) - 0.146;
  float tail = max(x - 0.40 * (y + 0.48), y + 0.12);
  float ears = max(abs(x - 0.105) - 0.36 * (0.41 - y), 0.14 - y);
  float d = min(min(chest, tail), min(wing, ears));
  float edge = (1.0 - smoothstep(0.038, 0.126, top - y)) * smoothstep(0.09, 0.22, s);
  float ribs = 1.0 - smoothstep(0.0, 0.024, abs(abs(s - 0.53) - 0.55 * (top - y)));
  vec3 coat = c0 * (0.16 + 0.16 * smoothstep(-0.18, 0.45, y - lift));
  vec3 col = mix(coat, c1, p_rim * max(edge, 0.36 * ribs));
  return vec4(inked(col, d * 2.0), fillw(d, 0.18));
}`,
});

export const streetLantern = defineShape({
  name: 'street-bat-lantern',
  about: 'A flared iron foot, collared post and four panes under a pitched cap.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float stem = max(x - 0.077 + 0.018 * y, abs(y + 0.31) - 0.57);
  float base = max(x - 0.135 + 0.30 * (y + 0.83), abs(y + 0.78) - 0.14);
  float foot = max(x - 0.23, abs(y + 0.93) - 0.037);
  float collar = max(x - 0.16, abs(y - 0.175) - 0.031);
  float cup = max(x - 0.39 - (y - 0.28) * 2.1, abs(y - 0.275) - 0.069);
  float w = 0.48 + 0.64 * (y - 0.32);
  float glass = max(x - w, abs(y - 0.506) - 0.192);
  float eave = max(x - 0.9, abs(y - 0.713) - 0.029);
  float roof = max(x * 0.205 + y - 0.89, 0.72 - y);
  float finial = length(vec2(x * 0.36, y - 0.90)) - 0.05;
  float iron = min(min(stem, min(base, foot)), min(min(collar, cup), min(finial, min(eave, roof))));
  float d = min(iron, glass);
  float inset = max(glass + 0.027, 0.034 - abs(x - w * 0.57));
  float trim = max(1.0 - smoothstep(0.014, 0.037, abs(x - 0.048)), 1.0 - smoothstep(0.0, 0.022, abs(y - 0.73)));
  vec3 metal = c0 * (0.21 + 0.33 * trim + 0.17 * step(0.0, uv.x));
  vec3 panes = mix(c1, c2, (1.0 - smoothstep(0.0, 0.46, x)) * p_power * 0.85);
  vec3 col = mix(metal, panes * (0.14 + 0.86 * p_power), fillw(inset, 0.08));
  return vec4(inked(col, d * 3.5), fillw(d, 0.075));
}`,
});

export const streetSpill = defineShape({
  name: 'street-bat-spill',
  about: 'Light diffused in night air, with a fan of light below the glass.',
  params: { power: 1, spread: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.28) * 1.5);
  float r = length(q);
  float h = -q.y;
  float beam = max(abs(q.x) - 0.135 - p_spread * h, max(-h, h - 1.63));
  float fog = 1.0 - smoothstep(0.02, 0.49 + 0.49 * p_power, r);
  float fan = fillw(beam, 0.5) * (1.0 - smoothstep(0.0, 1.65, h + 0.58 * q.x * q.x));
  float a = max(fog, 0.61 * fan) * p_power;
  vec3 penumbra = mix(c1, c2, smoothstep(0.09, 0.36, a));
  vec3 col = mix(penumbra, c0, smoothstep(0.4, 0.73, a));
  if (EDGE < 0.2) {
    float band = max(fog * 0.74, 0.59 * fan) * p_power;
    a = fillw(0.15 - band, 0.12);
    col = mix(mix(c1, c2, 0.36) * 0.69, c2 * 0.85, step(0.25, band));
    col = mix(col, c0, step(0.46, band));
  }
  return vec4(col, a);
}`,
});
