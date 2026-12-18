import { defineShape } from '../core/define.ts';

export const turnedStick = defineShape({
  name: 'turned-stick',
  about: 'A turned hardwood clave with a bevel, oval end grain and two incised grip lines.',
  params: { grain: 0, side: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.24;
  float y = uv.y * p_side * 1.7;
  float edge = length(vec2(max(abs(x) - 0.842, 0.0) * 11.0, y)) - 0.82;
  float z = sqrt(max(0.0, 1.0 - y*y*1.48));
  // Grain runs along the turned surface and forks around a little eye in the wood.
  float eye = length(vec2((x + 0.14 - 0.38*p_grain)*6.2, (y - 0.05)*1.55));
  float line = y + 0.1*sin(4.3*x + p_grain*5.0) + 0.035*sin(13.0*x - y*3.0) + 0.28*exp(-3.0*eye);
  float fibre = smoothstep(0.62, 0.97, sin(19.0*line + 2.8*x));
  float knot = 1.0-smoothstep(0.045,0.11,abs(eye-0.36));
  float light = clamp(0.53*z + 0.59*y + 0.24, 0.0, 1.0);
  vec3 wood = mix(c1*0.34, c0, 0.1 + 0.87*light);
  wood *= 1.0 - 0.23*fibre - 0.29*knot;
  float gloss = (1.0-smoothstep(0.06,0.21,abs(y-0.45))) * (0.78+0.2*sin(x*9.0));
  wood = mix(wood, c2, 0.52*gloss + 0.19*smoothstep(0.65,0.8,y));
  float grooves = abs(abs(x+0.57)-0.033);
  wood *= 1.0 - 0.59*(1.0-smoothstep(0.009,0.017,grooves));
  wood = mix(wood,c2,0.6*(1.0-smoothstep(0.004,0.012,abs(grooves-0.021))));
  float cap = length(vec2((x-0.85)*11.0,y));
  vec3 endWood = mix(c0, c2, 0.34) * (0.84 + 0.13*cos(cap*17.0) + 0.12*y);
  wood = mix(wood, endWood, 1.0-smoothstep(0.64,0.72,cap));
  wood *= 0.68 + 0.32*smoothstep(0.0,0.085,abs(cap-0.72));
  wood = mix(wood, c2, p_shine * (1.0-smoothstep(0.0,0.45,abs(x-0.54))));
  return vec4(inked(wood,edge*0.48),fillw(edge,0.24));
}`,
});

export const claveGlint = defineShape({
  name: 'clave-glint',
  about: 'A sharp four-point reflection with a pin of light at the crossing.',
  params: { waist: 0.19 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = a.x+a.y+12.0*a.x*a.y - 0.92;
  float r = length(uv);
  d = min(d*0.42,r-p_waist);
  vec3 col = mix(c2,c0,smoothstep(0.08,0.38,r));
  col = mix(col,c1,smoothstep(0.32,0.89,r));
  return vec4(inked(col,d*2.0),max(fillw(d,0.19),EDGE*0.52*halo(r,0.53)));
}`,
});
