import { defineShape } from '../core/define.ts';

// Keep the crust pattern attached to the bead as it stretches and rounds off.
export const quenchBead = defineShape({
  name: 'quench-bead',
  about: 'A molten pear with a cooling skin that closes over the last hot seams.',
  params: { heat: 1, neck: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x *= 1.0 + p_neck * (0.48 + q.y);
  q.y += 0.15 * p_neck;
  float r = length(q);
  float d = r - 0.8;
  float grain = vnoise(q * 4.8 + PLAY * 19.0);
  float seam = abs(grain - 0.5);
  float front = length(q + vec2(0.08, -0.12)) + 0.38 * (grain - 0.5);
  float liquid = 1.0 - smoothstep(-0.075, 0.045, front + 0.24 - p_heat * 1.4);
  float vein = (1.0 - smoothstep(0.018, 0.08, seam)) * smoothstep(0.0, 0.38, p_heat);
  float rim = smoothstep(0.6, 0.79, r);
  vec3 shell = c1 * (0.3 + 0.41 * grain + 0.32 * rim);
  shell = mix(shell, c2, rim * (0.12 + 0.26 * max(0.0, -q.y + q.x)) * (1.0 - p_heat));
  vec3 melt = mix(c0, c2, (1.0 - smoothstep(0.05, 0.68, front)) * p_heat);
  vec3 col = mix(shell, melt, max(liquid, vein));
  float glint = length((q - vec2(-0.32, 0.37)) * vec2(0.74, 1.55));
  col = mix(col, c2, fillw(glint - 0.12, 0.12) * (0.54 + 0.46 * p_heat));
  return vec4(inked(col, d), fill(d));
}`,
});

export const quenchWake = defineShape({
  name: 'quench-wake',
  about: 'A water crest breaking into crescents as it spreads.',
  params: { radius: 0.6, width: 0.08, breakUp: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float wave = vnoise(n * 3.2 + PLAY * 21.0);
  float v = r - p_radius - (wave - 0.5) * 0.045;
  float w = p_width * (0.44 + 0.78 * wave + 0.32 * abs(n.y));
  float d = max(abs(v) - w * 0.5, p_breakUp - wave);
  vec3 col = mix(c0, c1, smoothstep(-0.4 * w, 0.42 * w + 0.0001, v));
  col = mix(col, c2, smoothstep(0.49, 0.78, wave) * smoothstep(-0.01, 0.02, v));
  return vec4(inked(col, d * 3.0), fillw(d, 0.14));
}`,
});
