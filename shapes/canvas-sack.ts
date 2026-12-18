import { defineShape } from '../core/index.ts';

// All three passes use the same local coordinates. Grain can disappear behind the
// front hem without being masked by the far side of the opening.
export const canvasSack = defineShape({
  name: 'canvas-sack',
  about: 'A slack woven bag, its rolled mouth and a mound of kernels pushing up through it.',
  params: { pass: 0, load: 0, mouth: 0.39, girth: 0.59, rise: 0.48, heap: 0.2, lean: 0 },
  glsl: `float sackLeaf(vec2 pt, vec2 axis) {
  vec2 q = vec2(dot(pt,axis), dot(pt,vec2(-axis.y,axis.x)));
  return length(q * vec2(0.45,1.0)) - 0.024;
}
vec4 shape(vec2 uv) {
  float f = p_load;
  float top = -0.12 + p_rise*f;
  float h = top + 0.77;
  float t = clamp((uv.y+0.77)/h,0.0,1.0);
  float x = uv.x - p_lean*t - 0.026*(1.0-f)*sin(6.28*t);
  float y = uv.y-top - 0.034*x - 0.012*sin(13.0*x+PLAY*5.0);
  float a = abs(x);
  float w = p_mouth;
  float rim = length(vec2(x*0.28/w,y*2.4))-0.28;
  float arc = sqrt(max(0.0,1.0-x*x/(w*w)));
  float lip = y+0.112*arc;
  if (p_pass < 0.5) {
    vec3 inside = mix(c1*0.32,c1,0.35+0.5*arc-y*3.0);
    vec3 back = mix(inside,c0,fillw(-rim-0.057,0.15));
    return vec4(inked(back,rim),fillw(rim,0.35));
  }
  if (p_pass < 1.5) {
    float mound = smoothstep(0.53,0.98,f);
    float cap = -0.142 + mound*(p_heap+0.142) - (0.11+0.16*mound)*pow(a/w,1.55);
    vec2 bed = vec2(x*18.0,(y+0.142-mound*(p_heap+0.142))*23.0);
    bed.x += floor(bed.y)*0.49;
    float fleck = hash21(floor(bed)+PLAY);
    float d = max(max(y-cap+0.013*sin(72.0*x)+0.006*sin(113.0*x), -lip),a-w*0.92);
    vec2 grain = fract(bed)-0.5;
    float husk = length(grain*vec2(0.76,1.0))-0.28;
    vec3 grainColor = mix(c1,c0,0.42+0.43*mound);
    grainColor = mix(grainColor,mix(c0,c2,fleck),fillw(husk*0.04,0.035)*0.9);
    return vec4(inked(grainColor,d*2.5),fillw(d,0.12));
  }
  // A low, spreading bulge takes the slack out of the side panels from the bottom up.
  float slack = 1.0-smoothstep(0.0,0.9,f);
  float belly = mix(w*0.86,p_girth,smoothstep(0.0,1.0,f+0.14));
  float profile = belly*(0.86+0.14*sin(3.8*t+0.42));
  profile += slack*(0.026*sin(16.0*t+x*4.0)+0.015*cos(22.0*t));
  profile = mix(profile,w*0.80,smoothstep(0.43,0.82,t));
  profile = mix(profile,w,smoothstep(0.81,1.0,t));
  float across = x/max(0.1,profile);
  float hem = uv.y+0.77-0.027*across*across+0.01*cos(14.0*x);
  vec2 corner = vec2(a-profile,-hem)+0.094;
  float body = min(max(corner.x,corner.y),0.0)+length(max(corner,vec2(0.0)))-0.094;
  body = max(body,lip);
  float roll = max(abs(lip+0.032)-0.055,a-w-0.011);
  float d = min(body,roll);
  float crease = abs(across+0.56+0.23*t+0.04*sin(12.0*t));
  float fold = abs(across-0.5-0.23*(1.0-t));
  float shadow = smoothstep(0.48,0.98,abs(across+0.15))*0.86;
  shadow += 0.5*(1.0-smoothstep(0.0,0.13,hem));
  shadow += (1.0-smoothstep(0.0,0.085,crease))*smoothstep(0.28,0.84,t);
  shadow += (1.0-smoothstep(0.0,0.11,fold))*smoothstep(0.19,0.87,t)*0.8;
  shadow += 0.65*smoothstep(-0.18,-0.06,lip);
  vec3 cloth = mix(c0,c1,clamp(shadow,0.0,1.0));
  vec2 thread = vec2(x+0.02*sin(6.0*t),uv.y-0.045*across*across);
  float weave = sin(thread.x*165.0)*sin(thread.y*156.0);
  cloth *= 0.94+0.06*weave;
  float seam = abs(abs(across)-0.86)*profile;
  float stitch = max(seam-0.009,abs(fract(thread.y*17.0)-0.5)*0.06-0.018);
  cloth = mix(cloth,c2,fillw(stitch,0.04)*0.86);
  // A stalk stencilled on the central panel stretches upright with the fabric.
  vec2 printAt = vec2(across*0.43,(t-0.415)*0.95);
  printAt.x -= 0.14*printAt.y;
  float wheat = max(abs(printAt.x)-0.009,abs(printAt.y+0.032)-0.135);
  for (int i=0; i<3; ++i) {
    vec2 ear = vec2(abs(printAt.x)-0.046,printAt.y+0.065-0.063*float(i));
    wheat = min(wheat,sackLeaf(ear,vec2(0.77,0.638)));
  }
  wheat = min(wheat,sackLeaf(printAt-vec2(0.0,0.134),vec2(0.0,1.0)));
  cloth = mix(cloth,c2,fillw(wheat,0.085));
  vec3 binding = mix(c1,c2,smoothstep(-0.085,0.0,lip));
  binding = mix(binding,c0,0.25+0.18*sin(42.0*x));
  cloth = mix(cloth,binding,fillw(roll,0.1));
  return vec4(inked(cloth,d*1.75),fillw(d,0.4));
}`,
});
