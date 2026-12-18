import { defineShape } from '../core/define.ts';

// Cross sections of a right-facing profile, from the jaw to the forehead.
export const cheekProfile = defineShape({
  name: 'cheek-profile',
  about: 'A portrait in profile with a closed eyelid, turned cheek and a few freckles.',
  params: { lightX: 0, beam: 0.25, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x, y = uv.y;
  float edge = 0.16 + 0.24 * smoothstep(-0.84,-0.70,y);
  edge += 0.046 * smoothstep(-0.71,-0.61,y) - 0.038 * smoothstep(-0.61,-0.53,y);
  edge += 0.084 * smoothstep(-0.53,-0.45,y) - 0.034 * smoothstep(-0.45,-0.40,y);
  edge += 0.062 * smoothstep(-0.40,-0.35,y) - 0.065 * smoothstep(-0.35,-0.25,y);
  edge += 0.182 * smoothstep(-0.25,-0.17,y) - 0.23 * smoothstep(-0.17,0.24,y);
  edge += 0.065 * smoothstep(0.24,0.44,y) - 0.13 * smoothstep(0.44,0.88,y);
  float jaw = -0.81 + 0.48 * pow(max(0.0,0.22-x),1.45);
  float cut = length(vec2((x+0.03)*0.95,y*0.87)) - 0.83;
  float d = max(max(x-edge,jaw-y),max(cut,y-0.84+0.35*x*x));
  float ridge = x - 0.15*y + 0.21*y*y;
  float sweep = 1.0-smoothstep(0.0,p_beam,abs(ridge-p_lightX));
  float plane = smoothstep(-0.52,0.04,ridge) * 0.83 + 0.17*sweep*p_strength;
  vec3 skin = mix(c0,c1,plane);
  float temple = smoothstep(0.0,0.046,x+0.53-0.27*y-0.32*y*y);
  skin *= 0.84+0.16*temple;
  float rim = 1.0-smoothstep(0.02,0.21,edge-x);
  float beam = (1.0-smoothstep(0.18*p_beam,1.12*p_beam,abs(ridge-p_lightX))) * p_strength;
  skin = mix(skin,c2,max(0.85*rim,0.86*beam));
  float t = clamp((x+0.37)/0.65,0.0,1.0);
  float lid = 0.31 - 0.13*sin(2.65*t) - 0.036*t;
  float lash = max(abs(y-lid)-0.029*sin(3.14159*t),max(-x-0.37,x-0.28));
  float brow = max(abs(y-0.405-0.117*sin(3.0*t)-0.04*t)-0.045*t,max(-x-0.37,x-0.28));
  float lip = max(abs(y+0.416+0.018*sin(23.0*x))-0.016,max(0.19-x,x-0.53));
  float nose = length((uv-vec2(0.427,-0.203))*vec2(0.42,1.0))-0.023;
  float freckle = min(length(uv-vec2(-0.27,-0.104))-0.022,length(uv-vec2(-0.162,-0.149))-0.015);
  freckle = min(freckle,length(uv-vec2(-0.117,-0.082))-0.018);
  float features = min(min(lash,brow),min(lip,nose));
  skin = mix(skin,c0*0.14,max(fillw(features,0.032),0.6*fillw(freckle,0.02)));
  return vec4(inked(skin,d*1.8),fillw(d,0.16));
}`,
});

export const cheekReflection = defineShape({
  name: 'cheek-reflection',
  about: 'A bowed patch of reflected light with a bright tapered upper edge.',
  params: { bend: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,uv.y+p_bend*uv.x*uv.x);
  float d = length(q*vec2(1.15,1.53));
  float line = length((q-vec2(0.05,0.14))*vec2(1.6,5.8));
  float hot = 1.0-smoothstep(0.42,0.98,line);
  vec3 lit = mix(c0,c1,1.0-smoothstep(0.05,0.78,d));
  float body = EDGE > 0.2 ? halo(d,0.91) : fillw(d-0.58,0.1);
  return vec4(mix(lit,c2,hot),max(body,hot));
}`,
});

export const cheekStar = defineShape({
  name: 'cheek-star',
  about: 'Four curved rays meeting in a hot pinprick.',
  params: { waist: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = (a.x+p_waist)*(a.y+p_waist)-p_waist*0.91;
  float r = length(uv);
  return vec4(mix(c1,c0,smoothstep(0.12,0.72,r)),max(fillw(d,0.04),EDGE*0.65*halo(r,0.77)));
}`,
});
