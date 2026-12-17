import { defineShape } from '../core/define.ts';

export const iceLantern = defineShape({
  name: 'ice-lantern',
  about: 'A loop handle, flared cap and foot around a glass lamp with a moving wick flame.',
  params: { heat: 0.7, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float handle = abs(length(uv - vec2(0.0,0.61)) - 0.205) - max(0.039, PIXEL*0.55);
  float cap = max(abs(y-0.405)-0.145, x - 0.4 + (y-0.405)*1.16);
  float finial = max(abs(y-0.565)-0.052,x-0.14);
  float base = max(abs(y+0.634)-0.095,x-0.47-(y+0.634)*0.55);
  float casing = max(abs(y+0.14)-0.43, x-0.417-y*0.118);
  float d = min(min(cap,finial),min(handle,min(base,casing)));
  float pane = max(abs(y+0.143)-0.347, x-0.315-y*0.118);
  float edge = min(abs(y-0.281),abs(y+0.567));
  vec3 metal = mix(c1,c0,0.15+0.43*fillw(uv.x+0.16,0.12));
  metal = mix(metal,c2,stroke(edge,0.043)*0.86);
  vec2 q = vec2(uv.x-p_lean*(y+0.39), (y+0.29)/(0.68+0.54*p_heat));
  float flame = length(q * vec2(1.0,0.49)) + 0.245*q.y - 0.139;
  float fire = fillw(flame,0.24);
  vec3 glass = mix(c0,c2,clamp(0.18+0.34*p_heat-0.72*x,0.0,1.0));
  glass = mix(glass,c2,fire);
  float rib = abs(x-0.223-y*0.065)-0.017;
  glass = mix(glass,c1,fillw(rib,0.05)*0.67);
  vec3 col = mix(metal,glass,fillw(pane,0.32));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

export const floeLantern = defineShape({
  name: 'floe-lantern',
  about: 'A bevelled floe with chipped edges, lit facets and split crystal tips on both banks.',
  params: { heat: 0.7, height: 0.65, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float side = sign(uv.x);
  float top = 0.19 - x*0.09 - max(x-0.63,0.0)*0.51;
  float lip = -0.14 + x*0.10 + max(x-0.63,0.0)*0.39;
  float wall = x - 0.927 - min(y,0.0)*0.69;
  float bottom = -0.48 + 0.18*x + abs(uv.x+0.16)*0.11;
  float slab = max(wall,max(bottom-y,y-top));
  float facet = fract(3.4*uv.x+0.81*y+0.24*p_skew);
  float seam = abs(facet-0.5);
  vec3 sideCol = mix(c1,c0,(0.18+0.53*step(0.32,facet))*p_heat);
  vec3 surface = mix(c0,c2,0.13+0.56*p_heat*(1.0-x));
  surface = mix(surface,c2,stroke(abs(y-lip),0.055));
  vec3 col = mix(sideCol,surface,fillw(lip-y,0.15));
  col = mix(col,c2,0.65*fillw(seam-0.022,0.07)*fillw(y-lip,0.13));
  float h = p_height*(0.91+side*p_skew*0.48);
  vec2 q = vec2(x-0.474-0.27*y,(y-0.043)/h);
  float shard = max(max(abs(q.x)-0.109+q.y*0.076,abs(q.x+0.023)+q.y*0.22-0.222),-q.y);
  vec2 r = vec2(x-0.66-0.43*y,(y+0.015)/h);
  float chip = max(abs(r.x)-0.103+0.183*r.y,-r.y);
  float crystal = min(shard,chip);
  float face = mix(r.x,q.x,step(shard,chip));
  vec3 prism = mix(c1,c0,0.21+0.58*p_heat);
  prism = mix(prism,c2,fillw(face,0.13)*(0.47+0.53*p_heat));
  col = mix(col,prism,fillw(crystal,0.13));
  float d = min(slab,crystal);
  return vec4(inked(col,1.5*d),fillw(d,0.21));
}`,
});

export const iceLampLinks = defineShape({
  name: 'ice-lamp-links',
  about: 'Alternating oval links droop between handles along a continuous chain.',
  params: { sag: 0.5, heat: 0.5, spans: 2 },
  glsl: `vec4 shape(vec2 uv) {
  float along = uv.x*(p_spans+0.32)+p_spans;
  float span = clamp(floor(0.5*along),0.0,p_spans-1.0);
  float x = along - 2.0*span - 1.0;
  float n = clamp(floor(x*3.5+0.5),-3.0,3.0);
  float t = n/3.5;
  float bend = p_sag*(1.0-min(1.0,x*x));
  vec2 q = vec2(x-t,uv.y*1.32+bend);
  float turn = mod(n,2.0);
  float band = max(0.051,min(0.095,0.66*PIXEL));
  float d = abs(length(vec2(max(abs(q.x)-0.084,0.0),q.y*(0.64+turn*0.46)))-0.085)-band;
  vec3 col = mix(c0,c1,0.49+turn*0.4);
  col = mix(col,c2,step(0.0,q.y)*(0.59+0.41*p_heat));
  return vec4(col,fillw(d,0.09));
}`,
});

export const lanternAura = defineShape({
  name: 'ice-lantern-aura',
  about: 'Lantern light with broken rays and a glint on each side of the glass.',
  params: { heat: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv);
  vec2 q = abs(uv)-vec2(0.58,0.26);
  float glint = abs(q.x)*0.83+abs(q.y)*0.47-(0.019+0.037*p_heat);
  float beam = max(abs(abs(uv.y)-0.33*abs(uv.x))-0.029,abs(d-0.51)-0.103*p_heat);
  float ray = min(glint,beam);
  float a = fillw(ray,0.11);
  if (EDGE > 0.2) {
    a = max(a,halo(d,0.61+0.21*p_heat)*(0.51+0.43*p_heat));
  }
  return vec4(mix(c0,c1,fillw(glint,0.11)),a);
}`,
});
