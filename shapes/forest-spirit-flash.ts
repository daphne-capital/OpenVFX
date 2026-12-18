import { defineShape } from '../core/define.ts';

// A seedling with a heart-shaped hood, a pair of cotyledons and little dancing limbs.
export const seedling = defineShape({
  name: 'forest-seedling',
  about: 'A leaf spirit stretches its arms as its two crown leaves open.',
  params: { unfurl: 1, reach: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float head = length((q - vec2(0.045, 0.16)) * vec2(0.9, 1.0)) - 0.343;
  float coat = length(vec2(q.x * 1.25, (q.y + 0.31) * 0.83)) - 0.244;
  vec2 arm = q - vec2(0.15, -0.25);
  vec2 elbow = vec2(0.246, p_reach);
  float hand = length(arm - elbow * clamp(dot(arm, elbow)/dot(elbow, elbow), 0.0, 1.0)) - 0.068;
  vec2 leg = q - vec2(0.086, -0.45);
  vec2 stepDir = vec2(0.05, -0.23 + 0.048 * sign(uv.x));
  float foot = length(leg - stepDir * clamp(dot(leg, stepDir)/dot(stepDir, stepDir), 0.0, 1.0)) - 0.08;
  vec2 bud = q - vec2(0.0, 0.445);
  vec2 axis = vec2(0.23 + 0.26*p_unfurl, 0.43 - 0.12*p_unfurl);
  float t = dot(bud,axis)/dot(axis,axis);
  float vein = (bud.x*axis.y - bud.y*axis.x)/length(axis);
  float leaf = abs(vein) - 0.134*(1.0 - (2.0*t - 1.0)*(2.0*t - 1.0));
  float d = min(min(leaf, head), min(coat, min(hand, foot)));
  vec3 rgb = mix(c0, c1, smoothstep(-0.53, 0.23, q.y));
  rgb = mix(rgb, mix(c1, c2, smoothstep(-0.04, 0.025, vein)), fillw(leaf, 0.15));
  float maskD = length((q - vec2(0.052, 0.118)) * vec2(0.82, 1.14)) - 0.219;
  rgb = mix(rgb, c0, fillw(maskD, 0.3));
  float eye = length((q - vec2(0.129, 0.132))*vec2(1.0,0.61)) - max(0.052, PIXEL*0.52);
  rgb = mix(rgb, c2, fillw(eye, 0.074));
  float heart = abs(q.y + 0.315) + q.x*1.38 - 0.121;
  rgb = mix(rgb, c2, fillw(heart, 0.12));
  float aura = EDGE * 0.54 * halo(max(d, 0.0), 0.17);
  return vec4(inked(rgb, d*1.45), max(fillw(d,0.34), aura));
}`,
});

export const barefoot = defineShape({
  name: 'forest-barefoot',
  about: 'A curved bare sole with five diminishing toe lights and a hot heel.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float heel = length((q - vec2(0.045,-0.47)) * vec2(1.13,0.94)) - 0.282;
  float pad = length((q - vec2(-0.015,0.19)) * vec2(0.86,1.06)) - 0.322;
  float arch = length((q - vec2(0.116,-0.145)) * vec2(1.5,0.65)) - 0.248;
  float d = min(heel, min(pad,arch));
  for (int i = 0; i < 5; ++i) {
    float n = float(i);
    vec2 toe = vec2(-0.302 + 0.23*n - 0.013*n*n, 0.659 - 0.014*n*n);
    d = min(d, length((q - toe)*vec2(1.04,0.86)) - (0.116 - 0.014*n));
  }
  vec3 pigment = mix(c0, c1, smoothstep(-0.73,0.46,q.y));
  pigment = mix(pigment, c2, clamp(p_heat + 0.56*smoothstep(-0.087,0.0,d),0.0,1.0));
  return vec4(inked(pigment, d*1.8), max(fillw(d,0.24), EDGE*0.65*halo(max(d,0.0),0.156)));
}`,
});
