import { defineShape } from '../core/define.ts';

export const hallwayCone = defineShape({
  name: 'hallway-cone',
  about: 'Diverging reflector spill with a hot axial lobe, broken side rays and an oval termination.',
  thin: 'aperture',
  params: { focus: 0.4, charge: 1, phase: 0, aperture: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.x + 0.96) / 1.78;
  if (p_aperture < 0.025) return vec4(c0, 0.0);
  float w = mix(0.075, 0.78, clamp(t, 0.0, 1.0)) * p_aperture;
  float y = uv.y / w;
  float r = abs(y);
  float cap = length(vec2(max(0.0, uv.x - 0.82) / 0.15, y));
  float d = max(-0.96 - uv.x, (cap - 1.0) * w);
  float side = abs(r - 0.83);
  float streaks = smoothstep(0.45, 0.95, vnoise(vec2(y * 14.0 + p_phase, 0.8 * t)));
  float field = 1.0 - smoothstep(p_focus * 0.45, p_focus + 0.24, r);
  float rim = halo(side, 0.075);
  float lobe = field * (1.0 - 0.56 * t) + 0.16 * streaks + 0.15 * rim;
  vec3 rgb = mix(c1, c0, clamp(0.24 + lobe - 0.27 * t, 0.0, 1.0));
  rgb = mix(rgb, c2, (1.0 - smoothstep(0.0, 0.62, t)) * field);
  float a = fillw(d, 0.55);
  if (EDGE > 0.2) {
    a *= (0.29 + 0.69 * lobe) * (1.0 - 0.37 * t) * p_charge;
  } else {
    a *= fillw((r - 0.94) * w, 0.25);
    rgb = mix(rgb, c0, 0.38 * rim);
  }
  return vec4(rgb, a);
}`,
});

export const pocketTorch = defineShape({
  name: 'hallway-pocket-torch',
  about: 'A ridged short grip, raised thumb switch and flared metal reflector in profile.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float grip = max(abs(x + 0.29) - 0.64, abs(y) - 0.43);
  float head = max(abs(x - 0.54) - 0.4, abs(y) - mix(0.44, 0.83, smoothstep(0.14, 0.62, x)));
  float button = max(abs(x + 0.17) - 0.16, abs(y - 0.5) - 0.12);
  float d = min(min(grip, head), button);
  float ribs = step(0.6, fract(x * 7.5)) * step(x, -0.35);
  float lip = 1.0 - smoothstep(0.035, 0.06, abs(x - 0.77));
  vec3 rgb = mix(c1, c0, (0.3 + 0.6 * smoothstep(-0.4, 0.45, y)) * (1.0 - ribs * 0.62));
  rgb = mix(rgb, c2, max(lip, fillw(button, 0.1)));
  return vec4(inked(rgb, d), fillw(d, 0.32));
}`,
});
