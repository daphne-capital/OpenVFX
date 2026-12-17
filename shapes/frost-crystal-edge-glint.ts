import { defineShape } from '../core/define.ts';

// A hexagonal spear with paired side shoots. Track the local coordinates of the
// nearest face so the bevels break the reflection at each branching point.
export const fernIce = defineShape({
  name: 'frost-edge-fern',
  about: 'Paired facets and smaller shoots on a frost crystal.',
  params: { girth: 0.17, reach: 0.68, sheen: 0 },
  glsl: `
float lance(vec2 q, float h, float w) {
  return max(max(-q.y, abs(q.x)-w*(0.7+0.3*q.y/h)),
             abs(q.x)*0.86 + (q.y-h)*0.51);
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.91);
  float w = p_girth;
  float d = lance(q, 1.82, w);
  float face = q.x / w;
  float rim = 1.82 - q.y;
  for(int i=0; i<3; i++) {
    vec2 b = vec2(abs(q.x), q.y-0.18-0.38*float(i));
    vec2 twig = vec2(0.61*b.x-0.792*b.y, 0.792*b.x+0.61*b.y);
    float h = p_reach*(1.28-0.29*float(i));
    float bw = w*(0.74-0.105*float(i));
    float bd = lance(twig, h, bw);
    if (bd < d) {
      d = bd;
      face = sign(q.x)*twig.x/bw;
      rim = h-twig.y;
    }
  }
  vec3 ice = mix(c1,c0,step(0.0,face));
  ice = mix(ice, c2, max(step(0.58, face),step(rim, w*1.5)));
  float gleam = 1.0-smoothstep(0.0,0.26,abs(q.y-0.45*q.x-p_sheen));
  ice = mix(ice,c2,gleam);
  return vec4(inked(ice,d*1.8), fillw(d,0.2));
}`,
});

export const frostStar = defineShape({
  name: 'frost-edge-star',
  about: 'An ice reflection with a sharp cross and a second, shorter pair of rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    uv *= 1.25;
    vec2 a = sqrt(abs(uv));
    vec2 b = sqrt(abs(vec2(uv.x+uv.y, uv.x-uv.y)*0.707));
    float d = min(a.x+a.y*1.12-0.955, b.x+b.y-0.59);
    float rays = max(min(abs(uv.x),abs(uv.y))-0.45*PIXEL, length(uv)-0.78);
    float body = fillw(min(d,rays),0.28)*(1.0-smoothstep(0.87,1.05,length(uv)));
    float glow = halo(length(uv),0.78)*EDGE;
    return vec4(mix(c0,c1,body),max(body,glow));
  }`,
});
