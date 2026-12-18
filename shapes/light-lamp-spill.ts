import { defineShape } from '../core/define.ts';

// The end of the raised spout is the attachment point for the pour, at (0.88, 0.22).
export const oilLamp = defineShape({
  name: 'spill-oil-lamp',
  about: 'An engraved oil lamp with a curled handle, flared foot and long pouring lip.',
  params: { shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = uv + vec2(0.13, 0.025);
  float bowl = max((length(b / vec2(0.51, 0.31)) - 1.0) * 0.34, b.y - 0.13);
  float lid = max(length((b - vec2(0.0, 0.11)) * vec2(0.49, 1.0)) - 0.193, 0.13 - b.y);
  float knob = min(length(b - vec2(0.0, 0.355)) - 0.072, max(abs(b.x) - 0.037, abs(b.y - 0.3) - 0.06));
  float handle = abs(length((uv - vec2(-0.645, 0.105)) * vec2(1.0, 0.86)) - 0.205) - 0.047;
  float foot = max(abs(b.y + 0.36) - 0.088, abs(b.x) - 0.155 + 0.9 * (b.y + 0.36));
  float x = clamp((uv.x - 0.18) / 0.7, 0.0, 1.0);
  float axis = -0.06 + 0.28 * x * x;
  float spout = length(vec2(uv.x - 0.18 - 0.7*x, uv.y - axis)) - (0.16 - 0.105*x);
  float lip = length((uv - vec2(0.864, 0.21)) * vec2(1.0, 0.77)) - 0.071;
  float d = min(min(min(bowl, handle), min(lid, knob)), min(foot, min(spout, lip)));
  float reflection = smoothstep(-0.23, 0.22, b.y) * 0.75 + 0.19 * cos(10.0*b.x);
  vec3 metal = mix(c0, c1, clamp(reflection, 0.0, 1.0));
  float seam = abs(b.y - 0.13 + 0.17*b.x*b.x) - 0.029;
  float band = abs(b.y + 0.085 - 0.31*b.x*b.x) - 0.055;
  float filigree = abs(abs(b.y + 0.085 - 0.31*b.x*b.x) + 0.045*abs(sin(b.x*17.0)) - 0.051) - 0.015;
  float inlay = max(min(seam, max(band, filigree)), abs(b.x) - 0.465);
  float gleam = abs(b.x - p_shine + b.y*0.28) - 0.027;
  metal = mix(metal, c2, fillw(min(inlay, min(knob, lip)), 0.05));
  metal = mix(metal, c2, 0.65 * fillw(max(gleam, bowl), 0.06));
  return vec4(inked(metal, d*1.9), fillw(d, 0.14));
}`,
});

export const liquidMirror = defineShape({
  name: 'spill-liquid-mirror',
  about: 'A lobed pool of liquid light crossed by broken expanding reflections.',
  params: { phase: 0, wave: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001);
  float edge = 0.81 + 0.065*sin(5.0*a + p_phase) + 0.036*sin(8.0*a - p_wave);
  float d = r - edge;
  float ripple = abs(fract(2.5*r - p_wave + 0.04*sin(4.0*a)) - 0.5) - 0.066;
  float glint = max(ripple, 0.18 - cos(3.0*a + r*5.0));
  vec3 pool = mix(c1, c0, smoothstep(0.1, 0.79, r));
  pool = mix(pool, c1, smoothstep(-0.13, -0.065, d));
  pool = mix(pool, c2, max(fillw(glint, 0.04), 1.0-smoothstep(0.05, 0.35, r)));
  return vec4(inked(pool, d), fillw(d, 0.26));
}`,
});
