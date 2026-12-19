import { defineShape } from '../core/define.ts';

// Both the land and the first edge of each veil follow the same contour.
const relief = `
float hillLine(float x, float farSide) {
  float a = x + 0.36 - 0.09 * PLAY;
  float b = x - 0.47 - 0.06 * PLAY;
  float nearHill = 0.54 * exp(-5.8*a*a) + 0.31 * exp(-10.0*b*b);
  float farHill = 0.59 * exp(-5.2*b*b) + 0.36 * exp(-8.0*(x+0.61)*(x+0.61));
  float wave = 0.026*sin(14.0*x + 5.0*PLAY + farSide) + 0.014*sin(24.0*x - 3.0*PLAY);
  float foot = -0.54 + 0.085*x*x;
  return foot + (1.0-smoothstep(0.64,0.98,abs(x))) *
    (0.18 + p_relief * (mix(nearHill,farHill,farSide) + wave) + farSide*0.13);
}`;

export const hillside = defineShape({
  name: 'hillside-mist-ridge',
  about: 'Rounded overlapping ridgelines with light on the shoulders and shade in the folds.',
  params: { relief: 1, farSide: 0 },
  glsl: `${relief}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float top = hillLine(x,p_farSide);
  float below = top - uv.y;
  float bottom = -0.54 + 0.085*x*x - (1.0-smoothstep(0.47,0.98,abs(x))) * (0.16 + 0.042*sin(8.0*x));
  float d = max(max(-below,bottom-uv.y),abs(x)-0.97);
  float fold = sin(12.0*x - 5.0*below + 4.0*PLAY) + 0.5*sin(20.0*x + 3.0*uv.y);
  float light = (1.0-smoothstep(0.0,0.62,below)) * (0.52+0.18*fold);
  float rim = 1.0-smoothstep(0.0,0.05+0.025*fold,below);
  if (EDGE <= 0.2) {
    light = 0.23*floor(4.0*light);
    rim = step(0.45,rim);
  }
  vec3 land = mix(c0,c1,light);
  land = mix(land,c2,0.33*rim);
  land *= 0.59 + 0.18*p_farSide + 0.23*(1.0-smoothstep(0.0,0.48,below));
  return vec4(inked(land,d*2.5),fillw(d,0.17));
}`,
});

export const hillsideVeil = defineShape({
  name: 'hillside-mist-veil',
  about: 'Wind stretches a fleece of fog off a hill, freeing the downwind edge first.',
  params: { relief: 1, farSide: 0, age: 0, origin: 0, drift: 0, rise: 0, thickness: 1, roll: 1, returnFlow: 0, grain: 0 },
  glsl: `${relief}
vec4 shape(vec2 uv) {
  float t = p_age;
  float life = sin(3.141593*t);
  float localX = uv.x - p_drift*t*t;
  float x = (localX - p_origin) / (0.36+0.31*t);
  float envelope = (1.0-smoothstep(0.22,1.0,abs(x))) * (1.0-smoothstep(0.74,0.98,abs(uv.x)));
  float tip = smoothstep(-0.92,0.85,x*sign(p_drift));
  float lift = mix(t*t,life*life,p_returnFlow);
  float ground = hillLine(localX,p_farSide);
  float y = mix(ground,hillLine(p_origin,p_farSide),0.28+0.64*t) - 0.085;
  float climb = p_rise * lift * (0.48 + 0.52*tip);
  float headroom = max(0.24,0.8-y);
  y += climb / sqrt(1.0 + climb*climb/(headroom*headroom));
  vec2 q = vec2(localX*4.8+p_grain*11.0,uv.y*8.0-t*1.9);
  float eddy = fbm(q) - 0.5;
  float curl = sin(x*5.0-5.0*t+6.0*p_grain) + 0.45*sin(x*11.0-4.0*t);
  y += p_roll * (0.11*eddy + 0.039*curl);
  float w = p_thickness * envelope * life * (0.155 + 0.102*eddy + 0.026*curl);
  float h = uv.y - y;
  float shred = vnoise(q*2.8+vec2(1.4*t,eddy*2.0));
  float d = abs(h+0.025*shred) - w*(0.49+0.66*shred);
  float a = smoothstep(0.0,0.025,w) * (1.0-smoothstep(0.81,0.98,uv.y));
  float lit = smoothstep(-0.1,0.12,h+0.22*eddy);
  vec3 vapor = mix(c0,c1,lit);
  vapor = mix(vapor,c2,0.65*smoothstep(0.32,0.72,shred+eddy));
  if (EDGE <= 0.2) {
    vapor = mix(c0,c1,step(0.42,lit));
    vapor = mix(vapor,c2,step(0.7,shred+eddy));
    return vec4(vapor,fillw(max(d+0.012,0.013-w),0.06)*step(0.5,a));
  }
  float body = halo(max(0.0,d+0.68*w),0.028+1.52*w);
  return vec4(vapor,body*a*(0.46+0.34*shred));
}`,
});
