import { defineShape } from '../core/define.ts';

// Work in arc length around the halo. Neighbouring locks overlap, and each curl
// lives in the coordinates of its own lock, so the nap moves with the breath.
export const woolLocks = defineShape({
  name: 'wool-locks',
  about: 'A scalloped band of overlapping fleece with short spiral fibers and a fuzzy edge.',
  params: { row: 0, count: 18, depth: 0.14, twist: 1.15, fuzz: 0.02, seed: 0, swell: 0, strokeSize: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float r = length(uv);
  if (r < 0.18 || r > 0.995) return vec4(c0, 0.0);
  float angle = atan(uv.y, uv.x);
  float back = 1.0 - step(0.5, p_row);
  float cell = (angle / tau + 0.5) * p_count + p_seed + 0.47 * back;
  float pitch = tau * 0.62 / p_count;
  float drift = sin(angle * 3.0 + p_seed) * 0.014 + cos(angle * 5.0 - p_seed) * 0.009;
  float nap = vnoise(uv * 54.0 + p_seed) - 0.5;
  float crimp = vnoise(uv * 19.0 + p_seed) - 0.5;
  float d = 2.0;
  vec2 curl = vec2(0.0);
  float tone = 0.0;
  for (int i = -1; i <= 1; i++) {
    float id = floor(cell) + float(i);
    float h = hash21(vec2(mod(id, p_count), p_seed + back));
    float mid = 0.62 + drift + (h - 0.5) * 0.057 - back * 0.075;
    float height = p_depth * (0.88 + 0.23 * h + p_swell * (0.12 + 0.08 * h));
    float x = (cell - id - 0.5 + 0.13 * (h - 0.5)) * pitch;
    float y = r - mid;
    vec2 local = vec2((x + y * (h - 0.43) * 0.48) / (pitch * (0.62 + 0.16 * h)), y / height);
    float dist = (length(local) - 1.0) * min(pitch * 0.7, height);
    if (dist < d) {
      d = dist;
      curl = local;
      tone = h;
    }
  }
  d += p_fuzz * (nap * (0.24 + 0.76 * EDGE) + crimp * (0.86 + 0.64 * EDGE));
  if (p_row > 1.5) {
    vec2 q = curl + vec2(crimp, nap) * p_fuzz * 2.6;
    float rho = length(q);
    float phase = rho * tau * p_twist + tone * tau;
    float wave = dot(q, vec2(cos(phase), sin(phase))) / max(rho, 0.001);
    float line = (1.0 - wave - p_strokeSize) * 0.036;
    float end = max(0.12 - rho, rho - 0.83) * 0.1;
    float fiber = max(max(line, end), d + 0.012);
    return vec4(mix(c0, c1, smoothstep(-0.6, 0.7, q.y)), fillw(fiber, 0.045));
  }
  float light = clamp(0.48 + curl.y * 0.45 - curl.x * 0.12 + crimp * 0.25 + nap * 0.19, 0.0, 1.0);
  vec3 fleece = mix(c1, c0, smoothstep(0.0, 0.68, light));
  fleece = mix(fleece, c2, smoothstep(0.55, 1.0, light) * 0.74);
  float body = fillw(d, 0.26);
  float fringe = EDGE * 0.56 * halo(max(d, 0.0), 0.058 + p_fuzz);
  return vec4(inked(fleece, d * 2.6), max(body, fringe));
}`,
});
