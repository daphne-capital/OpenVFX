import { defineShape } from '../core/define.ts';

export const frostPrism = defineShape({
  name: 'frost-prism',
  about: 'A long ice prism with a chisel point, a split cap and a travelling reflection.',
  params: { glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float crown = y + abs(x)*0.56 - 0.91;
  float foot = -y + abs(x)*0.26 - 0.9;
  float d = max(max(crown,foot), abs(x)-0.83);
  float seam = x + 0.19 - 0.09*y;
  vec3 col = mix(c0,c1,step(0.0,seam));
  col = mix(col,c2,step(0.48,x)*0.84);
  float cap = step(0.29 + abs(seam)*0.21,y);
  col = mix(col,mix(c2,c0,step(0.0,x)),cap);
  col = mix(col,c1,step(y,-0.63+0.17*x)*0.7);
  float shine = 1.0-smoothstep(0.04,0.17,abs(y-0.24*x-p_glint));
  col = mix(col,c2,max(shine*0.74,1.0-smoothstep(0.018,0.065,abs(seam))));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

export const frostShaft = defineShape({
  name: 'frost-shaft',
  about: 'A column of light cut into parallel rays with unequal pointed ends.',
  params: { spine: 0.2 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord*1.34;
  float x = abs(uv.x);
  float cap = uv.y + 0.13*x + 0.15*abs(sin(13.0*uv.x + 1.2*U)) - 0.96;
  float side = x - 0.6 + 0.03*sin(uv.y*8.0+U*8.0);
  float d = max(max(side,cap),-uv.y-0.94);
  float rail = max(abs(x-0.81)-0.064,abs(uv.y+0.07)-0.67-uv.x*0.17);
  d = min(d,rail);
  vec3 col = mix(c0,c1,smoothstep(0.34,0.55,x));
  col = mix(col,c2,1.0-smoothstep(p_spine*0.55,p_spine,x));
  float bloom = EDGE*0.5*halo(max(d,0.0),0.18);
  return vec4(inked(col,d*2.5),max(fillw(d,0.22),bloom));
}`,
});
