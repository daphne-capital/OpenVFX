import { defineShape } from '../core/define.ts';

// Batch one lane of beads in pool coordinates, so they contract with the water on release.
export const tidalFoam = defineShape({
  name: 'tidal-foam',
  about: 'A string of bubbles that rolls over a crest into the throat of a whirlpool.',
  params: { eye: 0.1, curl: 6, angle: 0, clock: 0, pull: 1, count: 6, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    float fleck = 2.0;
    for (int i = 0; i < 8; i++) {
      float id = float(i);
      if (id < p_count) {
        float h = fract(p_seed + id*0.61803);
        float t = fract(p_clock + (id + h)/p_count);
        float r = p_eye + (0.93-p_eye)*pow(1.0-t, p_pull);
        float angle = p_angle + r*p_curl + 0.56*(fract(h*7.1)-0.5);
        vec2 q = uv - r*vec2(cos(angle),sin(angle));
        float width = (0.022 + 0.034*fract(h*4.8))*min(1.0,min(t*12.0,(1.0-t)*7.0));
        d = min(d, length(q) - width);
        fleck = min(fleck, length(q - width*vec2(-0.24,0.28)) - width*0.45);
      }
    }
    vec3 foam = mix(c0, c1, fillw(fleck,0.04));
    return vec4(foam, fillw(d,0.06));
  }`,
});

// The same travelling phase gives the troughs and the broken whitecaps matching contours.
export const tidalSpiral = defineShape({
  name: 'tidal-spiral',
  about: 'A scalloped whirlpool with folded waves or their broken, luminous crests.',
  params: { eye: 0.1, curl: 6, arms: 3, turn: 0, surge: 0.5, foam: 0, rough: 1, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + p_turn;
    float b = a - p_curl * r;
    float chop = sin(5.0*b + 7.0*r) + 0.55*sin(9.0*b - 11.0*r + 2.0*p_turn);
    float phase = b*p_arms + p_rough*(0.32*chop + 0.28*sin(3.0*a - 8.0*r));
    float lip = 0.74 + 0.08*cos(phase) + 0.034*p_rough*chop + 0.045*p_surge;
    float inner = p_eye*(1.0 + 0.12*sin(phase) - 0.15*p_surge);
    float edge = max(r-lip, inner-r);
    float wave = 0.5 + 0.5*cos(phase);
    float lift = smoothstep(0.0, 0.25, r-inner);
    float crest = 0.5 + 0.5*cos(phase - 0.64);
    float lace = 0.5 + 0.5*sin(3.0*a + 33.0*r + 1.2*chop + p_turn);
    if (p_foam > 0.5) {
      float w = p_breadth*(0.058 + 0.17*lace + 0.11*p_surge);
      float ridge = (1.0-crest-w)*0.16;
      float split = max(0.0, 0.36-lace)*0.26;
      float d = max(edge + 0.01, ridge + split);
      float cap = fillw(d, 0.16);
      float shine = EDGE > 0.2 ? halo(max(d, 0.0), 0.092)*p_surge*0.6 : 0.0;
      vec3 sheen = mix(c0, c1, smoothstep(0.56, 0.98, crest)*lace);
      return vec4(sheen, max(cap, shine));
    }
    float band = smoothstep(0.12, 0.9, wave + 0.13*chop);
    float light = (0.28 + 0.72*lift)*(0.24 + 0.76*band);
    if (EDGE <= 0.2) light = 0.15 + 0.78*step(0.56, light);
    vec3 sea = mix(c0, c1, light);
    float wash = 0.5 + 0.5*sin(phase*2.0 + 0.8*chop - 1.1);
    sea = mix(sea, c2, (0.25 + 0.55*wash + 0.15*crest)*(0.6 + 0.4*lift));
    sea *= (0.48 + 0.52*lift)*(0.8 + 0.2*p_surge);
    float mist = EDGE > 0.2 ? 0.44*p_surge*halo(max(edge,0.0),0.11) : 0.0;
    return vec4(inked(sea, edge), max(fillw(edge,0.22),mist));
  }`,
});
