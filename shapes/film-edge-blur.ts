import { defineShape } from '../core/define.ts';

// The film slips against the gate. Measure distance in screen heights so the
// corners stay round and the two rails stay equally wide on a wide screen.
const gate = `
vec2 filmPoint(vec2 uv) {
  return uv * vec2(ASPECT, 1.0) - vec2(p_slip, p_jump);
}
float gateDistance(vec2 q) {
  vec2 d = abs(q) - vec2(ASPECT, 1.0) + 0.155;
  return 0.155 - length(max(d, vec2(0.0))) - min(max(d.x, d.y), 0.0);
}`;

const register = { slip: 0, jump: 0, reach: 0.32, blur: 0.02 };

export const filmDefocus = defineShape({
  name: 'film-edge-defocus',
  about: 'A short shutter drag at the edges of the image, leaving the action in focus.',
  params: register,
  warp: true, taps: 11, symmetric: true,
  glsl: `${gate}
vec2 warp(vec2 uv) {
  vec2 q = filmPoint(uv);
  float edge = 1.0 - smoothstep(0.0, p_reach * 1.45, gateDistance(q));
  return p_blur * edge * vec2(0.42 * q.x / ASPECT + 4.0 * p_slip, 0.84 + 3.0 * p_jump);
}`,
});

export const filmHalation = defineShape({
  name: 'film-edge-halation',
  about: 'A broad colour bleed along the gate, with two pools of spilled light on opposite rails.',
  params: { ...register, drift: 0 },
  glsl: `${gate}
vec4 shape(vec2 uv) {
  vec2 q = filmPoint(uv);
  float d = max(0.0, gateDistance(q));
  float pool = sin(3.9 * q.y + p_drift + 1.9 * q.x / ASPECT);
  float wide = min(0.64, p_reach * (0.88 + 0.39 * pool) + p_blur * 2.6) * min(ASPECT, 1.0);
  float veil = halo(d, wide);
  float grain = hash21(floor(q * 310.0) + fract(PLAY + p_jump) * 9.0);
  vec3 dye = mix(c1, c0, smoothstep(-0.8, 0.75, pool));
  dye = mix(dye, c2, 0.64 * halo(d, 0.28 * wide));
  return vec4(dye, veil * (0.68 + 0.18 * pool + 0.13 * grain));
}`,
});

export const filmRail = defineShape({
  name: 'film-edge-rail',
  about: 'A bright, slightly bowed aperture line trailed by a softer second exposure.',
  params: { ...register, inset: 0.09 },
  glsl: `${gate}
vec4 shape(vec2 uv) {
  vec2 q = filmPoint(uv);
  float d = gateDistance(q) - p_inset + 0.009 * sin(4.2 * q.y + PLAY * 6.28);
  float w = 0.012 + 1.15 * p_blur;
  float seam = halo(abs(d), w);
  float ghost = halo(abs(d - 1.85 * w - p_slip * 0.48), 2.1 * w);
  float sides = smoothstep(0.6, 0.96, abs(q.x) / ASPECT);
  float leak = 0.64 + 0.34 * sin(5.0 * q.y - 2.5 * q.x / ASPECT + PLAY * 6.28);
  vec3 dye = mix(c1, c0, seam);
  return vec4(mix(dye, c2, seam * leak), (seam + 0.38 * ghost) * (0.3 + 0.7 * sides) * leak);
}`,
});

export const filmPerfs = defineShape({
  name: 'film-edge-perfs',
  about: 'Soft rectangular pin lights from film perforations slipping past the gate.',
  params: { ...register, pitch: 0.28, advance: 0, inset: 0.09 },
  glsl: `${gate}
vec4 shape(vec2 uv) {
  vec2 q = filmPoint(uv);
  float along = (fract((q.y + p_advance) / p_pitch + 0.5) - 0.5) * p_pitch;
  vec2 b = abs(vec2(ASPECT - abs(q.x) - p_inset * 0.46, along));
  vec2 box = b - vec2(p_inset * 0.19, p_pitch * 0.125);
  float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.009;
  float smear = min(0.18 * p_pitch, p_blur + 0.36 * abs(p_jump));
  float spill = halo(max(d - 0.55 * smear, 0.0), 0.016 + 1.25 * p_blur);
  float hot = halo(max(d + 0.45 * smear, 0.0), 0.008 + 0.7 * p_blur);
  float trail = halo(max(b.x - 0.2 * p_inset, 0.0), p_blur + 0.012)
              * halo(max(b.y - 0.14 * p_pitch, 0.0), 1.65 * smear);
  float streak = 0.65 + 0.32 * sin(q.y * 4.8 + sign(q.x) * 1.7 + PLAY * 6.28);
  return vec4(mix(c1, c0, hot), (0.32 * spill + 0.42 * hot + 0.26 * trail) * streak);
}`,
});
