import { defineShape } from '../core/define.ts';

export const skipShell = defineShape({
  name: 'mine-tub-shell',
  about: 'A flared steel skip with rolled lips, bolted reinforcing straps and a hazard plate.',
  params: { depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y / p_depth + 0.075 * (1.0 - uv.x * uv.x);
    float wall = 0.83 + 0.29 * y;
    float body = max(x - wall, abs(y + 0.305) - 0.285);
    float lip = max(x - 0.885, abs(y + 0.018) - 0.064);
    float shoe = max(x - 0.708, abs(y + 0.563) - 0.052);
    float d = min(body, min(lip, shoe));
    float lightSide = smoothstep(-0.83, -0.32, uv.x) * (1.0 - smoothstep(0.12, 0.74, uv.x));
    vec3 paint = mix(c1, c0, 0.16 + 0.59 * lightSide);
    paint *= 0.74 + 0.26 * smoothstep(-0.52, -0.29, y);
    float rib = abs(x - wall * 0.69);
    paint = mix(paint, c1 * 0.55, fillw(rib - 0.073, 0.09));
    paint = mix(paint, c0, fillw(rib - 0.046, 0.06));
    float band = min(lip, shoe);
    paint = mix(paint, mix(c1, c0, step(-0.025, max(y, y + 0.54 * step(y, -0.4)))), fillw(band, 0.11));
    paint = mix(paint, c2, fillw(abs(y - 0.02) - 0.016, 0.03));
    float plate = max(x - 0.346, abs(y + 0.304) - 0.103);
    float bars = step(0.46, fract(4.5 * (uv.x - 0.64 * y)));
    paint = mix(paint, c1 * 0.4, fillw(plate - 0.022, 0.15));
    paint = mix(paint, mix(c1 * 0.48, c2, bars), fillw(plate, 0.14));
    float bolt = length(vec2(rib, abs(y + 0.296) - 0.154));
    paint = mix(paint, c2, fillw(bolt - 0.029, 0.04));
    return vec4(inked(paint, d), fillw(d, 0.24));
  }`,
});

export const skipOre = defineShape({
  name: 'mine-tub-ore',
  about: 'Five interlocking mineral chunks split along bright crystal faces.',
  params: { grade: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    vec3 paint = c0;
    for (int i = 0; i < 5; ++i) {
      float n = float(i) - 2.0;
      float s = fract(PLAY + 0.381 * float(i));
      vec2 q = uv - vec2(n * 0.275, 0.062 + (2.0 - abs(n)) * 0.052 * p_grade);
      q.x -= q.y * (0.38 * n + 0.44 * s - 0.2);
      q.y /= p_grade * (0.72 + 0.43 * s);
      float cut = max(abs(q.x) - 0.178, max(q.y + 0.78 * abs(q.x) - 0.295, -q.y - 0.26));
      float face = step(0.035 * n, q.x + 0.25 * q.y);
      vec3 rock = mix(c0, c1, face);
      rock = mix(rock, c2, step(0.138, q.y - 0.38 * q.x));
      rock *= 0.72 + 0.28 * s;
      if (cut < d) paint = rock;
      d = min(d, cut);
    }
    d = max(d, -0.068 - uv.y);
    return vec4(inked(paint, d), fillw(d, 0.18));
  }`,
});

export const skipGleam = defineShape({
  name: 'mine-tub-gleam',
  about: 'A four-point specular reflection with a compact bright heart.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (q.x + q.y + 13.0 * q.x * q.y - 0.94) / (1.0 + 13.0 * max(q.x, q.y));
    return vec4(mix(c0, c1, smoothstep(0.14, 0.8, length(q))), fillw(d, 0.22));
  }`,
});
