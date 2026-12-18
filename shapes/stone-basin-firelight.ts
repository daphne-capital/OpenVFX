import { defineShape } from '../core/index.ts';

// Project the same ring twice, once at the lip and once at the narrower foot.
export const cutBasin = defineShape({
  name: 'cut-basin',
  about: 'A bevelled stone water bowl with radial joints and a shadow under its lip.',
  params: { depth: 0.49, stones: 13 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    float r = length(q);
    float low = length(vec2(uv.x, (uv.y+0.24)/p_depth)) / 0.82;
    float a = atan(q.y, q.x+0.00001) / 6.2831853 + 0.5;
    float block = a*p_stones + 0.32;
    float joint = abs(fract(block+0.5)-0.5);
    float face = hash21(vec2(mod(floor(block),p_stones),PLAY));
    float nick = max(0.0, 0.065-joint)*0.38;
    float rim = r-0.94+nick;
    float side = low-0.94;
    float d = min(rim, side);
    float grain = vnoise(uv*42.0+PLAY*8.0);
    float bevel = fillw(abs(r-0.902)-0.02,0.08);
    float seam = fillw(joint-0.033,0.055);
    vec3 rock = mix(c0,c1,0.18+0.45*face);
    vec3 top = mix(rock,c2,0.18+0.38*bevel) * (0.6+0.28*grain+0.26*face);
    vec3 wall = mix(c0,rock,0.4) * (0.23+0.26*face+0.11*grain);
    wall *= 1.0-0.46*fillw(r-1.035,0.09);
    vec3 stone = mix(wall,top,fillw(rim,0.09));
    stone *= 1.0-0.56*seam;
    stone *= 1.0-0.58*fillw(r-0.807,0.08);
    return vec4(inked(stone,d),fillw(d,0.2));
  }`,
});

const pool = `
  vec2 q = uv / vec2(1.0, p_depth);
  float t = U*6.2831853;
  float phase = PLAY*6.2831853;
  float chop = sin(2.0*t+phase+q.y*12.0+2.3*q.x) + 0.52*sin(q.y*26.0+8.0*q.x-t);
  float wave = (q.y+0.78)*p_waves*4.03 + 1.2*sin(q.x*5.0+t+phase) + 2.0*t + 0.84*chop;
  float shift = p_wobble*(sin(wave*0.5+phase)+0.63*sin(3.0*t+q.y*8.0+phase));
`;

export const poolSurface = defineShape({
  name: 'basin-pool-surface',
  about: 'Dark water with travelling crescent highlights along the rim.',
  params: { depth: 0.49, waves: 8, wobble: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    ${pool}
    float d = length(q)-0.775;
    float eddy = length(q+vec2(shift*0.23,0.022*sin(wave)));
    float crest = fillw(abs(eddy-0.705)-0.012,0.045) * smoothstep(0.12,0.48,abs(q.x));
    float sliver = fillw(abs(cos(wave))-0.16,0.16)*smoothstep(0.3,0.8,sin(q.x*16.0+q.y*4.0+t));
    vec3 water = mix(c0,c1,0.18+0.12*cos(wave)) * (0.26-0.13*q.y);
    water = mix(water,c2,0.49*crest+0.22*sliver);
    return vec4(water, fillw(d,0.13));
  }`,
});

export const fireMirror = defineShape({
  name: 'basin-fire-mirror',
  about: 'A flickering column broken into moving, offset tongues of reflected light.',
  params: { depth: 0.49, waves: 8, wobble: 0.1, spread: 0.24, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
    ${pool}
    float y = clamp((0.77-q.y)/1.54,0.0,1.0);
    float bend = sin(2.0*t+phase)+0.44*sin(5.0*t+phase);
    float x = q.x-shift-0.072*bend*p_sway*y;
    float w = p_spread*(0.48+0.6*sin(3.14*y))*(1.0+0.30*chop+0.24*sin(wave+0.7));
    float bar = abs(x)/w;
    float d = max((bar-1.0)*w, (0.23*chop-0.08-cos(wave))*0.046);
    float clipEdge = length(q)-0.76;
    float hot = fillw(max((bar-0.46)*w,(0.59-cos(wave))*0.06),0.06);
    vec3 fire = mix(c0,c1,0.06+0.22*y);
    fire = mix(fire,c2,hot*(0.58-0.27*y));
    float spill = halo(max(0.0,abs(x)-w*0.21),p_spread*1.6)*0.45;
    float mask = max(fillw(d,0.052),EDGE>0.2 ? spill : 0.0);
    return vec4(fire,mask*fillw(clipEdge,0.07));
  }`,
});

export const lampFlame = defineShape({
  name: 'basin-lamp-flame',
  about: 'A curling flame with a hot heart rooted at the far lip of the bowl.',
  params: { depth: 0.49, height: 0.38, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = U*6.2831853;
    float phase = PLAY*6.2831853;
    float bend = sin(2.0*t+phase)+0.44*sin(5.0*t+phase);
    float h = p_height*(1.0+0.075*p_sway*sin(4.0*t+phase));
    float y = (uv.y-p_depth*0.79)/h;
    float f = clamp(y,0.0,1.0);
    float x = uv.x-p_sway*f*(0.072*bend+0.05*sin(6.0*f-3.0*t+phase));
    float width = 0.46*h*sqrt(max(0.0,sin(f*3.141593)))*(1.0-f);
    float d = max(abs(x)-width,max(-y,y-1.0)*h);
    float heart = fillw(abs(x+0.014)-width*0.49+0.043*f,0.065);
    vec3 flame = mix(mix(c0,c1,0.14*f),c2,0.54*heart);
    float glow = EDGE>0.2 ? halo(max(d,0.0),0.125)*0.32*(1.0-smoothstep(0.89,0.995,uv.y)) : 0.0;
    return vec4(flame,max(fillw(d,0.09),glow));
  }`,
});
