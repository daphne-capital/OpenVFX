import { defineShape } from '../core/define.ts';

/** A cut-paper oak. Trace the outside of the joined limbs, not each twig separately. */
export const oakTrace = defineShape({
  name: 'oak-trace',
  about: 'A scalloped crown and hollow, tapering boughs eaten away by a broken diagonal edge.',
  params: { width: 0.028, cut: 1.4, grain: 16, bend: 0, crown: 1, paper: 0 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float foot, float tip) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - v*t) - mix(foot, tip, t);
}
float oakWood(vec2 q) {
  float d = limb(q, vec2(0.0,-0.696), vec2(-0.049,-0.29), 0.103,0.073);
  d = min(d, limb(q, vec2(-0.049,-0.29), vec2(0.035,0.12), 0.074,0.052));
  d = min(d, limb(q, vec2(0.035,0.12), vec2(-0.046,0.405), 0.052,0.032));
  d = min(d, limb(q, vec2(-0.046,0.405), vec2(0.055,0.656), 0.032,0.001));
  d = min(d, limb(q, vec2(-0.042,0.415), vec2(-0.228,0.568), 0.029,0.002));
  d = min(d, limb(q, vec2(0.018,0.103), vec2(0.236,0.315), 0.043,0.02));
  d = min(d, limb(q, vec2(0.236,0.315), vec2(0.29,0.535), 0.02,0.001));
  d = min(d, limb(q, vec2(0.23,0.31), vec2(0.424,0.38), 0.019,0.001));
  for (int i=0; i<2; i++) {
    float side = float(i)*2.0 - 1.0;
    vec2 p = vec2(q.x * side, q.y);
    d = min(d, limb(p, vec2(0.01,-0.643), vec2(0.32,-0.79), 0.084,0.005));
    d = min(d, limb(p, vec2(0.015,-0.7), vec2(0.128,-0.806), 0.058,0.005));
    p.y += side * (0.051 + p.x*0.064);
    d = min(d, limb(p, vec2(-0.022*side,-0.134), vec2(0.319,0.062), 0.062,0.036));
    d = min(d, limb(p, vec2(0.319,0.062), vec2(0.602,0.206), 0.036,0.002));
    d = min(d, limb(p, vec2(0.442,0.125), vec2(0.514,0.278), 0.021,0.001));
    d = min(d, limb(p, vec2(0.282,0.041), vec2(0.328,0.27), 0.033,0.015));
    d = min(d, limb(p, vec2(0.328,0.27), vec2(0.447,0.394), 0.015,0.001));
    d = min(d, limb(p, vec2(0.315,0.223), vec2(0.208,0.37), 0.018,0.001));
  }
  return d;
}
float oakCloud(vec2 p) {
  float d = length(p - vec2(-0.028,0.543)) - 0.321;
  d = min(d, length(p - vec2(-0.314,0.463)) - 0.271);
  d = min(d, length(p - vec2(0.3,0.451)) - 0.253);
  d = min(d, length(p - vec2(0.508,0.274)) - 0.243);
  d = min(d, length(p - vec2(-0.543,0.304)) - 0.202);
  d = min(d, length(p - vec2(-0.65,0.115)) - 0.18);
  d = min(d, length(p - vec2(0.65,0.049)) - 0.169);
  d = min(d, length(p - vec2(0.43,0.031)) - 0.183);
  d = min(d, length(p - vec2(-0.444,0.095)) - 0.198);
  return min(d, length(p - vec2(0.0,0.247)) - 0.371);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= p_bend * (q.y + 0.8) * 0.55;
  float wood = oakWood(q);
  float cloud = oakCloud(q) + 0.044 * (vnoise(q*19.0 + PLAY*8.0)-0.5);
  float w = max(p_width, PIXEL*0.68);
  float stem = abs(wood) - w*0.76;
  float rim = abs(cloud) - w*p_crown;
  // Leave a gap around each fork that crosses the fringe of the foliage.
  rim = max(rim, 0.034 - wood);
  float d = min(stem, rim);
  float erosion = uv.y + 0.48*uv.x - p_cut;
  erosion += (vnoise(uv*p_grain + PLAY*11.0)-0.5)*0.45;
  erosion += (vnoise(uv*p_grain*2.7 + 2.0)-0.5)*0.19;
  d = max(d, erosion*0.18);
  vec3 trunk = mix(c1,c0,smoothstep(-0.64,0.38,q.y));
  vec3 leaves = mix(c0,c2,smoothstep(-0.32,0.56,q.y-0.34*q.x));
  vec3 paint = mix(trunk, leaves, step(rim, stem));
  paint = mix(paint, c2, smoothstep(-0.22,0.0,erosion));
  float a = fillw(d,0.043);
  float shine = EDGE*0.44*halo(max(d,0.0),w*2.1)*(1.0-p_paper);
  return vec4(inked(paint,d*6.5), max(a,shine));
}`,
});
