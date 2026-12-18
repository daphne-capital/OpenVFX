import { defineShape } from '../core/index.ts';

// Work on half the crown. The three high points share the same coordinates
// with the travelling lights, so changing the height keeps the pearls lit.
export const coronet = defineShape({
  name: 'gold-coronet',
  about: 'A flared five-point diadem with folded facets, pearl tips and an engraved curved rail.',
  params: { height: 1, band: 0.2, jewel: 0.12, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float h = p_height;
    float rim = -0.44 + 0.28*x*x;
    float rail = rim + p_band;
    float side = x - (0.68 + 0.22*y);
    float a = clamp(x / 0.19, 0.0, 1.0);
    float b = clamp((x - 0.19) / 0.18, 0.0, 1.0);
    float e = clamp((x - 0.37) / 0.16, 0.0, 1.0);
    float f = clamp((x - 0.53) / 0.21, 0.0, 1.0);
    float roof = h*(0.54 - 0.54*a + 0.39*b - 0.44*e + 0.32*f);
    float slope = x < 0.19 ? 0.34 : (x < 0.53 ? 0.39 : 0.55);
    float wall = max(max((y-roof)*slope, side), rim-y);
    vec2 tip = x < 0.19 ? vec2(0.0,0.54*h) : (x < 0.53 ? vec2(0.37,0.39*h) : vec2(0.68+0.0594*h,0.27*h));
    float pearl = length(vec2(x,y)-tip) - (x < 0.19 ? 0.048 : 0.039);
    float d = min(wall,pearl);
    float edge = max(0.008,PIXEL*0.55);
    float shine = uv.x - 0.32*y - p_sweep;
    float gleam = 1.0-smoothstep(0.012,0.092,abs(shine));
    float fold = uv.x - sign(uv.x)*tip.x * (1.0+0.29*(y-tip.y));
    float lit = smoothstep(-edge,edge,fold);
    float inlay = (y-rim)/p_band;
    float border = min(abs(y-rail),abs(y-rim-0.032));
    vec3 metal = mix(c1*0.58,c0,0.23+0.77*lit);
    metal = mix(metal,c2,0.16*lit+0.18*smoothstep(-0.18,0.53,y));
    vec3 belt = mix(c1*0.52,c0,0.84-0.62*abs(uv.x+0.1));
    belt = mix(belt,c2,0.28*smoothstep(0.45,0.9,inlay));
    metal = mix(metal,belt,1.0-smoothstep(-edge,edge,y-rail));
    metal = mix(metal,c1*0.36,1.0-smoothstep(0.01,0.01+edge,border));
    metal = mix(metal,c0*0.6+c2*0.4,1.0-smoothstep(0.007,0.007+edge,abs(y-rail-0.025)));
    // Rhombus cuts have a thick gold bezel and two contrasting faces.
    vec2 gem = vec2(x < 0.18 ? uv.x : x-0.36, y-rail-(x < 0.18 ? 0.115 : 0.062));
    float span = p_jewel * (x < 0.18 ? 1.0 : 0.62);
    float cut = abs(gem.x)*1.38 + abs(gem.y) - span;
    vec3 stone = mix(c1*0.48,c2,0.32+0.68*smoothstep(-edge,edge,gem.y-0.62*gem.x));
    metal = mix(metal,c1*0.35,1.0-smoothstep(0.012,0.012+edge,cut));
    metal = mix(metal,stone,1.0-smoothstep(-edge,edge,cut));
    metal = mix(metal,c0*0.58+c2*0.42,1.0-smoothstep(-0.01,0.0,pearl));
    metal = mix(metal,c2,0.52*gleam+0.16*(1.0-smoothstep(0.0,0.03,abs(shine+0.19))));
    return vec4(inked(metal,1.9*d),fillw(d,0.1));
  }`,
});

export const crownGlints = defineShape({
  name: 'crown-glints',
  about: 'A row of four-point light stars catches in succession on a diadem.',
  params: { height: 1, sweep: 0, ray: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float h = p_height;
    vec2 tip = x < 0.19 ? vec2(0.0,0.54*h) : (x < 0.53 ? vec2(0.37,0.39*h) : vec2(0.68+0.0594*h,0.27*h));
    float delta = (uv.x < 0.0 ? -tip.x : tip.x) - 0.32*tip.y - p_sweep;
    float catchLight = 1.0-smoothstep(0.0,0.40,abs(delta));
    float r = p_ray*(0.19+0.81*catchLight);
    vec2 q = abs(vec2(x,uv.y)-tip);
    vec2 v = sqrt(q*vec2(1.3,1.0));
    float d = (v.x+v.y)*(v.x+v.y)-r;
    float star = fillw(d,0.15);
    float pool = EDGE > 0.2 ? halo(length(q),r*1.18) : 0.0;
    return vec4(mix(c0,c1,star),max(star,0.72*pool));
  }`,
});
