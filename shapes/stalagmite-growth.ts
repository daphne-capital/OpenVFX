import { defineShape } from '../core/define.ts';

export const dripstone = defineShape({
  name: 'stalagmite-dripstone',
  about: 'Fluted mineral cone with bowed strata and a wet, rounded growing face.',
  params: { growth: 1, seams: 8, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y + 0.82) / 1.68;
  float z = clamp(y, 0.0, 1.0);
  float x = uv.x - sin(8.0*z+p_phase)*0.081*sin(3.14*z);
  float shelf = (y + 0.109*x*x + 0.031*sin(x*8.0+z*9.0+p_phase) + 0.021*sin(15.0*z)) * p_seams;
  float roll = sin(6.283*shelf);
  float w = (0.13 + 0.71*pow(1.0-z,1.42)) * (0.58 + 0.42*sqrt(p_growth));
  w *= 1.0 + 0.046*roll + 0.045*sin(17.0*z+p_phase+2.0*x);
  float t = x/w;
  float cap = (y - p_growth)*1.68 + (0.05+0.12*w)*t*t;
  float base = -1.68*y - 0.09 + 0.086*t*t;
  float d = max(max(cap, base), abs(x)-w);
  float vein = sin(13.0*t+2.3*z+p_phase) + 0.47*sin(31.0*t-4.0*z);
  float face = clamp(0.52 - 0.45*t + 0.17*vein + 0.1*roll,0.0,1.0);
  vec3 stone = mix(c1,c0,face);
  float band = smoothstep(0.55,0.95,roll) * (0.55+0.22*vein);
  stone = mix(stone,c2,clamp(band+0.32*smoothstep(0.74,1.0,face),0.0,1.0));
  stone = mix(stone,c2,0.86*smoothstep(-0.058,-0.03,cap));
  return vec4(inked(stone,d*1.6),fillw(d,0.22));
}`,
});

export const hangingDrop = defineShape({
  name: 'stalagmite-water-bead',
  about: 'A pinched water drop with a round belly and an off-centre glint.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,uv.y+0.23);
  float d = length(q*vec2(1.0,1.32)) - 0.78;
  if (q.y > 0.0) d = max(abs(q.x) - 0.78*pow(max(0.0,1.0-q.y/1.12),0.8), q.y-1.12);
  vec3 bead = mix(c0,c1,smoothstep(-0.6,0.5,uv.x+uv.y*0.45));
  bead = mix(bead,c2,fillw(length(q-vec2(-0.32,0.06))-0.16,0.12));
  return vec4(inked(bead,d),fillw(d,0.4));
}`,
});
