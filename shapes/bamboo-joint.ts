import { defineShape } from '../core/define.ts';

export const nodeFlame = defineShape({
  name: 'bamboo-node-flame',
  about: 'A small flame folding back on itself as the hot gas escapes.',
  params: { sway: 0, width: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = SEED * 6.28 + T * 13.0;
  float h = (uv.y + 0.58) / (1.28 + 0.12 * sin(phase));
  float t = clamp(h, 0.0, 1.0);
  float bend = t * (p_sway + 0.16 * sin(phase - t * 5.0) + 0.07 * sin(2.0*phase + 8.0*t));
  float x = abs(uv.x - bend);
  float belly = sqrt(max(0.0, 4.0*t*(1.0-t)));
  float radius = p_width * belly * (0.6 - 0.54*t) * (0.91 + 0.09*sin(phase + 14.0*t));
  float d = max(x - radius, max(-h, h - 1.0));
  vec3 rgb = mix(c1, c2, smoothstep(0.48, 0.96, t));
  rgb = mix(rgb, c0, 1.0 - smoothstep(-0.04, 0.045, x - radius*0.65 + 0.33*t*t));
  return vec4(inked(rgb, d), fillw(d, 0.19));
}`,
});

export const bambooJoint = defineShape({
  name: 'bamboo-joint',
  about: 'A hollow cane with raised nodes, longitudinal fibres and a splitting diaphragm.',
  params: { split: 0, heat: 0.5, lean: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.12;
  float y = uv.y * 1.36 - p_lean * x;
  float side = sign(x);
  float open = p_split;
  y += open * (0.12 + 0.49 * side) * (1.0 - abs(x));
  float ax = abs(x) - open * 0.075;
  float node = min(abs(ax - 0.048), abs(ax - 0.59));
  float ridge = 1.0 - smoothstep(0.016, 0.051, node);
  float r = 0.48 + 0.077 * ridge + 0.030 * cos(11.6 * ax);
  float edge = abs(y) - r;
  float mouth = length(vec2((ax - 0.816) * 5.0, y)) - r;
  float d = max(edge, min(ax - 0.816, mouth));
  float tooth = 0.046 * sin(14.0*y + 3.0*PLAY) + 0.021 * sin(38.0*y);
  float crack = abs(x - tooth) - open * (0.078 + 0.06 * (y + 0.5));
  d = max(d, mix(-0.6, -crack, smoothstep(0.0, 0.15, open)));
  float grain = sin(77.0*y + sin(7.0*x) + 2.0*PLAY);
  float shine = 1.0 - smoothstep(0.02, 0.24, abs(y - 0.21));
  vec3 cane = mix(c1, c0, 0.23 + 0.14*y + 0.07*grain + 0.35*shine);
  cane *= 0.47 + 0.44 * smoothstep(-0.44, 0.25, y);
  float seam = abs(node + 0.012*y);
  cane = mix(cane, c1 * 0.35, 1.0 - smoothstep(0.032, 0.048, seam));
  cane = mix(cane, mix(c0,c2,0.26), 1.0 - smoothstep(0.014, 0.026, seam));
  if (x > 0.65) {
    cane = mix(cane, c2, 1.0 - smoothstep(-0.07, -0.025, mouth));
    cane = mix(cane, c1 * 0.22, 1.0 - smoothstep(-0.18, -0.12, mouth));
  }
  float ember = (1.0 - smoothstep(0.0, 0.15, abs(crack))) * p_heat;
  cane = mix(cane, c0, ember);
  cane = mix(cane, c2, p_heat * (1.0 - smoothstep(0.034, 0.081, abs(crack))));
  return vec4(inked(cane, d), fillw(d, 0.22));
}`,
});
