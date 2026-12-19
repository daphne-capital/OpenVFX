import { defineShape } from '../core/define.ts';

export const cloneChamber = defineShape({
  name: 'clone-chamber', about: 'Glass cylinder with bevelled collars, rails and a small power indicator.',
  params: { lamp: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float barrel = max(a.x - 0.84, a.y - 0.83);
  float cap = max(a.x - 0.94 + max(0.0, a.y - 0.9) * 2.7, abs(a.y - 0.85) - 0.115);
  float d = min(barrel, cap);
  float side = smoothstep(0.55, 0.83, a.x);
  vec3 glass = mix(0.17 * c0, 0.5 * c0, side);
  glass += c1 * (0.12 + 0.31 * stroke(a.x - 0.79, 0.041));
  vec3 metal = c0 * (0.3 + 0.38 * (1.0 - a.x));
  float band = max(abs(a.y - 0.839) - 0.066, a.x - 0.84);
  metal = mix(metal, c1 * (0.9 - 0.32 * a.x), fillw(band, 0.12));
  metal = mix(metal, c0 * 0.42, 0.86 * stroke(a.y - 0.766, 0.031));
  metal = mix(metal, c1, 0.44 * stroke(a.y - 0.922, 0.015));
  float led = max(a.x - 0.33, abs(a.y - 0.84) - 0.024);
  metal = mix(metal, mix(c1 * 0.38, c2, p_lamp), fillw(led, 0.05));
  float bolt = length(vec2(a.x - 0.68, (a.y - 0.84) * 2.65)) - 0.052;
  metal = mix(metal, c1, fillw(bolt, 0.07));
  return vec4(inked(mix(glass, metal, fillw(cap, 0.13)), d), fillw(d, 0.2));
}`,
});

export const cloneLight = defineShape({
  name: 'clone-light', about: 'A rising lamp front beneath a curved, rippling liquid surface.',
  params: { charge: 0, phase: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float water = 0.65 + 0.08 * x * x + 0.016 * sin(uv.x * 6.0 + T * (3.0 - p_calm * 2.5) + p_phase);
  float d = max(x - 0.739, max(uv.y - water, -uv.y - 0.738));
  float front = mix(-0.88, 0.96, p_charge);
  float reach = uv.y - front + 0.09 * x * x;
  float pilot = smoothstep(0.0, 0.24, p_charge);
  float lit = mix(0.32 * pilot + (1.0 - 0.32 * pilot) * (1.0 - smoothstep(-0.16, 0.11, reach)), p_charge, p_calm);
  vec3 fluid = mix(c0, c1, 0.72 * smoothstep(0.25, 0.74, x));
  fluid *= 0.94 - 0.29 * (uv.y + 0.35);
  float pool = 1.0 - smoothstep(-0.74, -0.45, uv.y);
  fluid = mix(fluid, c2, 0.48 * pool + 0.34 * halo(abs(reach), 0.14) * (1.0 - p_calm));
  float reflection = stroke(uv.x + 0.644, 0.047) * (0.45 + 0.55 * smoothstep(-0.2, 0.52, uv.y));
  float lip = stroke(uv.y - water + 0.018, 0.036);
  fluid *= 1.0 - 0.37 * smoothstep(0.52, 0.74, x);
  fluid = mix(fluid, c2, 0.8 * max(lip, reflection));
  float power = smoothstep(0.0, 0.13, p_charge);
  return vec4(fluid * lit, fillw(d, 0.09) * power);
}`,
});

