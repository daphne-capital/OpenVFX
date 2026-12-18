import { defineShape } from '../core/index.ts';

// A thin slice of mist. The lit edge breaks up where neighbouring folds part.
export const frostVeil = defineShape({
  name: 'cold-morning-veil',
  about: 'Uneven filaments of backlit mist between two eddies of air.',
  params: { phase: 0, ripple: 1, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float t = p_phase;
    float a = sin(5.3*x-t+1.1*sin(3.8*x+t));
    float b = sin(10.1*x-t+0.7*a);
    float y = uv.y - p_ripple*(0.24*a+0.093*b);
    float edge = max(0.0,1.0-x*x);
    float fold = 0.52+0.27*cos(7.0*x-t)+0.21*sin(12.0*x+t+1.6*a);
    float haze = vnoise(vec2(8.0*x+1.4*a,4.0*y+1.3*b)+PLAY*9.0);
    float w = edge*p_depth*(0.052+0.26*fold)*(0.58+0.88*haze);
    float d = abs(y)-w;
    float lip = abs(y-0.74*w)-0.16*w;
    float curl = abs(y+0.27+0.13*b)-w*0.31;
    vec3 base = mix(c0,c1,0.5+0.44*b);
    if (EDGE < 0.2) {
      float body = min(d+0.06, curl+0.033);
      return vec4(mix(base,c2,0.74*fillw(lip,0.04)),fillw(body,0.1));
    }
    float veil = halo(abs(y),w*1.84+0.04)*0.65;
    float seam = halo(abs(lip),0.055)*0.48*haze;
    float thread = halo(abs(curl),0.065)*0.25*fold;
    float alpha = (veil+seam+thread)*smoothstep(0.0,0.32,edge)*(0.38+0.62*fold);
    return vec4(mix(base,c2,seam),alpha);
  }`,
});

export const frostGlint = defineShape({
  name: 'cold-morning-glint',
  about: 'A suspended crystal with unequal, slender rays around a bright facet.',
  params: { ray: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float r = length(q);
    float facet = q.x+0.67*q.y-0.18;
    float vert = q.x + 0.14*q.y - 0.098*p_ray;
    float hor = q.y + 0.15*q.x - 0.078*p_ray;
    float d = min(facet,min(vert,hor));
    float light = fillw(d,0.14);
    vec3 tint = mix(c1,c0,smoothstep(0.0,0.42,r));
    if (EDGE > 0.2) light = max(light,0.48*halo(r,0.68));
    return vec4(tint,light);
  }`,
});
