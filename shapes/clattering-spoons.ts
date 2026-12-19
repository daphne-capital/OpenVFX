import { defineShape } from '../core/define.ts';

// The bowl centre is 0.57 radii ahead of the pivot used for the drawing box.
export const clatteringSpoon = defineShape({
  name: 'clattering-spoon',
  about: 'A teaspoon with a hollow reflective bowl, a narrow neck and a fluted grip.',
  params: { breadth: 1, roll: 0, stain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * 0.36);
    float grip = smoothstep(0.18, 0.85, -q.x);
    float w = 0.061 + 0.039*grip + 0.014*smoothstep(0.04,0.25,q.x);
    float handle = length(vec2(q.x - clamp(q.x,-0.855,0.31),q.y)) - w;
    vec2 b = vec2((q.x - 0.57)/0.365, q.y/(0.244*p_breadth));
    b.y *= 1.0 - 0.15*b.x;
    float r = length(b);
    float bowl = (r-1.0)*0.255;
    float d = min(bowl,handle);
    float stripe = q.y/w + p_roll*0.27;
    vec3 metal = mix(c1*0.32,c0,smoothstep(-0.54,0.19,stripe));
    metal = mix(metal,c2,fillw(abs(stripe-0.4)-0.22,0.38));
    metal *= 1.0 - 0.48*grip*fillw(abs(stripe+0.08)-0.12,0.3);
    float band = b.y - 0.43*b.x + 0.33*p_roll;
    vec3 well = mix(c1*0.33,c0, smoothstep(-0.42,0.62,band));
    well = mix(well,c2,0.8*smoothstep(0.23,0.55,band));
    float polish = abs(length(b - vec2(0.17,-0.10))-0.61);
    well = mix(well,c2,(1.0-smoothstep(0.04,0.11,polish))*smoothstep(0.1,0.57,b.x));
    float fleck = vnoise(b*vec2(5.3,12.0)+PLAY*8.0);
    float grime = smoothstep(0.38,0.57,fleck - b.x*0.46 + p_stain*0.58 - 0.47);
    well = mix(well,c1*0.22,grime*p_stain);
    vec3 lip = mix(c0,c2,smoothstep(-0.55,0.1,-band));
    vec3 dish = mix(well,lip,smoothstep(0.77,0.84,r));
    vec3 col = mix(metal,dish,fillw(bowl,0.19));
    return vec4(inked(col, d*2.3),fillw(d,0.115));
  }`,
});

export const spoonOxide = defineShape({
  name: 'spoon-oxide',
  about: 'Paired dry rub marks with a dark deposit and a ragged bright edge of exposed metal.',
  params: { head: 1, tail: 0, span: 3, base: 0.25, gap: 0.42, beats: 3, phase: 0, breadth: 0.2, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float s = uv.x*0.54+0.5;
    float swing = cos(3.14159265*p_beats*s);
    float mid = 0.085*p_drift*sin(5.5*s+p_phase);
    float y = uv.y - mid;
    float rebound = swing*swing*(0.94+0.17*sin(8.0*s+p_phase)-0.23*s);
    float lane = abs(y) - p_base - p_gap*rebound;
    float grain = vnoise(vec2(27.0*s+p_phase,32.0*y));
    float stripe = lane / max(0.001,p_breadth) + 0.09*(grain-0.5);
    float grit = vnoise(vec2(14.0*s+PLAY, stripe*19.0));
    float pressure = 0.49 + 0.35*(1.0-swing*swing) + 0.43*(grain-0.5);
    float channel = abs(stripe) - pressure;
    float endD = max(s-p_head,p_tail-s)*p_span;
    float d = max(channel*p_breadth,endD + p_breadth*(0.45*grain + 0.38*abs(stripe)));
    vec3 soot = mix(c0,c1,grit*0.46)*(0.19+0.42*grit);
    vec3 oxide = mix(soot,c1*0.76,smoothstep(-0.29,-0.04,channel));
    oxide = mix(oxide,c2,0.66*smoothstep(0.58,0.83,grit));
    return vec4(inked(oxide,d*3.5),fillw(d,0.09));
  }`,
});
