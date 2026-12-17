import { defineShape } from '../core/define.ts';

export const tideDinghy = defineShape({
  name: 'tide-dinghy',
  about: 'A round-bellied hull, two filled sails and a flying pennant turning about the keel.',
  params: { roll: 0, flutter: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float cs = cos(p_roll), sn = sin(p_roll);
    vec2 q = vec2(cs*uv.x + sn*uv.y, cs*uv.y - sn*uv.x);
    float x = q.x, y = q.y;
    float deck = 0.105 + 0.21*x*x;
    float hull = max(y-deck, max(abs(x)-0.50-0.67*y, -0.16+0.55*x*x-y));
    float mast = max(abs(x+0.056)-0.027, abs(y-0.47)-0.415);
    float a = clamp((y-0.18)/0.57, 0.0, 1.0);
    float curve = a*(1.0-a);
    float mainSail = max(max(0.18-y, y-0.75), max(-0.005-x, x-0.49*(1.0-a)-0.28*curve));
    float jib = max(max(0.18-y, y-0.66), max(x+0.105, -x-0.46+0.73*(y-0.18)-0.14*curve));
    float flag = max(max(x+0.05, -x-0.36), abs(y-0.82-0.018*sin(20.0*x+p_flutter))-0.13-0.32*x);
    float sails = min(mainSail,jib);
    float d = min(min(hull,mast), min(sails,flag));
    vec3 cloth = mix(c1, c0, 0.18 + 0.65*fillw(abs(y-0.31)-0.043,0.07));
    if (jib < mainSail) cloth = mix(c0,c1,0.27);
    vec3 paint = mix(c0,c2,fillw(y-deck+0.102,0.08)*0.7);
    paint = mix(paint,c1,fillw(abs(y-deck+0.058)-0.018,0.045));
    vec3 col = hull <= min(mast,sails) ? paint : (sails < mast ? cloth : mix(c0,c1,0.42));
    col = flag < d+0.001 ? c0 : col;
    return vec4(inked(col, 2.6*d),fillw(d,0.12));
  }`,
});

export const tideSwell = defineShape({
  name: 'tide-swell',
  about: 'A tapered bank of water with a rolling lip and a scalloped band of reflected sky.',
  params: { height: 0.15, phase: 0, depth: 0.45, span: 2, rear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * p_span;
    float a = 2.4*x+p_phase;
    float crest = 0.22 + p_height * (sin(a) + 0.24*sin(2.3*x+a-0.7));
    float lip = uv.y-crest;
    float bottom = -uv.y - p_depth + 0.38*uv.x*uv.x + 0.038*sin(3.9*x-p_phase);
    float edge = abs(uv.x) - 0.965 + 0.56*uv.y*uv.y;
    float d = length(max(vec2(max(lip, bottom), edge)+0.06,vec2(0.0))) - 0.06;
    float band = lip + 0.275 + 0.055*cos(5.0*x-p_phase);
    vec3 col = mix(c0, c1, 0.65*fillw(band,0.12));
    col = mix(col,c2,fillw(-lip-0.056-0.019*sin(a*2.0),0.065)*(1.0-0.55*p_rear));
    return vec4(inked(col,2.5*d),fillw(d,0.15));
  }`,
});
