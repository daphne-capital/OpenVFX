import { defineShape } from '../core/define.ts';

export const wardStone = defineShape({
  name: 'bog-ward-stone',
  about: 'A chipped standing stone with a lit lozenge cut into its front face.',
  params: { charge: 1, groove: 0.045 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.x -= 0.062 * q.y;
    float rock = max(max(-q.y - 0.86, q.y + 0.19*q.x - 0.82),
                     max(-q.x + 0.22*q.y - 0.66, q.x + 0.12*q.y - 0.68));
    rock = max(rock, max(-q.x*0.72 + q.y*0.7 - 0.78, q.x*0.8 + q.y*0.6 - 0.68));
    rock = max(rock, max(-q.x - 0.64*q.y - 1.12, q.x - 0.62*q.y - 1.03));
    float grain = vnoise(uv*vec2(14.0,18.0) + PLAY*5.0);
    rock += (grain-0.5)*0.043;
    float edge = max(-q.x + 0.18*q.y - 0.47, q.x + 0.15*q.y - 0.42);
    float cap = q.y + 0.27*q.x - 0.54;
    float facet = 0.27 + 0.12*floor(3.0*grain) + 0.14*q.y;
    facet = mix(facet, q.x < 0.0 ? 0.75 : 0.14, step(0.0,edge));
    facet = mix(facet, 0.94, step(max(0.0,edge*0.9),cap));
    facet *= 1.0 - 0.45*step(q.y, -0.56 - q.x*0.26);
    vec3 stone = mix(c0*0.36, c1, facet*0.78);
    vec2 r = vec2(q.x+0.04, q.y-0.09);
    float cut = abs(abs(r.x)*0.84 + abs(r.y)*0.56 - 0.205);
    cut = min(cut, max(abs(r.x),abs(r.y+0.42)-0.25));
    cut = min(cut, max(abs(abs(r.x)-0.18+(r.y+0.26)*0.66)*0.8,abs(r.y+0.39)-0.13));
    float g = max(p_groove, PIXEL*0.57);
    vec3 lit = mix(stone, c1, p_charge*0.72*halo(cut,0.23));
    float contrast = 1.0 - smoothstep(0.22,0.64,max(c2.r,max(c2.g,c2.b)));
    vec3 bevel = c0*0.12;
    vec3 rune = mix(c2, c1 / max(0.04,max(c1.r,max(c1.g,c1.b))) * 1.55, contrast);
    lit = mix(lit,bevel,fillw(cut-1.55*g,0.065)*p_charge);
    lit = mix(lit, mix(c0*0.29,rune,p_charge),fillw(cut-g,0.055));
    return vec4(inked(lit,rock),fillw(rock,0.32));
  }`,
});

export const marshVeil = defineShape({
  name: 'bog-ward-veil',
  about: 'A low ragged shelf of water vapour with wind-carved hollows and a curling lit lip.',
  params: { phase: 0, drift: 0, curl: 1, thinness: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float t = p_phase + p_drift;
    float broad = sin(x*5.3+t) + 0.56*sin(x*9.7-t*1.4);
    float y = uv.y - p_curl*0.13*broad;
    float roll = vnoise(vec2(5.6*x + t, 2.1*y + 0.65*broad + p_phase));
    float fold = vnoise(vec2(10.5*x - 0.43*t, 4.2*y + roll*2.3));
    float lip = 0.41 + p_curl*(0.44*(roll-0.5)+0.23*(fold-0.5));
    float d = length(vec2(1.08*x, y*0.71)) - 0.94;
    d = max(d,abs(y) - lip*p_thinness*(1.0-x*x));
    float band = smoothstep(-0.31,0.34,y+0.23*(roll-0.5));
    vec3 fog = mix(c0,c1,EDGE > 0.2 ? band : step(0.48,band));
    float rim = smoothstep(-0.15,-0.035,d)*smoothstep(0.04,0.31,y);
    fog = mix(fog,c2,rim*0.88);
    float a = fillw(d,0.45);
    if (EDGE > 0.2) a *= 0.42+0.48*roll;
    return vec4(inked(fog,d*2.1),a);
  }`,
});

export const wardAura = defineShape({
  name: 'bog-ward-aura',
  about: 'A nimbus of light with tapering shafts behind the ward.',
  params: { flare: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x+0.0001);
    float rays = pow(0.5+0.5*cos(a*11.0+sin(a*4.0)),4.0);
    float d = r - 0.51 - p_flare*(0.065*sin(a*5.0)+0.31*rays);
    float light = halo(r,0.91)*(0.7+0.3*rays);
    return vec4(mix(c0,c1,1.0-smoothstep(0.14,0.75,r)),EDGE > 0.2 ? light : fillw(d,0.12));
  }`,
});
