import { defineShape } from '../core/define.ts';

export const wick = defineShape({
  name: 'suds-wick',
  about: 'A forked flame curling out of a bead of burning froth.',
  params: { width: 0.48, sway: 1, speed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = T * p_speed * 5.0 + SEED * 6.28;
  float h = clamp((uv.y + 0.8) / 1.56, 0.0, 1.0);
  float waver = sin(7.5 * h - t) + 0.36 * sin(12.0 * h - 1.63 * t);
  float x = uv.x - 0.26 * p_sway * h * waver;
  float heat = vnoise(vec2(5.0 * x + 8.0 * SEED, 6.0 * h - t));
  float radius = p_width * (1.0 - h) * (1.1 + 0.42 * (heat - 0.5));
  float body = max(abs(x) - radius, -0.8 - uv.y + 1.45 * x * x);
  float tip = uv.y - 0.68 - 0.1 * sin(t) + 0.24 * abs(x);
  float fork = abs(x - 0.24 * sin(3.2 * h) - 0.08) - 0.22 * (1.0 - h);
  fork = max(fork, max(uv.y - 0.24 + 0.15 * cos(t * 1.3), -0.57 - uv.y));
  float d = min(max(body, tip), fork);
  float fire = -d * 1.9 + 0.4 * (heat - h);
  vec3 rgb = mix(c2, c1, smoothstep(-0.16, 0.26, fire));
  rgb = mix(rgb, c0, smoothstep(0.32, 0.65, fire));
  return vec4(inked(rgb, d), max(fillw(d, 0.4), 0.28 * EDGE * halo(max(d, 0.0), 0.09)));
}`,
});

/** One scalloped strand. The circles stay round as the front creeps along the strand. */
export const suds = defineShape({
  name: 'suds-overflow',
  about: 'A row of packed soap bubbles with curved reflections and a gathering bead at the wet end.',
  params: { reach: 0.9, cell: 0.24, front: 1, phase: 1, down: 0, sway: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 box = vec2(p_reach + 1.65 * p_cell, (p_down > 0.5 ? 2.12 : 1.65) * p_cell);
  vec2 q = uv * (p_down > 0.5 ? box.yx : box);
  float d = 10.0;
  float best = -10.0;
  vec2 lens = vec2(0.0);
  float depth = 0.0;
  for (int i = 0; i < 8; ++i) {
    float j = float(i);
    float a = j / 7.0;
    float seed = hash21(vec2(j + 1.0, 19.0 * SEED));
    float s = min(a, p_front);
    float bend = p_sway * sin(s * 5.0 + p_phase + seed * 1.6);
    float r = p_cell * (0.68 + 0.44 * seed + 0.06 * sin(p_phase + j));
    vec2 center = vec2((2.0 * s - 1.0) * p_reach, bend);
    if (p_down > 0.5) {
      center = vec2(bend + p_cell * (seed - 0.5) * 0.46, (1.0 - 2.0 * s) * p_reach);
      r *= 1.03 - 0.44 * s + 0.38 * smoothstep(0.76, 1.0, a);
    }
    vec2 delta = q - center;
    float dist = length(delta);
    d = min(d, dist - r);
    float score = r - dist + 0.045 * p_cell * seed;
    if (score > best) {
      best = score;
      lens = delta / max(r, 0.0001);
      depth = seed;
    }
  }
  float radial = length(lens);
  float shine = smoothstep(0.40, 0.57, radial) * (1.0 - smoothstep(0.68, 0.83, radial));
  shine *= smoothstep(0.39, 0.59, dot(lens, vec2(-0.62, 0.78)));
  float pin = 1.0 - smoothstep(0.07, 0.16, length(lens - vec2(0.14, 0.67)));
  float rim = smoothstep(0.77, 0.93, radial);
  vec3 film = mix(c1, c2, 0.18 + 0.38 * depth + 0.23 * lens.y);
  film = mix(film, c0, 0.31 * smoothstep(0.05, 0.79, radial) + 0.24 * max(-lens.y, 0.0));
  film = mix(film, c2 * 0.64, rim);
  film = mix(film, c0, max(shine, pin));
  float edge = d / max(p_cell, 0.0001);
  return vec4(inked(film, edge * 0.55), fillw(edge, 0.42));
}`,
});
