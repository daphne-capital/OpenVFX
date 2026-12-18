import { defineShape } from '../core/define.ts';

// Both corners follow the tilted seam as the lids close over the stationary iris.
export const watchfulEye = defineShape({
  name: 'watchful-eye',
  about: 'Pointed eyelids with a foreshortened iris, slit pupil and reflected pin of light.',
  params: { side: 1, open: 0.4, tilt: 0.21, gaze: 0, iris: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side / 0.88;
  float bow = 1.0 - x*x;
  float y = uv.y - p_tilt*x;
  float seam = 0.078 - 0.045*smoothstep(0.0, 0.22, p_open);
  float edge = max(y - bow*(seam + 0.84*p_open), -y - bow*(seam + 1.16*p_open));
  edge = max(edge, (abs(x)-1.0)*0.85);
  vec2 q = uv - vec2(p_gaze - p_side*0.073, -0.035);
  float radial = length(q*vec2(1.12, 1.0)) / p_iris;
  vec3 white = mix(c0, c2, 0.48*smoothstep(0.04, 0.35, -y));
  vec3 lens = mix(c1, c2, smoothstep(-0.2, 0.28, -q.y));
  lens = mix(lens, c1*0.32, smoothstep(0.74, 0.90, radial));
  vec3 eye = mix(white, lens, fillw((radial-1.0)*p_iris, 0.22));
  float slit = abs(q.x) + 0.76*q.y*q.y/p_iris - p_iris*0.33;
  eye = mix(eye, c1*0.12, fillw(slit, 0.13));
  float glint = length(q - p_iris*vec2(-0.27, 0.31)) - 0.215*p_iris;
  eye = mix(eye, c0*1.35, fillw(glint, 0.09));
  eye = mix(eye, c1, smoothstep(-0.085, -0.046, edge));
  return vec4(inked(eye, edge), fillw(edge, 0.25));
}`,
});
