import { defineShape } from '../core/index.ts';

// A swept liquid bead. The reflection bends around the lower rim like a horizon
// seen in a convex mirror, with a glint just above the horizon.
export const silverBead = defineShape({
  name: 'silver-bead',
  about: 'A polished liquid bead with a pinched neck and a curved reflection.',
  params: { silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.15, 1.42) + vec2(-0.17, 0.0);
    float neck = max(-q.x, 0.0);
    q.y *= 1.0 + neck * neck * 0.85;
    float d = length(q) - 0.92 - 0.15 * neck * neck;
    float horizon = q.y - 0.28 * q.x + 0.42 * q.x * q.x + 0.13;
    float sky = smoothstep(-0.06, 0.08, horizon);
    float rim = smoothstep(0.56, 0.88, length(q));
    float shine = fillw(length((q - vec2(-0.12,0.41)) * vec2(0.65,1.55)) - 0.23, 0.2);
    vec3 metal = mix(c1 * 0.44, c0, 0.18 + sky * 0.68);
    metal = mix(metal, c2, max(shine, rim * (0.5 - 0.44*q.y)));
    float grey = (metal.r + metal.g + metal.b) / 3.0;
    metal = mix(metal, vec3(grey), p_silver);
    return vec4(inked(metal,d), fill(d));
  }`,
});

export const silverVeil = defineShape({
  name: 'silver-veil',
  about: 'A thin bank of rolling mist swept into two overlapping wisps.',
  params: { silver: 1, flow: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv;
    float phase = SEED*6.28 + U*p_flow;
    float n = vnoise(vec2(p.x*4.0 - phase, p.y*2.0 + PLAY*5.0));
    p.y += 0.18*sin(p.x*5.0+phase) + 0.24*(n-0.5);
    float d = length(p * vec2(1.08,1.85)) - 0.74 + 0.25*(n-0.5);
    vec3 mist = mix(c0,c1,smoothstep(-0.38,0.24,p.y));
    float grey = (mist.r + mist.g + mist.b) / 3.0;
    mist = mix(mist,vec3(grey),p_silver);
    float ribbon = abs(uv.y + 0.09*sin(uv.x*5.0+phase) + 0.12*(n-0.5));
    float bank = length(vec2(p.x, ribbon*6.8)) - 0.81 + n*0.18;
    float a = EDGE > 0.2 ? halo(max(0.0,d+0.45),0.65) : fill(bank);
    return vec4(mist,a);
  }`,
});
