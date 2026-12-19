import { defineShape } from '../core/define.ts';

/** Foreshortened top face of a kitchen knife, with a rolled bevel and two handle pins. */
export const garlicKnife = defineShape({
  name: 'garlic-knife',
  about: 'A broad reflective knife laid on its side, handle to the right.',
  params: { glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float nose = max(0.0, -x - 0.28);
  float edge = -0.76 + 3.1*nose*nose;
  float spine = 0.76 - 0.12*nose;
  float face = max(max(-0.96-x, x-0.37), max(edge-y, y-spine)*0.28);
  float gripY = y - 0.26 + 0.10*smoothstep(0.52,0.9,x);
  vec2 h = abs(vec2(x-0.656, gripY*0.28)) - vec2(0.267, 0.066 + 0.027*smoothstep(0.73,0.91,x));
  float grip = length(max(h,vec2(0.0))) + min(max(h.x,h.y),0.0) - 0.038;
  float collar = max(abs(x-0.40)-0.054, (abs(y-0.25)-0.48)*0.28);
  float d = min(face,min(grip,collar));
  float stripe = x - 0.115*y - p_glint;
  float streak = fillw(abs(stripe)-0.094,0.15) + 0.7*fillw(abs(stripe-0.16)-0.018,0.04);
  vec3 metal = mix(c1,c0,0.36+0.54*smoothstep(edge,spine,y));
  metal = mix(metal,c2,0.56*streak);
  metal = mix(metal,c2,0.85*fillw(y-edge-0.22,0.12));
  metal = mix(metal,c1,0.94*fillw(y-edge-0.072,0.06));
  metal = mix(metal,c2,0.7*fillw(spine-y-0.08,0.06));
  float pin = length(vec2(abs(x-0.669)-0.155,gripY*0.28));
  vec3 wood = mix(0.42*c1,0.82*c1,smoothstep(-0.16,0.3,gripY));
  wood = mix(wood,c2,fillw(pin-0.028,0.05));
  wood = mix(wood,mix(c0,c2,0.6),fillw(collar,0.09));
  vec3 col = mix(metal,wood,fillw(0.36-x,0.04));
  return vec4(inked(col,2.8*d),fillw(d,0.2));
}`,
});

/** A blunt root, a curled tip and seams that open under pressure. */
export const garlicFlesh = defineShape({
  name: 'garlic-flesh',
  about: 'Peeled garlic with a pointed neck and splitting, longitudinal fibres.',
  params: { crush: 0, curl: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = clamp((x+0.89)/1.78,0.0,1.0);
  float bend = p_curl*t*t*t*(1.0-0.8*p_crush);
  float mid = -0.21*t + bend;
  float y = uv.y - mid;
  float r = sqrt(max(0.0,1.0-pow(abs(2.0*t-1.0),2.0)));
  float thick = r * mix(1.20-1.10*t,0.85-0.24*t,p_crush);
  float scallop = p_crush*(0.065*sin(24.0*x)+0.035*sin(39.0*x));
  float d = max(abs(x)-0.89,abs(y)-thick+scallop);
  float vein = y+0.26-0.42*t-0.29*r;
  float split = abs(vein+0.055*sin(17.0*x)) - 0.115*p_crush*(0.9-x);
  float tear = abs(y+0.47-0.28*x-0.057*sin(21.0*x))-0.075*p_crush;
  float cut = min(max(split,x+0.88-1.04*p_crush),max(tear,0.89-x-0.84*p_crush));
  d = max(d,-cut);
  vec3 flesh = mix(c1,c0,0.46+0.54*smoothstep(-0.76,0.05,y));
  flesh = mix(flesh,c1,0.45*fillw(abs(vein)-0.026,0.08));
  flesh = mix(flesh,c2,0.57*fillw(x+0.765+0.09*y,0.10));
  flesh = mix(flesh,c2,0.46*fillw(cut-0.054,0.1)*p_crush);
  float gleam = length(vec2((x+0.275)*2.9,(y-0.49+0.39*x*x)*8.0))-0.76;
  flesh = mix(flesh,c0,fillw(gleam,0.5));
  return vec4(inked(flesh,1.25*d),fillw(d,0.52));
}`,
});
