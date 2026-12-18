import { defineShape } from '../core/index.ts';

export const toastSlice = defineShape({
  name: 'butter-toast-slice',
  about: 'A slice with a domed crown, a cut crust and little air pockets in the crumb.',
  params: { crust: 0.09, pores: 13, toast: 0.5 },
  glsl: `float loaf(vec2 q) {
  q.x *= 1.0 - 0.065 * q.y;
  vec2 b = abs(q - vec2(0.0, -0.085)) - vec2(0.56, 0.45);
  float base = length(max(b, 0.0)) + min(max(b.x,b.y), 0.0) - 0.13;
  vec2 h = vec2(q.x, (q.y - 0.405) * 1.65);
  float cap = (length(h) - 0.79) * 0.65;
  float joiner = max(0.0, 0.075 - abs(cap - base));
  return min(base, cap) - joiner * joiner / 0.3;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 1.16 + 0.045);
  float face = loaf(q);
  float side = loaf(q + vec2(0.016,0.145));
  float d = min(side,face);
  vec2 g = q * p_pores;
  vec2 cell = floor(g);
  float r = hash21(cell + PLAY * 17.0);
  vec2 dotPos = fract(g) - 0.5 + 0.38 * (vec2(r,hash21(cell+2.0)) - 0.5);
  float pit = length(dotPos * vec2(1.1,0.84)) - (0.05 + 0.18*r*r);
  float grain = vnoise(q*8.0+PLAY*11.0);
  float edge = face + p_crust + (grain - 0.5)*0.036;
  float baked = smoothstep(-0.20,0.0,edge);
  vec3 rind = mix(c0,c1,0.35) * (0.53 + 0.25*grain);
  vec3 flesh = mix(c0,c2,0.18 + 0.15*grain) * (1.12 - p_toast*(0.24 + 0.42*baked + 0.27*grain));
  flesh *= 1.0 - 0.37 * fillw(pit/p_pores,0.05) * smoothstep(0.24,0.68,r);
  flesh += c0 * 0.16 * stroke(edge+0.027,0.026);
  vec3 top = mix(rind,flesh,fillw(edge,0.15));
  vec3 col = mix(rind*0.55,top,fillw(face,0.18));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

export const butterPool = defineShape({
  name: 'butter-toast-pool',
  about: 'Uneven wet front spreading into the grain with a moving broken reflection.',
  params: { reach: 0.5, ripple: 0.1, gloss: 0.5, melt: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x+0.025, (uv.y + 0.025*p_melt) * 1.22);
  float a = atan(q.y, q.x+0.0001);
  float wave = 0.55*sin(5.0*a+PLAY*5.0) + 0.36*sin(8.0*a-1.2*p_melt) + 0.3*cos(3.0*a-0.8);
  float d = length(q) - p_reach * (1.0 + wave*p_ripple);
  float rim = smoothstep(-0.06,-0.005,d);
  float glint = smoothstep(0.48,0.94,sin(3.0*a+2.2*p_melt)+0.32*cos(9.0*a));
  float shine = glint * stroke(d+0.058,0.035) + 0.65 * stroke(d+0.104,0.022) * smoothstep(0.5,0.85,cos(a*4.0-1.1));
  vec3 wet = mix(c0,c1,0.17+0.1*rim) * (0.9 - 0.32*rim + 0.16*q.y);
  wet += p_gloss * shine * (0.52*c0 + 0.38*c2);
  return vec4(inked(wet,d*2.6),fillw(d,0.18));
}`,
});

export const softButter = defineShape({
  name: 'butter-toast-pat',
  about: 'A thick square pat slumping at the corners until it lies level with the pool.',
  params: { pat: 0.25, height: 0.1, melt: 0.5, gloss: 0.5 },
  glsl: `float patFace(vec2 q, float rounding) {
  vec2 b = abs(q) - vec2(p_pat - rounding);
  return length(max(b,0.0)) + min(max(b.x,b.y),0.0) - rounding;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + 0.03*p_melt, (uv.y+0.055*p_melt)*1.23);
  vec2 top = q - vec2(0.0,p_height);
  float rounding = p_pat * (0.16 + 0.68*p_melt);
  float face = patFace(rot2(0.47)*top,rounding);
  vec2 side = q - vec2(0.0,clamp(q.y,0.0,p_height));
  float d = min(face,patFace(rot2(0.47)*side,rounding));
  float bevel = stroke(face+0.025,0.025) * smoothstep(-0.18,0.08,top.y-top.x);
  vec3 butter = mix(c0,c2,0.12 + p_gloss*(0.14+0.52*bevel)) * (1.12 + 0.18*p_gloss);
  vec3 cut = mix(c0,c1,0.16) * (0.75+0.2*smoothstep(-0.05,0.05,-q.x));
  vec3 col = mix(cut,butter,fillw(face,0.14));
  return vec4(inked(col,d*2.0),fillw(d,0.2));
}`,
});
