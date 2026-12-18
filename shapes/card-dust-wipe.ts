import { defineShape } from '../core/index.ts';

export const pipCard = defineShape({
  name: 'pip-card',
  about: 'A round-cornered card with a cut diamond seal and two index pips.',
  params: { breadth: 0.65, seal: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_breadth - 0.095, 0.84);
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.095;
  vec2 v = vec2(uv.x / p_breadth, uv.y);
  float frame = stroke(d + 0.092, 0.023);
  vec2 index = abs(v - sign(v.y) * vec2(-0.63, 0.69));
  float pip = fillw(index.x + index.y * 1.38 - 0.135, 0.12);
  vec2 a = abs(v) / p_seal;
  float gem = a.x + a.y * 1.15;
  float bevel = fillw(gem - 0.51, 0.35);
  float cut = stroke(gem - 0.625, 0.032);
  vec3 face = mix(c0, c1, 0.15 + 0.12 * v.y);
  face = mix(face, c1, max(frame, cut));
  face = mix(face, mix(c1, c2, 0.33 + 0.52 * step(v.x, v.y)), bevel);
  face = mix(face, c2, max(pip, fillw(gem - 0.19, 0.12)));
  return vec4(inked(face, d), fillw(d, 0.3));
}`,
});

export const brushCloud = defineShape({
  name: 'brush-cloud',
  about: 'Rolling scallops of powder lofted by the moving brush, breaking into separate wisps.',
  params: { box: 1.7, breadth: 0.65, sweep: 0, rake: 0.22, size: 0.2, reach: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * p_box;
  float d = 4.0;
  float shapeNoise = vnoise(point * 6.0 + vec2(PLAY * 8.0 - p_sweep * 3.0, p_sweep));
  float detail = vnoise(point * 17.0 - vec2(p_sweep * 4.0, PLAY));
  for (int i = 0; i < 7; i++) {
    float row = float(i) - 3.0;
    float seed = fract(0.61803 * float(i) + PLAY);
    float y = row * 0.243 + (seed - 0.5) * 0.09;
    float front = p_sweep + y * p_rake;
    float age = max(0.0, front - 0.78);
    float grow = smoothstep(-1.1, -0.43, front) * (1.0 - smoothstep(0.65 + seed * 0.8, 1.95 + seed * 1.24, age));
    float x = min(0.81, front) * p_breadth + p_reach * (1.0 - exp(-age * 0.94)) * (0.35 + 0.7 * seed);
    vec2 delta = point - vec2(x, y + age * (0.028 + 0.095 * seed));
    delta.x *= 0.7 + seed * 0.32;
    float radius = p_size * grow * (0.76 + 0.45 * seed + age * 0.14);
    float tuft = length(delta) - radius + (shapeNoise * 0.72 + detail * 0.28 - 0.5) * radius * 0.93;
    tuft += 0.14 * (1.0 - smoothstep(0.0, 0.18, grow));
    float blend = max(0.0, 0.115 - abs(d - tuft));
    d = min(d, tuft) - blend * blend / 0.46;
  }
  float lit = 0.12 + shapeNoise * 0.61 + detail * 0.24 + smoothstep(-0.14, 0.0, d) * 0.17;
  vec3 pigment = mix(c0, c1, smoothstep(0.35, 0.63, lit));
  pigment = mix(pigment, c2, smoothstep(0.59, 0.96, lit));
  return vec4(inked(pigment, d * 1.6), fillw(d, 0.22));
}`,
});

export const cardPowder = defineShape({
  name: 'card-powder',
  about: 'A granular layer scraped from a rounded card by an uneven diagonal brush edge.',
  params: { breadth: 0.65, sweep: 0, rake: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_breadth - 0.105, 0.83);
  float rim = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.078;
  vec2 z = uv + vec2(PLAY * 7.0, PLAY * 3.0);
  float deposit = vnoise(z * 5.5) * 0.6 + vnoise(z * 15.0) * 0.4;
  float grit = hash21(floor(z * 46.0));
  float rake = vnoise(vec2(z.y * 33.0, PLAY)) - 0.5;
  float edge = p_sweep - uv.x / p_breadth + uv.y * p_rake + rake * 0.22 + (deposit - 0.5) * 0.24;
  float dist = max(rim + 0.055 * (deposit - 0.5), edge * p_breadth);
  float raised = 1.0 - smoothstep(0.0, 0.19, abs(edge));
  vec3 dust = mix(c0, c1, 0.18 + 0.67 * smoothstep(0.1, 0.86, deposit + (grit - 0.5) * 0.16));
  dust = mix(dust, c2, max(0.75 * raised, step(0.975, grit) * 0.7));
  return vec4(dust, fillw(dist, 0.16));
}`,
});
