import { defineShape } from '../core/define.ts';

export const barkRunoff = defineShape({
  name: 'bark-runoff',
  about: 'Forked bole with ridged bark, a split sheet of runoff and travelling capillary reflections.',
  params: { pass: 0, phase: 0, natural: 0, coverage: 0.64, bend: 0.12, gloss: 1, channels: 5, travel: 0, ripple: 1 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 ab = b-a;
  float t = clamp(dot(q-a,ab)/dot(ab,ab),0.0,1.0);
  return length(q-a-t*ab)-mix(r,tip,t);
}
vec4 shape(vec2 uv) {
  float y = uv.y;
  float seed = p_phase*6.283185;
  float foot = smoothstep(0.39,0.89,-y);
  float fork = smoothstep(0.27,0.93,y);
  float axis = 0.043*sin(y*4.2+seed) + 0.2*fork - 0.055*foot;
  float r = 0.38 - 0.055*y + 0.17*foot + 0.027*sin(9.0*y+seed);
  float x = (uv.x-axis)/r;
  float grain = 0.046*sin(10.0*y+3.0*x+seed) + 0.022*sin(21.0*y-6.0*x);
  vec2 knot = vec2((x+0.13)/0.31,(y-0.09)/0.18);
  float eye = length(knot);
  float ridges = x+grain+0.26*knot.x*exp(-0.59*eye*eye);
  float cut = 0.026*cos(x*8.0)+0.014*sin(x*17.0+seed);
  float trunk = max((abs(x+grain*0.48)-1.0)*r, max(y-0.88+cut,-0.78-y+cut));
  float branch = min(limb(uv,vec2(-0.12,0.33),vec2(-0.58,0.66),0.236,0.13),
                     limb(uv,vec2(-0.58,0.66),vec2(-0.7,0.88),0.13,0.065));
  branch = min(branch,limb(uv,vec2(-0.53,0.63),vec2(-0.91,0.69),0.10,0.025));
  branch = min(branch,limb(uv,vec2(0.24,0.14),vec2(0.72,0.47),0.17,0.084));
  branch = min(branch,limb(uv,vec2(0.71,0.46),vec2(0.81,0.7),0.087,0.027));
  float roots = min(limb(uv,vec2(-0.26,-0.53),vec2(-0.9,-0.82),0.2,0.034),
                    limb(uv,vec2(0.29,-0.55),vec2(0.87,-0.79),0.18,0.025));
  roots = min(roots,limb(uv,vec2(-0.06,-0.63),vec2(-0.38,-0.92),0.17,0.04));
  roots = min(roots,limb(uv,vec2(0.12,-0.66),vec2(0.4,-0.9),0.16,0.033));
  float wood = min(trunk,min(branch,roots));
  if (p_pass < 0.5) {
    float ring = sin(eye*13.0-0.6*knot.x);
    float furrow = sin(18.0*ridges+seed+0.7*sin(ridges*12.0+y*6.0));
    furrow = mix(furrow,ring,1.0-smoothstep(0.9,1.6,eye));
    float facets = 0.44+0.27*furrow+0.12*sin(ridges*39.0+y*8.0)-0.22*x;
    float across = y > 0.0 ? y-0.69*abs(uv.x)+(uv.x < 0.0 ? -0.25 : 0.04) : y+0.44*abs(uv.x);
    float fibre = across+0.017*sin(uv.x*15.0+seed)+0.04*across*sin(y*9.0);
    float limbShade = 0.41+0.2*sin(fibre*40.0+seed)+0.13*sin(fibre*81.0)+0.1*sin(fibre*15.0);
    facets = mix(facets,limbShade,smoothstep(-0.08,0.09,trunk));
    float shade = clamp(facets,0.0,1.0)*smoothstep(0.36,0.55,eye);
    vec3 heart = mix(c0,c1,0.23+0.22*shade);
    vec3 bark = mix(heart,c2,0.16*(1.0-p_natural)*shade)*(0.26+0.73*shade)*(1.0-0.26*p_natural);
    return vec4(inked(bark,wood*1.6),fillw(wood,0.15));
  }
  // The same grain bends the wet boundary and the travelling specular bands.
  float wave = 6.283185*p_travel+seed;
  float centre = p_bend*sin(5.2*y+seed)+0.055*sin(12.0*y+wave)*p_ripple;
  float flow = ridges-centre;
  float lane = flow*p_channels/(2.0*p_coverage);
  float crest = 12.0*y+wave+0.92*cos(flow*6.5+seed)+0.38*sin(17.0*flow-3.0*y);
  float swell = sin(crest);
  float margin = (abs(flow)-p_coverage*(0.9+0.11*swell*p_ripple+0.057*sin(19.0*y+seed)))*r;
  float pool = (0.84+0.08*swell-eye)*0.13;
  float toe = -0.72-y+0.061*sin(lane*3.8+seed+0.9*sin(7.5*x))+0.043*cos(x*8.0)+0.053*swell*p_ripple;
  float d = max(max(margin,pool),max(trunk+0.046,max(toe,y-0.825+cut)));
  float seam = abs(fract(lane+0.17*swell+0.5)-0.5);
  float groove = smoothstep(0.06,0.38,seam);
  if (p_pass < 1.5) {
    float depth = clamp(0.52+0.32*groove+0.16*swell-0.26*flow,0.0,1.0);
    vec3 water = mix(c1,c0,depth);
    water = mix(water,c2,0.34+0.33*swell+0.17*(1.0-groove));
    water *= 0.68+0.32*smoothstep(-0.95,0.42,cos(crest))+0.09*sin(ridges*39.0+y*8.0);
    float skin = 1.0-smoothstep(0.003,0.026,-d);
    water = mix(water,c1,skin*0.53);
    return vec4(water,fillw(d,0.09)*(EDGE > 0.2 ? 0.78 : 1.0));
  }
  float beam = sin(14.0*y+wave+lane*1.7+sin(lane*3.0)+0.38*swell);
  float arc = abs(d+0.023)-0.012*p_gloss;
  float line = max((seam-0.104*p_gloss)*0.16,(0.13-beam)*0.06);
  float lip = max((abs(cos(crest))-0.18*p_gloss)*0.068,0.046*(0.36-swell-0.65*sin(lane*2.9+seed)));
  float shine = min(lip,min(line,max(arc,(0.1-swell)*0.055)));
  float glint = max(d,shine);
  return vec4(mix(c1,c0,0.79+0.2*beam),fillw(glint,0.026));
}`,
});