export const cloneSuit = defineShape({
  name: 'clone-suit', about: 'Floating pressure suit with a visor, shoulder yoke and breathing tube.',
  params: { charge: 0, phase: 0, calm: 0, stature: 1 },
  glsl: `float limb(vec2 p, vec2 a, vec2 b, float r, float endR) {
  vec2 v = b - a;
  float s = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0);
  return length(p - a - s * v) - mix(r, endR, s);
}
vec4 shape(vec2 uv) {
  float drift = 0.055 * (1.0 - p_calm) * sin(T * 3.7 + p_phase);
  vec2 p = vec2(uv.x, uv.y * 2.65 - drift) / p_stature;
  vec2 a = vec2(abs(p.x), p.y);
  float helm = length((p - vec2(0.0, 1.18)) * vec2(1.0, 0.84)) - 0.222;
  float neck = max(a.x - 0.11, abs(a.y - 0.91) - 0.2);
  float chest = limb(a, vec2(0.0, 0.6), vec2(0.0, 0.04), 0.291, 0.187);
  float pelvis = limb(a, vec2(0.0, 0.04), vec2(0.0, -0.21), 0.19, 0.226);
  float arm = limb(a, vec2(0.296, 0.66), vec2(0.442, 0.2), 0.116, 0.077);
  arm = min(arm, limb(a, vec2(0.442, 0.2), vec2(0.49, -0.29), 0.087, 0.059));
  arm = min(arm, length((a - vec2(0.495, -0.33)) * vec2(1.0, 0.64)) - 0.07);
  float leg = limb(a, vec2(0.124, -0.29), vec2(0.163, -0.89), 0.135, 0.084);
  leg = min(leg, limb(a, vec2(0.163, -0.89), vec2(0.13, -1.44), 0.102, 0.063));
  leg = min(leg, limb(a, vec2(0.13, -1.43), vec2(0.188, -1.54), 0.073, 0.081));
  float body = min(min(helm, neck), min(min(chest, pelvis), min(arm, leg)));
  float tube = max(abs(p.x - 0.125 * sin((p.y - 1.33) * 6.0)) - 0.029, abs(p.y - 1.69) - 0.32);
  float d = min(body, tube);
  vec3 suit = c0 * (0.17 + 0.17 * smoothstep(-0.2, 0.2, p.x));
  suit = mix(suit, c1, 0.46 * smoothstep(-0.052, 0.0, body));
  float visor = max(a.x - 0.173, abs(p.y - 1.19 + a.x * 0.19) - 0.044);
  float yoke = max(a.x - 0.24, abs(p.y - 0.47 - a.x * 0.54) - 0.037);
  suit = mix(suit, c2, fillw(min(visor, yoke), 0.045));
  float reveal = 1.0 - smoothstep(-0.1, 0.05, uv.y - mix(-0.98, 0.82, p_charge));
  float power = smoothstep(0.0, 0.2, p_charge);
  float brightness = mix(0.33 + 0.67 * reveal, p_charge, p_calm);
  return vec4(inked(suit * brightness, d * 2.0), fillw(d, 0.07) * power);
}`,
});

export const cloneAir = defineShape({
  name: 'clone-air', about: 'Paired aerator channels recirculating bubbles inside the glass.',
  params: { phase: 0, calm: 0, bubbles: 5, charge: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cycle = (uv.y + 0.68) / 1.28;
  float lane = step(0.0, uv.x);
  float row = cycle * p_bubbles - T * (1.8 - 1.55 * p_calm) + p_phase + lane * 1.73;
  float seed = sin(floor(row) * 33.9 + p_phase + lane);
  float x = 0.56 + 0.085 * sin(cycle * 9.0 + seed * 5.0 + p_phase);
  vec2 q = vec2(abs(uv.x) - x, (fract(row) - 0.5) * 3.392 / p_bubbles);
  float radius = (0.081 + 0.028 * seed) * smoothstep(0.0, 0.1, cycle) * (1.0 - smoothstep(0.91, 1.0, cycle));
  float ring = abs(length(q) - radius * 0.65) - radius * 0.35;
  float limit = min(cycle, min(1.0 - cycle, p_charge - cycle));
  return vec4(mix(c1 * 0.3, c0, smoothstep(-0.022, 0.017, q.y)), fillw(max(ring, -limit), 0.044));
}`,
});
