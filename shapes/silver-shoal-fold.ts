import { defineShape } from '../core/define.ts';

export const foldingHerring = defineShape({
  name: 'folding-herring',
  about: 'A fork-tailed herring with a dark back, reflective gill plate and bending tail stock.',
  params: { beat: 0, bank: 0, shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 fish = uv * 1.24;
    float x = fish.x;
    float y = fish.y - p_beat * pow(max(0.0, 0.25 - x), 2.0);
    float a = (x - 0.13) / 0.74;
    float girth = (0.325 + 0.075 * p_bank) * sqrt(max(0.0, 1.0 - a*a)) * (1.0 + 0.37*a);
    float body = max(abs(y) - girth, abs(x-0.13)-0.74);
    float fork = max(abs(y) - 0.095 + 0.86*(x+0.48), -0.68 - x - 0.76*abs(y));
    fork = max(fork, -0.95 - x);
    float fin = max(y - 0.48 + abs(x + 0.05)*0.88, 0.13 - y);
    float d = min(min(body, fork), fin);
    float side = smoothstep(-0.24, 0.03, y) * (1.0-smoothstep(0.035,0.16,y));
    float band = 1.0-smoothstep(0.025,0.085,abs(y+0.025-0.04*x));
    vec3 col = mix(c1, c0, 0.38 + 0.62*side);
    col = mix(col, c1*0.54, smoothstep(0.055,0.16,y));
    col = mix(col, c2, min(1.0, side*(0.48 + 0.52*p_bank) + band*0.56));
    col = mix(col, mix(c1,c2,0.32), smoothstep(0.4,0.63,-x));
    float eye = length(vec2(x-0.59,y-0.046));
    col = mix(col, c2, fillw(eye-0.10,0.09));
    col = mix(col, c1*0.14, fillw(eye-0.064,0.06));
    return vec4(inked(col*(1.0-p_shade),d),fillw(d,0.25));
  }`,
});

export const shoalShade = defineShape({
  name: 'shoal-shade',
  about: 'The oblique shadow of a broad wing crossing the water overhead.',
  params: { crossing: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - p_crossing + uv.y*0.12;
    float h = abs(uv.y);
    float spine = x - 0.36*h*h - 0.13*h;
    float wing = abs(spine) - 0.26*(1.0-smoothstep(0.0,0.76,h));
    float body = length(vec2(x*0.63,uv.y))-0.198;
    float tail = max(abs(uv.y-0.08*sin(6.0*x)) - 0.044 + 0.045*x, abs(x-0.47)-0.37);
    float d = min(min(max(wing,h-0.76),body),tail);
    float mask = 1.0-smoothstep(0.78,0.98,length(uv));
    return vec4(c0, (EDGE < 0.2 ? fill(d+0.13*(1.0-p_depth))*step(0.45,mask) : halo(max(d,0.0),0.13)*mask*p_depth*0.58));
  }`,
});
