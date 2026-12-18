import { defineShape } from '../core/index.ts';

export const hullWake = defineShape({
  name: 'hull-wake',
  about: 'A curled waterline travelling with a piece of the boat.',
  params: { swell: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = abs(length(uv*vec2(1.0, 3.7)) - 0.77 - 0.085*p_swell) - 0.105;
    return vec4(mix(c0,c1,0.5+0.5*uv.x), fillw(0.35*d,0.08));
  }`,
});

export const brokenBow = defineShape({
  name: 'broken-bow',
  about: 'Sheared hull with a raised prow, a bright gunwale and a pair of inset portholes.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float prow = max(0.0, uv.x + 0.05);
    float rail = 0.24 + 0.33 * prow * prow;
    float keel = -0.37 + 0.42 * max(0.0, uv.x - 0.16);
    float tear = -0.73 + 0.18 * abs(fract(uv.y * 4.5) * 2.0 - 1.0);
    float d = max(max(uv.y - rail, keel - uv.y), max(tear - uv.x, uv.x - 0.65 - 0.52 * uv.y));
    float stripe = rail - uv.y;
    vec3 col = mix(c1, c0, 0.28 + 0.5 * smoothstep(-0.35, 0.24, uv.y));
    col = mix(col, c1, fillw(abs(stripe - 0.13) - 0.034, 0.1));
    col = mix(col, c2, fillw(stripe - 0.09, 0.14));
    float port = length(vec2(abs(uv.x + 0.02) - 0.24, uv.y + 0.026 - 0.08 * uv.x));
    col = mix(col, c2, fillw(port - 0.116, 0.2));
    col = mix(col, c1 * 0.55, fillw(port - 0.077, 0.15));
    return vec4(inked(col, d), fillw(d, 0.45));
  }`,
});

export const shipsHelm = defineShape({
  name: 'ships-helm',
  about: 'Eight knobbed spokes, a thick outer rim and a bright axle cap.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 q = abs(uv);
    q = vec2(max(q.x,q.y), min(q.x,q.y));
    vec2 f = vec2(max(q.x, (q.x+q.y)*0.707107), min(q.y,(q.x-q.y)*0.707107));
    float spoke = max(f.y - 0.057, f.x - 0.86);
    float grip = length(f - vec2(0.843, 0.0)) - 0.088;
    float rim = abs(r - 0.59) - 0.095;
    float d = min(min(spoke, grip), min(rim, r-0.204));
    vec3 col = mix(c1, c0, fillw(min(rim,grip), 0.18));
    col = mix(col, c2, fillw(min(abs(r-0.62)-0.027, r-0.132), 0.1));
    return vec4(inked(col, d), fillw(d, 0.22));
  }`,
});

export const floePrism = defineShape({
  name: 'floe-prism',
  about: 'A double-ended ice prism with three cut faces and a passing reflection.',
  params: { gleam: 0, tilt: 0, wake: 0.85 },
  glsl: `vec4 shape(vec2 point) {
    vec2 flow = vec2(point.x, (point.y + 0.52)*3.25);
    float ring = max(abs(length(flow) - 0.84*p_wake) - 0.122, 0.13 - abs(flow.y + 0.35*flow.x));
    vec2 uv = rot2(p_tilt) * point;
    float x = uv.x + 0.05 * uv.y;
    float d = max(abs(x)-0.51, max(0.76*abs(x) + 0.66*uv.y - 0.58, 0.57*abs(x)-0.78*uv.y-0.64));
    float ridge = x + 0.11 - uv.y*0.1;
    float crown = uv.y - 0.16 - 0.47 * abs(ridge);
    vec3 col = mix(c1, c0, fillw(ridge, 0.15));
    col = mix(col, c2, fillw(-crown, 0.32));
    col = mix(col, c1, 0.5 * fillw(uv.y + 0.38 + 0.32*abs(ridge), 0.2));
    col = mix(col, c2, fillw(abs(ridge) - 0.033, 0.1));
    col = mix(col, c2, 0.65 * fillw(abs(uv.y - x*0.52 - p_gleam) - 0.065, 0.14));
    float body = fillw(d, 0.46);
    vec3 water = mix(c1, c0, 0.5 + 0.5 * flow.x);
    return vec4(mix(water, inked(col,d), body), max(body, fillw(0.35 * ring, 0.09)));
  }`,
});
