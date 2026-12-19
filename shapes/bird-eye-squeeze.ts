import { defineShape } from '../core/define.ts';

export const birdEyeSqueeze = defineShape({
  name: 'bird-eye-squeeze',
  about: 'Feathered facial discs and a matched pair of lids that occlude round irises and gather into creases.',
  params: { layer: 0, eye: 0.245, pupil: 0.68, pinch: 0.33, bill: 1, crest: 0.19, close: 0, press: 0, gaze: 0, nod: 0 },
  glsl: `float feather(vec2 v, vec2 root, vec2 tip, float r) {
  vec2 axis = tip - root;
  float t = clamp(dot(v - root, axis) / dot(axis, axis), 0.0, 1.0);
  return length(v - root - t * axis) - r * (1.0 - t * t);
}
vec4 shape(vec2 uv) {
  vec2 v = vec2(abs(uv.x), uv.y + p_nod + 0.015);
  vec2 socket = v - vec2(0.344, 0.055 - p_nod * 0.38);
  if (p_layer < 0.5) {
    float cap = length(v * vec2(0.91, 1.03)) - 0.75;
    float ear = feather(v, vec2(0.46, 0.38), vec2(0.748, 0.56 + p_crest), 0.213);
    float fluff = feather(v, vec2(0.65, -0.075), vec2(0.89, -0.18 + 0.05*p_press), 0.148);
    float d = min(min(cap, ear), fluff);
    float brow = v.y - 0.44 - 0.22 * v.x;
    vec3 col = mix(c1 * 0.6, c0, smoothstep(-0.64, 0.56, v.y));
    col = mix(col, c1 * 0.56, fillw(max(-ear - 0.095, brow), 0.18) * 0.46);
    float plume = min(feather(v, vec2(0.102, 0.546), vec2(0.02, 0.339), 0.055),
                      feather(v, vec2(0.249, 0.554), vec2(0.181, 0.428), 0.04));
    col = mix(col, c2, fillw(plume, 0.06));
    return vec4(inked(col, d * 1.6), fillw(d, 0.3));
  }
  if (p_layer < 1.5) {
    vec2 a = socket + vec2(0.014, 0.058 - 0.04 * p_press);
    float disc = length(a * vec2(1.0, 0.85 + 0.055 * p_press)) - 0.408;
    float bib = length((v + vec2(0.0, 0.213)) * vec2(0.97, 0.88)) - 0.35;
    float d = min(disc, bib);
    float lightness = max(c1.r, max(c1.g, c1.b));
    float mask = (0.28 + 0.62 * smoothstep(-0.44, 0.05, a.y)) * smoothstep(0.2, 0.85, lightness);
    vec3 col = mix(c0, c1, mask);
    float spots = min(feather(a, vec2(0.152,-0.26), vec2(0.118,-0.35), 0.031),
                      feather(a, vec2(0.235,-0.206), vec2(0.215,-0.294), 0.027));
    col = mix(col, c2, 0.79 * fillw(spots, 0.05));
    col = mix(col, c0 * 0.72, 0.68 * fillw(-d - 0.04, 0.08));
    return vec4(inked(col, 3.0 * d), fillw(d, 0.15));
  }
  // The iris stays round. Two edges move towards a common curved seam instead of scaling the pupil.
  vec2 q = socket / p_eye;
  float x = q.x / (1.0 - 0.105 * p_press);
  float span = sqrt(max(0.0, 1.0 - x*x));
  float arc = p_pinch * p_press * (1.0 - x*x) - 0.17 * p_close;
  float space = (1.0 - p_close) * span;
  float upper = arc + space - 0.2 * p_close * space;
  float lower = arc - space;
  float aperture = max(abs(x) - 1.0, max(q.y - upper, lower - q.y));
  if (p_layer < 2.5) {
    vec2 iris = q - vec2(-0.045 + sign(uv.x)*p_gaze, -0.085 * p_close);
    float r = length(iris);
    vec3 col = c0 * (0.88 + 0.24 * smoothstep(0.1, 0.85, -q.y));
    col *= 1.0 - 0.44 * smoothstep(0.05, 0.92, q.y);
    col = mix(col, c1 * 0.115, fillw((r - p_pupil)*p_eye, 0.09));
    vec2 shine = iris * vec2(sign(uv.x), 1.0);
    float glint = min(length(shine - vec2(-0.225,0.28)) - 0.162, length(shine - vec2(0.162,0.04)) - 0.067);
    vec3 gleam = max(c2, c0 * 1.2);
    col = mix(col, gleam, fillw(glint * p_eye, 0.048));
    return vec4(col, fillw(aperture * p_eye, 0.075) * smoothstep(0.0, 0.025, 1.0 - p_close));
  }
  if (p_layer < 3.5) {
    float rim = (abs(aperture) - 0.093 - 0.043*p_press) * p_eye;
    float tuck = feather(q, vec2(0.84, -0.11), vec2(1.27, -0.385), 0.086 * p_press);
    float lash = feather(q, vec2(0.85, -0.075), vec2(1.27, 0.18 + 0.16*p_press), 0.09);
    float d = min(rim, min(lash, tuck + 0.04 * (1.0 - p_press)) * p_eye);
    vec3 col = mix(c0 * 0.16, c1 * 0.36, smoothstep(1.0, 1.3, q.x));
    return vec4(col, fillw(d, 0.064));
  }
  float offset = 0.165 + 0.62 * (p_eye - 0.19) + 0.105 * (p_bill - 1.0);
  vec2 b = (v + vec2(0.0, offset + 0.35*p_nod)) / p_bill;
  float ridge = length(b*vec2(1.0, 1.23)) - 0.148;
  float hook = max(b.x - 0.134 - b.y * 0.51, b.y);
  float d = min(ridge, hook) * p_bill;
  vec3 col = mix(c0, c0*0.55 + c1*0.11, smoothstep(-0.02, 0.024, uv.x));
  col = mix(col, c2, 0.68 * fillw(length((b-vec2(0.0,0.041))*vec2(0.6,1.0))-0.032, 0.04));
  return vec4(inked(col, d * 1.9), fillw(d, 0.11));
}`,
});
