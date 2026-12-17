import { defineShape } from '../core/index.ts';

// The two roots of the arch give an updraft and a shorter, unraveling return.
export const mistFountain = defineShape({
  name: 'ambient-mist-fountain',
  about: 'A pair of vapor curls fed by a pulsing updraft, or a shallow bed of drifting mist.',
  params: { bank: 0, breadth: 0.5, beat: 0.3, drift: 1, opacity: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    float turn = 6.2831853 * U;
    vec2 phase = vec2(cos(turn), sin(turn));
    vec2 q = uv;
    float key = PLAY * 13.0;
    vec2 flow = vec2(phase.x, phase.y) * p_drift;
    vec2 tex = q * vec2(4.0, 3.5) + key;
    float eddy = vnoise(tex * 1.7 + flow) - 0.5;
    float lace = fbm(tex * 2.7 - flow * 1.3 + eddy * 1.7) - 0.5;
    float d;
    float vein;
    if (p_bank > 0.5) {
      float x = q.x + eddy * 0.1;
      float y = q.y - 0.055 - eddy * 0.085;
      float fold = y / p_breadth + 0.19 * sin(6.0 * x + flow.y) + 0.24 * eddy;
      float a = length(vec2((x - 0.13) * 1.12, (fold + 0.24) * 1.8)) - 0.76;
      float b = length(vec2((x + 0.17) * 1.12, (fold - 0.33) * 1.95)) - 0.72;
      float wisp = length(vec2((x - 0.04) * 1.55, (fold - 0.79) * 3.0)) - 0.64;
      d = min(min(a, b), wisp) * p_breadth - lace * 0.135 - 0.018;
      vein = 0.42 + 0.35 * sin(6.8 * fold + eddy * 3.0 + flow.x) + lace * 1.4;
    } else {
      float lift = 0.76 + p_beat * (0.32 * sin(turn * 2.0 - 1.4) - 0.18);
      float y = q.y / lift;
      float sway = (0.04 * flow.x + 0.13 * eddy) * y;
      float side = q.x > sway ? 1.0 : -1.0;
      float x = abs(q.x - sway) + (0.055 * eddy + 0.095 * lace) * smoothstep(0.0, 0.4, y);
      float wave = sin(turn * 2.0 - 5.0 * y + side * 0.32);
      float h = 0.8 + 0.06 * side * phase.y * p_drift + 0.045 * wave;
      float root = sqrt(max(0.0, 1.0 - y / h));
      float fan = p_breadth * (1.0 + p_beat * 0.35 * wave);
      float inner = fan * (1.0 - root);
      float outer = fan * (1.0 + root);
      float radius = 0.054 + 0.085 * smoothstep(0.1, 0.84, y) + 0.02 * wave;
      float up = abs(x - inner) - radius;
      float back = max(abs(x - outer) - radius * 0.71, (0.56 - y) * 0.65);
      float curl = length(vec2(max(min(up, back) + radius, 0.0), max(y - h, 0.0))) - radius;
      float stem = length(vec2(x, max(y - 0.81, 0.0) * 0.74)) - (0.075 + 0.052 * wave + 0.055 * y);
      d = max(-q.y - 0.012, min(curl, stem) - 0.11 * lace);
      vein = 0.44 + 0.3 * wave + 1.6 * lace - 2.9 * d - 0.32 * y;
    }
    d = max(d, max(abs(q.x), abs(q.y)) - 0.88);
    float tone = smoothstep(0.02, 0.96, vein);
    if (EDGE < 0.2) {
      tone = floor(tone * 2.99) * 0.5;
      d += (p_bank > 0.5 ? -0.006 : 0.018) - 0.035 * lace;
    }
    vec3 col = mix(mix(c0, c1, min(1.0, tone * 2.0)), c2, max(0.0, tone * 2.0 - 1.0));
    if (EDGE < 0.2) return vec4(inked(col, d), fillw(d, 0.18));
    float cloud = smoothstep(-0.09, 0.17, -d) * (0.53 + 0.47 * tone);
    return vec4(col, cloud * p_opacity);
  }`,
});
