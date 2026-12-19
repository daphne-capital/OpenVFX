import { defineShape } from '../core/define.ts';

export const rainHollow = defineShape({
  name: 'rain-hollow',
  about: 'A shallow irregular shoreline with a bright meniscus and moving bands of reflected sky.',
  params: { phase: 0, bank: 0, swell: 1, palette: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x, y = uv.y;
  float a = atan(y, x + 0.00001);
  float lip = 0.83 + 0.056*sin(3.0*a + p_bank) + 0.041*cos(5.0*a - 0.6*p_bank)
    + 0.028*sin(8.0*a + p_bank) + 0.017*cos(13.0*a - p_bank);
  float d = length(uv) - lip + 0.009*p_swell*sin(7.0*a + p_phase);
  float wave = sin(10.0*x + p_phase + 5.0*y) + 0.62*cos(18.0*x - p_phase + 9.0*y);
  float sky = y - 0.36*x + 0.042*wave*p_swell + 0.07*sin(21.0*y + p_phase);
  float band = smoothstep(-0.24, 0.33, sky) + 0.29*smoothstep(0.24, 0.29, sky);
  vec3 water = mix(c1*mix(0.43,0.89,p_palette), c0, mix(0.51 + 0.33*band,0.16 + 0.59*band,p_palette));
  float stripe = abs(fract(y*5.6 + 0.11*wave*p_swell + 0.11*sin(p_phase)) - 0.5);
  float shine = (1.0-smoothstep(0.03,0.074,stripe))*smoothstep(0.31,0.96,wave + 0.5*y);
  float rim = (1.0-smoothstep(0.012,0.036,abs(d+0.052))) * smoothstep(-0.25,0.39,sin(4.0*a + p_bank) - y);
  water = mix(water, c1*0.52, smoothstep(-0.12,0.0,d)*0.86);
  water = mix(water, c2, max(0.67*shine,0.94*rim));
  return vec4(inked(water,d*2.1),fillw(d,0.14));
}`,
});

export const quillWake = defineShape({
  name: 'quill-wake',
  about: 'Two broken elliptical crests, dark at the trough and bright on the upturned edge.',
  params: { age: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y,uv.x+0.00001);
  float reach = 0.21 + 0.68*p_age*(2.0-p_age);
  float cut = cos(2.0*a - 0.62 + p_age) + 0.36*sin(5.0*a);
  float env = smoothstep(0.0,0.14,p_age)*(1.0-smoothstep(0.55,1.0,p_age));
  float w = 0.056*p_weight*env;
  float front = max(abs(r-reach)-w, 0.14*(cut-1.5*env+0.95));
  float back = max(abs(r-reach*0.66)-0.61*w,0.13*(1.22-1.42*env-cut));
  float d = min(front,back);
  vec3 crest = mix(c1,c0,smoothstep(-0.57,0.26,sin(a+0.6)));
  return vec4(crest,fillw(d + 0.12*(1.0-smoothstep(0.0,0.1,env)),0.06));
}`,
});

export const wetPlume = defineShape({
  name: 'wet-plume',
  about: 'A bowed tapering shaft with uneven split vanes and a comb of wet highlights.',
  params: { bend: 0.13, breadth: 1, salt: 0, gleam: 0, tone: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bend*(x*x-0.31);
  float t = clamp((x+0.58)/1.49,0.0,1.0);
  float flank = step(0.0,y);
  float w = p_breadth*mix(0.33,0.24,flank)*pow(max(0.0,4.0*t*(1.0-t)),0.71)*(1.16-0.45*t);
  // Barbs sweep toward the tip. Each side tears at different stations along the shaft.
  float root = x - abs(y)*(0.68 + 0.52*t) + 0.21*y*y;
  float comb = root*5.1 + flank*0.61 + p_salt;
  float tooth = abs(fract(comb)-0.5);
  float depth = 0.15 + 0.55*pow(0.5+0.5*cos(floor(comb)*4.3 + p_salt),2.0);
  float split = depth*(1.0-smoothstep(0.0,0.19,tooth));
  float vane = max(abs(y)-w*(1.0-split),max(-0.58-x,x-0.91));
  float shaft = max(abs(y)-mix(0.032,0.005,clamp((x+0.92)/1.8,0.0,1.0)),max(-0.93-x,x-0.85));
  float d = min(vane,shaft);
  float grain = 0.5+0.5*sin(root*119.0 + flank + p_salt);
  float wet = 1.0-smoothstep(0.03,0.36,abs(root - p_gleam + 0.13*flank));
  vec3 base = mix(c0,c1,0.25+0.48*flank)*p_tone;
  vec3 plumage = mix(base,c1,(0.05+0.26*wet)*(0.25+0.75*grain)*(0.52+0.48*flank));
  float spine = fillw(shaft,0.035)*(1.0-smoothstep(0.29,0.88,x));
  plumage = mix(plumage,c2,spine*(0.81-0.45*t));
  return vec4(inked(plumage,d*3.6),fillw(d,0.075));
}`,
});
