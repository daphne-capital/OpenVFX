import { defineShape } from '../core/index.ts';

// A narrow slice of trunk. The grain bends round a knot instead of going through it.
export const scuffedBark = defineShape({
  name: 'scuffed-bark',
  about: 'A torn patch of bark with raised flutes and a concentric knot.',
  params: { breadth: 0.65, grain: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = (uv.x + 0.035*y*y + 0.014*sin(13.0*y)) / p_breadth;
  float a = x + 0.58;
  float tip = 0.87 - 0.28*pow(abs(2.0*x+1.0), 3.0);
  float edge = abs(x+0.5)-0.5 + 0.021*sin(21.0*y+PLAY*5.0) + 0.014*sin(41.0*y);
  float torn = abs(y) - tip + 0.09*sin(29.0*x+2.0*y) + 0.038*sin(61.0*x);
  float d = max(edge*p_breadth, torn);
  vec2 knot = vec2(a*1.5, y-0.24);
  float r = length(knot);
  float g = x + 0.024*sin(7.0*y+12.0*x) + 0.013*sin(17.0*y+PLAY*6.0);
  g -= a*0.78*exp(-14.0*r*r);
  float vein = fract(g*p_grain + 0.05*sin(31.0*y+18.0*x));
  float ridge = smoothstep(0.08,0.26,vein)*(1.0-smoothstep(0.35,0.94,vein));
  float fleck = smoothstep(0.26,0.77,vnoise(vec2(24.0*x,5.5*y)+PLAY*4.0));
  float rings = 0.48+0.48*cos(86.0*r+2.5*knot.y);
  ridge = mix(ridge, rings, 1.0-smoothstep(0.15,0.21,r));
  vec3 bark = mix(c0,c1,0.12+0.50*ridge+0.20*fleck);
  bark *= 0.44 + 0.32*smoothstep(-1.0,-0.5,x) + 0.16*ridge;
  bark = mix(bark, c2, 0.28*ridge*fleck);
  return vec4(inked(bark,d), fillw(d,0.24));
}`,
});

export const haulingCord = defineShape({
  name: 'hauling-cord',
  about: 'A bent climbing line with alternating diagonal strands sliding through the contact point.',
  params: { gauge: 0.069, bend: 0.72, slip: 0, grip: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float slope = p_bend*2.0*y + 0.16;
  float centre = p_bend*y*y + 0.16*y + p_gauge*0.52 + p_grip;
  float across = (uv.x-centre) / sqrt(1.0+slope*slope);
  float v = across / p_gauge;
  float along = (y + 0.65*p_bend*p_bend*y*y*y + 0.16*p_bend*y*y + across*slope + p_slip) / (1.58*p_gauge);
  float lay = along + 0.49*v + 0.10*v*v;
  float thread = fract(lay);
  float seam = smoothstep(0.0,0.20,thread)*(1.0-smoothstep(0.74,1.0,thread));
  float tip = 1.0-smoothstep(0.75,0.93,abs(y));
  float d = max(abs(across)-p_gauge*(0.87+0.13*seam)*tip, abs(y)-0.93);
  float tracer = step(0.5,fract(0.5*lay));
  vec3 strand = mix(c0,c1,tracer);
  float sheen = max(0.0,1.0-abs(v+0.31)*1.9);
  strand = mix(strand,c2,0.60*sheen*seam);
  strand *= (0.52+0.48*seam)*(1.0-0.36*v*v);
  return vec4(strand,fillw(d,0.08));
}`,
});
