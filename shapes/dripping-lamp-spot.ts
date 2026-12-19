import { defineShape } from '../core/define.ts';

export const pendantShade = defineShape({
  name: 'dripping-lamp-hood',
  about: 'Fluted enamel pendant with a ribbed socket and an elliptical lip of luminous glass.',
  params: { facets: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float h = clamp((uv.y + 0.43) / 0.79, 0.0, 1.0);
  float rad = 0.85 - 0.61*h*h - 0.05*h;
  float hood = max(x-rad, max(uv.y-0.36, -0.43-uv.y));
  float cap = max(x-0.19, abs(uv.y-0.47)-0.19);
  float wire = max(x-max(0.038,PIXEL*0.6), abs(uv.y-0.78)-0.17);
  vec2 lip = vec2(uv.x, (uv.y+0.43)*3.7);
  float rim = (length(lip)-0.89)*0.4;
  float d = min(min(hood,rim), min(cap,wire));
  float side = uv.x / rad;
  float rib = cos(asin(clamp(side,-1.0,1.0))*p_facets*2.0);
  float gleam = smoothstep(0.5,1.0,1.0-abs(side+0.36));
  vec3 enamel = mix(c0,c1,0.14 + 0.43*gleam + 0.16*rib);
  enamel = mix(enamel,c2,0.43*gleam*smoothstep(0.38,0.92,rib));
  if (uv.y > 0.34) enamel = mix(c0,c1,0.6*fillw(abs(uv.y-0.48)-0.04,0.1));
  enamel = mix(enamel,c0,fillw(rim,0.25));
  enamel = mix(enamel,c1,fillw(length(lip)-0.74,0.3));
  enamel = mix(enamel,c2,fillw(length(lip*vec2(1.0,1.27))-0.56,0.2));
  return vec4(inked(enamel,d*1.6),fillw(d,0.32));
}`,
});

export const refractedFan = defineShape({
  name: 'dripping-lamp-fan',
  about: 'A split fan of rays curving through a pendant lens into the footprint of the light.',
  params: { offset: 0, spread: 0.5, throat: 0.15, rays: 3, focus: 0.5, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(0.5-uv.y/1.84,0.0,1.0);
  float axis = p_offset*t*(1.85-0.85*t);
  float span = mix(p_throat,p_spread,t*t*(1.6-0.6*t));
  float q = (uv.x-axis)/span;
  float f = q + 0.27*sin(t*3.14159)*p_offset + p_focus*0.15;
  float stria = 0.5+0.5*cos(f*p_rays*3.14159);
  float streak = pow(stria,5.0);
  float d = max(abs(uv.x-axis)-span, max(uv.y-0.92,0.92-uv.y-1.84*p_reach));
  vec3 ray = mix(c0,c1,smoothstep(-0.6,0.7,q));
  ray = mix(ray,c2,0.58*streak+0.20*(1.0-t));
  float alpha = (0.10+0.24*(1.0-t)+0.29*streak)*(0.76+0.24*p_focus);
  if (EDGE < 0.2) {
    float slat = (0.48-stria)*span/p_rays - 0.24*PIXEL;
    d = max(d,slat);
    alpha = 1.0;
  }
  return vec4(ray,fillw(d,0.25)*alpha);
}`,
});

export const prismaticFootprint = defineShape({
  name: 'dripping-lamp-footprint',
  about: 'An oval light pool pulled into a crescent with a sharp caustic on the inner edge.',
  params: { curl: 0.36, focus: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = uv;
  pt.y += p_curl*(pt.x*pt.x*1.85-0.35);
  pt.x += p_curl*pt.y*0.35;
  pt.y *= 1.42;
  float r = length(pt);
  float d = r-0.82;
  float zone = length((pt-vec2(0.05,0.12))*vec2(1.0,1.18));
  float edge = EDGE < 0.2 ? 0.03 : 0.22;
  vec3 col = mix(c0,c1,smoothstep(0.54-edge,0.54+edge,zone));
  float focus = length((pt+vec2(0.12,0.18))*vec2(0.83,1.18));
  float arc = abs(focus-0.43)-0.034-0.05*p_focus;
  col = mix(col,c2,fillw(arc,0.12)*smoothstep(-0.04,0.35,-pt.y+0.2));
  col = mix(col,c2,fillw(zone-0.21-0.12*p_focus,0.3));
  return vec4(inked(col,d*1.6),max(fillw(d,0.6),0.42*EDGE*halo(max(d,0.0),0.12)));
}`,
});

export const beadedLens = defineShape({
  name: 'dripping-lamp-bead',
  about: 'A swollen glass drop with a tapered neck, a dark underside and a pinpoint reflection.',
  params: {},
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.32;
  float neck = smoothstep(-0.2,0.88,uv.y);
  vec2 q = vec2(uv.x*(1.0+3.5*neck),uv.y+0.21);
  float d = min(length(q)-0.67,max(abs(uv.x)-0.15,abs(uv.y-0.57)-0.41));
  vec3 col = mix(c0,c1,smoothstep(-0.62,0.26,uv.y-uv.x*0.5));
  col = mix(col,c2,fillw(length(q-vec2(-0.24,0.16))-0.19,0.18));
  return vec4(inked(col,d),fillw(d,0.6));
}`,
});
