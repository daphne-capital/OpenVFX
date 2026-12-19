import { defineShape } from '../core/define.ts';

// Work in half-widths throughout, so the mounting and the light cut the same corners.
const bevel = `float facet(vec2 q, float h) {
  vec2 b = abs(q) - vec2(0.86, h);
  return max(max(b.x,b.y), (b.x+b.y+0.29)*0.7071);
}`;

export const quiverGlass = defineShape({
  name: 'quiver-glass',
  about: 'A cut mirror with a narrow silver lip, recessed inner bevel and reflected horizon.',
  params: { height: 1.5, rim: 0.11, shift: 0 },
  glsl: `${bevel}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, p_height+0.14);
  float d = facet(q, p_height);
  float z = q.y/p_height;
  float sky = z - 0.29*q.x + p_shift*0.4;
  vec3 glass = mix(c0, c1, 0.12+0.78*smoothstep(-0.38,0.95,sky));
  glass = mix(glass, c0, 0.88*fillw(sky+0.14,0.15));
  glass *= 1.0 - 0.28*fillw(abs(sky+0.16)-0.075,0.08);
  float gleam = q.x - q.y*0.57 - p_shift;
  glass = mix(glass, c1, 0.35*fillw(abs(gleam+0.68)-0.23,0.16));
  glass = mix(glass, c2, 0.42*fillw(abs(gleam-0.96)-0.047,0.045));
  float lip = -d/p_rim;
  float lit = smoothstep(-0.3,0.15,z-q.x*0.77);
  vec3 metal = mix(c0*0.7,c2,lit);
  metal = mix(metal,mix(c2,c1,lit),step(0.52,lip));
  metal = mix(metal,c0*0.27,step(0.79,lip));
  vec3 paint = mix(metal,glass,step(1.12,lip));
  paint = mix(paint,c2,0.68*stroke(d+p_rim*1.4,0.024));
  return vec4(inked(paint, d*1.6),fillw(d,0.23));
}`,
});

export const quiverRay = defineShape({
  name: 'quiver-ray',
  about: 'Twin oblique bars of reflected light with a sharp four-point catch on the glass.',
  params: { height: 1.5, rim: 0.11, shift: 0, band: 0.1, shine: 0.4 },
  glsl: `${bevel}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0,p_height+0.14);
  float edge = facet(q,p_height)+p_rim*1.18;
  float line = q.x-q.y*0.57-p_shift;
  float strips = min(abs(line)-p_band, abs(line-p_band*1.9-0.06)-p_band*0.28);
  float mask = fillw(max(strips,edge),0.09);
  float y = p_height*0.29 - p_shift*1.08;
  vec2 v = abs(q-vec2(p_shift+y*0.57,y));
  float r = length(v);
  float spike = min(v.x,v.y)*2.2 + r*r*0.48 - 0.14*p_shine;
  float star = fillw(min(spike,r-0.2*p_shine),0.09);
  float bloom = EDGE*0.87*halo(r,0.49*p_shine);
  vec3 bar = mix(c0,c1,smoothstep(-0.95,0.73,q.y));
  vec3 paint = mix(bar, c2 + 0.65*c0, max(star,bloom));
  return vec4(paint,max(mask*(0.57+0.42*p_shine),max(star,bloom)));
}`,
});

export const quiverPearls = defineShape({
  name: 'quiver-pearls',
  about: 'A short bow of lamps, from a large key light down to its smaller companions.',
  params: { count: 3, radius: 0.16, drift: 0, spread: 1, mirror: 1, rise: 0, aspect: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x*p_mirror-p_drift,uv.y*p_aspect-p_rise);
  float a = 0.0;
  vec3 paint = c0;
  for(int i=0;i<4;i++) {
    if(float(i)<p_count) {
      float t = float(i)/max(1.0,p_count-1.0);
      float x = (float(i)-0.5*(p_count-1.0))*p_spread;
      float rad = p_radius*(1.0-0.35*t);
      vec2 v = q-vec2(x,0.46*x*x+0.13*x);
      float r = length(v);
      float body = fillw(r-rad,rad*0.6);
      float haze = EDGE*0.77*halo(r,rad*2.1);
      float opacity = max(body,haze);
      vec3 light = mix(c0*1.38,c1,smoothstep(0.32,1.0,r/rad));
      light = mix(light,c2+0.44*c0,fillw(length(v-vec2(-0.24,0.27)*rad)-rad*0.52,rad*0.3));
      paint = mix(paint,light,step(a,opacity));
      a = max(a,opacity);
    }
  }
  return vec4(paint,a);
}`,
});
