import { defineShape } from '../core/define.ts';

// The same lobes form both the billow and the ice. The advancing edge changes
// their distance metric and grows tapered ice teeth from the underside.
export const freezingBank = defineShape({
  name: 'freezing-bank',
  about: 'A bank of vapour turning to bevelled ice from one side to the other.',
  params: { front: 0, teeth: 0.5, side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float front = p_front - q.x - 0.24 * q.y - 0.08 * sin(q.y * 18.0);
  float frost = smoothstep(-0.08, 0.08, front);
  vec2 a = abs(q - vec2(-0.12, 0.18));
  vec2 b = abs(q - vec2(0.31, 0.09));
  vec2 c = abs(q - vec2(-0.54, -0.03));
  vec2 e = abs(q - vec2(0.61, -0.09));
  vec2 facet = vec2(0.72, 0.72);
  float vapour = min(min(length(a)-0.46, length(b)-0.34), min(length(c)-0.33, length(e)-0.27));
  float ice = min(min(max(max(a.x,a.y),dot(a,facet))-0.44, max(max(b.x,b.y),dot(b,facet))-0.33),
                  min(max(max(c.x,c.y),dot(c,facet))-0.32, max(max(e.x,e.y),dot(e,facet))-0.26));
  float d = min(mix(vapour,ice,frost), length(vec2(max(abs(q.x)-0.49,0.0),q.y+0.14))-0.23);
  float tooth = min(abs(q.x+0.39) + 0.44 * (-q.y-0.33) - 0.31*p_teeth,
                    abs(q.x-0.29) + 0.45 * (-q.y-0.33) - 0.25*p_teeth);
  tooth = min(tooth, abs(q.x+0.04) + 0.42 * (-q.y-0.33) - 0.17*p_teeth);
  d = min(d, max(q.y+0.28, tooth + 0.38*(1.0-frost)));
  float crest = smoothstep(0.0,0.12, vapour+0.13) * smoothstep(-0.12,0.29,q.y);
  vec3 gas = mix(c1,c0,smoothstep(-0.34,0.35,q.y));
  gas = mix(gas,c2,0.48*crest);
  float cut = q.x + 0.67*q.y;
  float planes = step(0.0,q.y-0.26*q.x) * 0.33 + 0.27*step(0.32,fract(cut*1.65+0.3));
  vec3 crystal = mix(c1,c2,0.28+planes);
  crystal = mix(crystal,c0,0.65*step(0.26,q.y+0.32*q.x) + 0.28*step(0.9,fract(cut*1.65+0.3)));
  crystal = mix(crystal,c2,0.85*smoothstep(-0.11,-0.055,d));
  vec3 col = mix(gas,crystal,frost);
  col = mix(col,c2,1.0-smoothstep(0.01,0.105,abs(front)));
  return vec4(inked(col,d),fillw(d,0.52));
}`,
});

export const hoarfrostStar = defineShape({
  name: 'hoarfrost-star',
  about: 'Six forked ice branches with a cut jewel at their junction.',
  params: { width: 0.065 },
  glsl: `vec4 shape(vec2 uv) {
  float a = abs(mod(atan(uv.x,uv.y)+0.523599,1.047198)-0.523599);
  vec2 q = length(uv)*vec2(sin(a),cos(a));
  vec2 twig = q - vec2(0.0,0.42);
  vec2 axis = vec2(0.73,0.6834);
  float d = min(length(q-vec2(0.0,clamp(q.y,0.0,0.84)))-p_width,
                length(twig-axis*clamp(dot(twig,axis),0.0,0.34))-p_width*0.82);
  d = min(d,q.y-0.225);
  vec3 col = mix(c0,c1,smoothstep(-0.065,0.025,d));
  col = mix(col,c2,1.0-smoothstep(0.08,0.14,q.y));
  return vec4(inked(col,d*1.7),fillw(d,0.16));
}`,
});
