import { defineShape } from '../core/index.ts';

// The open jaw and the socket share a forged spine. The tool pivots about the grip.
export const benchWrench = defineShape({
  name: 'bench-wrench',
  about: 'Combination wrench with an open jaw, a stamped channel and a hex socket.',
  params: { lift: 0, turn: 0, reach: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_turn) * (uv - vec2(0.0, 0.17 + p_lift));
    vec2 jaw = q + vec2(0.56 * p_reach, 0.0);
    vec2 slot = vec2(0.88 * jaw.x - 0.475 * jaw.y, 0.475 * jaw.x + 0.88 * jaw.y);
    float mouth = max(slot.x - 0.044, abs(slot.y) - 0.082);
    float head = max(length(jaw) - 0.17, -mouth);
    vec2 socket = q - vec2(0.60 * p_reach, 0.0);
    vec2 h = abs(socket);
    float hole = max(h.y, dot(h, vec2(0.866, 0.5))) - 0.064;
    float endCap = max(length(socket) - 0.123, -hole);
    float shaft = max(abs(q.x) - 0.50 * p_reach, abs(q.y) - 0.062 - 0.05 * q.x * q.x);
    float d = min(head, min(endCap, shaft));
    float groove = length(vec2(max(abs(q.x - 0.03) - 0.35 * p_reach, 0.0), q.y)) - 0.031;
    vec3 metal = mix(c1, c0, smoothstep(-0.064, 0.025, q.y));
    metal = mix(metal, c1, fillw(groove, 0.07));
    float bevel = fillw(abs(d + 0.023) - 0.009, 0.04) * step(-0.02, q.y);
    float glint = max(0.0, 1.0 - (9.0 + PLAY * 6.0) * abs(q.x - 0.5 * q.y - p_shine));
    metal = mix(metal, c2, max(bevel * 0.85, glint));
    return vec4(inked(metal, d * 2.8), fillw(d, 0.09));
  }`,
});

export const workGlove = defineShape({
  name: 'work-glove',
  about: 'A cuffed glove with four curled fingers that uncurl in sequence and a crossing thumb.',
  params: { lift: 0, turn: 0, open: 0, span: 1, withdraw: 0 },
  glsl: `float gloveLine(vec2 q, vec2 a, vec2 b, float r) {
    vec2 ab = b - a;
    return length(q - a - ab * clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0)) - r;
  }
  vec4 shape(vec2 uv) {
    float scale = max(0.001, p_span * (1.0 - p_withdraw));
    vec2 q = rot2(p_turn) * (uv * 1.1 - vec2(0.08 * p_open, 0.17 + p_lift));
    q = (q - vec2(0.0, 0.28 * p_span)) / scale + vec2(0.0, 0.28);
    float palm = length(max(abs(q - vec2(0.012, 0.172)) - vec2(0.127, 0.057), 0.0)) - 0.081;
    float cuff = length(max(abs(q - vec2(0.024, 0.344)) - vec2(0.137, 0.032), 0.0)) - 0.022;
    float fingers = 1.0;
    float seam = 1.0;
    for (int i = 0; i < 4; ++i) {
      float n = float(i);
      float x = (n - 1.5) * 0.101;
      float bend = smoothstep(0.0, 0.8, p_open - 0.06 * n);
      float tip = -0.032 + 0.011 * (n - 1.0) * (n - 1.0) - bend * (0.10 - 0.02 * abs(n - 1.0));
      vec2 a = vec2(x, 0.125);
      vec2 b = vec2(x * (1.0 + 0.48 * bend) - 0.014, tip);
      float finger = gloveLine(q, a, b, 0.051 - 0.002 * n);
      fingers = min(fingers, finger);
      seam = min(seam, abs(finger + 0.007));
    }
    float thumb = gloveLine(q, vec2(-0.154, 0.17), vec2(-0.043 - 0.245 * p_open, 0.066 - 0.064 * p_open), 0.066);
    float d = min(min(palm, cuff), min(fingers, thumb));
    vec3 col = mix(c1, c0, 0.72 + 0.28 * smoothstep(-0.035, 0.18, q.y));
    col = mix(col, c1, fillw(seam - 0.006, 0.025) * (1.0 - smoothstep(0.045, 0.145, q.y)));
    col = mix(col, c1, fillw(thumb - 0.012, 0.055));
    col = mix(col, c0, fillw(thumb, 0.055));
    col = mix(col, c2, 0.65 * fillw(abs(thumb + 0.016) - 0.007, 0.02) * step(0.105, q.y));
    vec3 band = mix(c1, c2, fillw(abs(q.y - 0.335) - 0.012, 0.03));
    col = mix(col, band, fillw(cuff, 0.08));
    return vec4(inked(col, d * 3.0), fillw(d * scale, 0.07));
  }`,
});
