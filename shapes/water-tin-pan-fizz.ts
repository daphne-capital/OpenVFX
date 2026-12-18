import { defineShape } from '../core/define.ts';

// The lip is centred on the landing plane. Both ears are cut out of the same folded sheet.
export const tinPan = defineShape({
  name: 'tin-pan',
  about: 'A shallow stamped metal pan with a rolled lip, banded reflections and open loop handles.',
  params: { depth: 0.43 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float ear = abs(length((q - vec2(0.783,0.05)) * vec2(1.0,0.94)) - 0.139) - 0.032;
  float top = length(q * vec2(1.28,2.54));
  float t = clamp(-q.y / p_depth,0.0,1.0);
  float side = q.x - (0.78 - t * 0.128);
  float base = (length(vec2(q.x / 0.652, min(0.0,q.y+p_depth)/0.31))-1.0)*0.43;
  float wall = max(side,max(q.y, mix(side,base,step(1.0,t))));
  float rim = (top-1.0)*0.47;
  float d = min(ear,min(wall,rim));
  float shine = 1.0-smoothstep(0.015,0.135,abs(uv.x+0.36-0.14*q.y));
  float glint = 1.0-smoothstep(0.01,0.05,abs(uv.x-0.49+0.19*q.y));
  vec3 metal = mix(c0,c1,0.17+0.48*shine+0.22*glint);
  metal = mix(metal,c2,0.51*shine+0.37*glint);
  metal = mix(metal,c1,0.65*fillw(abs(base+0.037)-0.009,0.09));
  vec3 basin = mix(c0,c1,0.15+0.34*(1.0-top)+0.15*uv.x) * (0.52+0.23*top-0.16*uv.y);
  basin = mix(basin,c2,0.34*fillw(abs(top-0.66)-0.022,0.1));
  vec3 col = mix(metal,basin,fillw(rim,0.12));
  col = mix(col,mix(c1,c2,0.52+0.46*sin(10.0*uv.x)),fillw(abs(rim+0.035)-0.032,0.11));
  col = mix(col,mix(c1,c2,0.45),fillw(ear,0.11)*(1.0-fillw(min(rim,wall),0.1)));
  return vec4(inked(col,d*1.9),fillw(d,0.22));
}`,
});

// Three staggered bubbles share a patch of metal and one draw call.
export const tinFoam = defineShape({
  name: 'tin-foam',
  about: 'Three hollow boiling beads swell, lift and snap in sequence.',
  params: { spacing: 0.47 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 0.0;
  float h = 0.0;
  for (int i=0; i<3; i++) {
    float j = float(i);
    float t = clamp((U-0.16*j)/0.68,0.0,1.0);
    float r = (0.21+0.07*sin(j*3.3+PLAY*6.28))*(1.0-(1.0-t)*(1.0-t));
    vec2 q = vec2(uv.x-(j-1.0)*p_spacing,uv.y*0.6-0.21*t);
    float d = abs(length(q)-r);
    float band = stroke(d,0.078-0.052*t) * smoothstep(0.0,0.12,t) * (1.0-smoothstep(0.78,1.0,t));
    h = max(h,band*smoothstep(-0.08,0.14,q.y-q.x));
    a = max(a,band);
  }
  return vec4(mix(c0,c1,h),a);
}`,
});

export const tinDrip = defineShape({
  name: 'tin-drip',
  about: 'A pendant water bead with a tapered tail and a short curved reflection.',
  params: { taper: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,uv.y+0.12);
  q.x *= 1.0 + p_taper * q.y;
  float d = length(q)-0.77;
  vec3 col = mix(c0,c1,smoothstep(-0.54,0.65,uv.x-uv.y*0.46));
  float spot = length((uv-vec2(-0.26,0.12))*vec2(1.5,0.83))-0.19;
  col = mix(col,c2,fillw(spot,0.32));
  return vec4(inked(col,d),fill(d));
}`,
});
