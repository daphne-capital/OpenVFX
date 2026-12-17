import { defineShape } from '../core/define.ts';

export const treeCast = defineShape({
  name: 'tree-cast',
  about: 'A forked trunk and broken, wind-stirred masses of leaf shadow anchored at the root.',
  params: { layer: 0, trunk: 1, foliage: 1, scale: 1, tint: 1, gust: 0, rustle: 0, shade: 1 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float w, float tip) {
  vec2 v = b-a;
  float t = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-v*t) - mix(w,tip,t)*p_trunk*1.13;
}
float crown(vec2 q, float k) {
  float d = length((q-vec2(-0.1,1.37))*vec2(0.88,1.0))-0.29*k;
  d = min(d,length(q-vec2(0.28,1.31))-0.27*k);
  d = min(d,length(q-vec2(-0.43,1.15))-0.255*k);
  d = min(d,length(q-vec2(0.55,1.02))-0.245*k);
  d = min(d,length(q-vec2(-0.58,0.86))-0.205*k);
  return min(d,length(q-vec2(0.05,1.06))-0.18*k);
}
vec4 shape(vec2 uv) {
  if (p_scale < 0.002) return vec4(0.0);
  vec2 q = (uv+vec2(0.0,0.86))/p_scale;
  q.x += p_gust*0.026*q.y*q.y;
  float d;
  vec3 rgb;
  if (p_layer < 0.5) {
    vec2 fork = vec2(-0.042,0.49);
    vec2 split = vec2(0.07,0.82);
    d = limb(q,vec2(0.0,0.025),fork,0.085,0.048);
    d = min(d,limb(q,fork,split,0.058,0.038));
    d = min(d,limb(q,split,vec2(-0.17,1.37),0.04,0.009));
    d = min(d,limb(q,split,vec2(0.32,1.37),0.033,0.012));
    d = min(d,limb(q,fork,vec2(-0.38,0.71),0.042,0.025));
    d = min(d,limb(q,vec2(-0.38,0.71),vec2(-0.6,0.88),0.027,0.01));
    d = min(d,limb(q,vec2(-0.38,0.71),vec2(-0.45,1.15),0.025,0.008));
    d = min(d,limb(q,vec2(0.012,0.63),vec2(0.37,0.8),0.041,0.022));
    d = min(d,limb(q,vec2(0.37,0.8),vec2(0.61,1.08),0.026,0.01));
    d = min(d,limb(q,vec2(0.37,0.8),vec2(0.29,1.23),0.023,0.008));
    d = min(d,limb(q,vec2(-0.016,0.16),vec2(-0.23,-0.018),0.057,0.012));
    d = min(d,limb(q,vec2(-0.01,0.1),vec2(0.21,0.022),0.063,0.016));
    d = min(d,length(q*vec2(0.49,1.35))-0.08);
    rgb = mix(c1,c0,0.3);
  } else {
    vec2 leaf = q + vec2(PLAY*4.0, p_rustle*0.028);
    float noise = vnoise(leaf*13.0)*0.115 + vnoise(leaf*34.0)*0.08 - 0.097;
    float cloud = crown(q,p_foliage);
    if (p_layer < 1.5) {
      d = cloud + noise + 0.048;
      rgb = mix(c1,c0,0.32);
    } else {
      d = max(cloud+noise,0.033-vnoise(leaf*22.0)*0.07);
      rgb = mix(c0,c2,0.54);
    }
  }
  float edge = d*p_scale;
  vec3 shade = mix(vec3(dot(rgb,vec3(0.33))),rgb,p_tint);
  return vec4(inked(shade*p_tint,edge*4.0),fillw(edge,0.19)*p_shade);
}`,
});
