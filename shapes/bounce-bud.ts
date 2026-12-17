import { defineShape } from '../core/define.ts';

/** A little seed with two floppy leaf ears. The feet share a baseline at y = -0.72. */
export const bounceBud = defineShape({
  name: 'bounce-bud',
  about: 'A smiling seed creature with two leaf ears, a bib and tucked feet.',
  params: { flop: 0, blink: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 ear = q - vec2(0.28, 0.38);
  float tilt = 0.36 + p_flop * 0.68;
  ear = vec2(ear.x * cos(tilt) - ear.y * sin(tilt), ear.x * sin(tilt) + ear.y * cos(tilt));
  float leaf = length((ear - vec2(0.0, 0.18)) * vec2(1.0, 0.46)) - 0.156;
  float foot = length((q - vec2(0.36, -0.57)) * vec2(0.75, 1.0)) - 0.15;
  float body = length(vec2(q.x * (0.88 + 0.12 * q.y), q.y + 0.04)) - 0.627;
  float edge = min(body, min(foot, leaf));
  vec3 paint = mix(c1, c2, fillw(leaf + 0.075, 0.1));
  paint = mix(paint, c2, fillw(foot, 0.15));
  vec3 coat = mix(c1, c0, smoothstep(-0.53, 0.06, q.y - uv.x * 0.21));
  float bib = length((q - vec2(0.0, -0.53)) * vec2(0.72, 1.0)) - 0.3;
  coat = mix(coat, c2, fillw(bib, 0.35));
  paint = mix(paint, coat, fillw(body, 0.6));
  float cheek = length((q - vec2(0.43, -0.105)) * vec2(0.62, 1.0)) - 0.068;
  paint = mix(paint, c2, fillw(cheek, 0.08));
  vec2 eye = q - vec2(0.238, 0.066);
  float pupil = length(vec2(eye.x, max(0.0, abs(eye.y) - 0.053 * (1.0 - p_blink)))) - 0.077;
  float smile = length(vec2(q.x, uv.y + 0.141 - 4.1 * q.x * q.x) * vec2(0.29, 1.0)) - 0.04;
  paint = mix(paint, c1 * 0.14, fillw(min(pupil, smile), 0.09));
  float shine = length(eye - vec2(-0.018, 0.047)) - 0.029;
  paint = mix(paint, c2, fillw(shine, 0.04) * (1.0 - p_blink));
  return vec4(inked(paint, edge), fillw(edge, 0.55));
}`,
});
