import { defineShape } from '../core/define.ts';

export const passingHawk = defineShape({
  name: 'passing-hawk-shadow',
  about: 'A broad, fingered wing shadow with a fan tail and a soft penumbra.',
  params: { softness: 0.1, shade: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    float x = 1.2*abs(uv.x);
    float y = -1.2*uv.y;
    float wrist = smoothstep(0.0, 0.62, x);
    float tip = smoothstep(0.58, 0.96, x);
    float bar = sin(44.0 * (y + 0.47*x));
    float fore = 0.14 + 0.135*wrist - 0.17*tip;
    float aft = -0.18 + 0.17*wrist - 0.14*tip + 0.014*sin(x*61.0);
    float reach = 0.9 - 0.05*bar - 1.35*abs(y + 0.03)*abs(y + 0.03);
    float wings = max(max(y-fore, aft-y), x-reach);
    float chest = (length(vec2(2.85*x, y-0.015))-0.36)*0.53;
    float head = length(vec2(x,y-0.327))-0.083;
    float tail = max(x-0.034+0.31*y, max(y+0.17, -y-0.57+1.1*x*x));
    float d = min(min(wings,tail),min(chest,head));
    vec3 umbra = mix(c0,c1,smoothstep(-0.115,0.0,d)*0.6)*p_shade;
    vec3 rgb = mix(umbra,c2,0.53*smoothstep(-0.072,0.042,d));
    float pen = halo(max(0.0,d),p_softness);
    return vec4(inked(rgb,d*2.6),max(fillw(d,0.4),0.63*EDGE*pen));
  }`,
});

export const bankingSwift = defineShape({
  name: 'banking-swift',
  about: 'Overhead swift with bent, tapered wings, a pale shoulder and a forked tail.',
  params: { fold: 0.2, bank: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x)/(1.0-p_fold+uv.x*p_bank);
    float y = uv.y;
    float sweep = smoothstep(0.32,0.97,x);
    float ridge = 0.055+0.15*smoothstep(0.0,0.47,x)-(0.44+p_fold*0.6)*sweep;
    float width = 0.166*(1.0-smoothstep(0.25,0.95,x));
    float wing = max(abs(y-ridge)-width,x-0.93);
    float keel = (length(vec2(2.45*x,y+0.018))-0.335)*0.62;
    float tail = max(abs(x+0.29*y)-0.087, max(y+0.16,-y-0.51+abs(x-0.15)));
    float d = min(min(keel,wing),tail);
    vec3 paint = mix(c0,c1,smoothstep(0.36,0.64,x));
    paint = mix(paint,c2,0.85*smoothstep(0.03,0.11,y-ridge+0.07)*(1.0-smoothstep(0.28,0.55,x)));
    return vec4(inked(paint,d*1.45),fillw(d,0.42));
  }`,
});
