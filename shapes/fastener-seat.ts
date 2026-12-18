import { defineShape } from '../core/index.ts';

// A stationary washer under a hexagonal screw. The head turns under a fixed light.
export const fastenerSeat = defineShape({
  name: 'fastener-seat',
  about: 'A chamfered hex head with a recessed slot and a witness mark on its washer.',
  params: { turn: 0, slot: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.91;
    vec2 lightDir = vec2(-0.6, 0.8);
    float lightSide = dot(uv, lightDir);
    vec3 rim = mix(c1, c0, smoothstep(-0.6, 0.6, lightSide));
    rim = mix(rim, c2, stroke(r - 0.85, 0.035) * smoothstep(-0.1, 0.6, lightSide));
    rim = mix(rim, c1 * 0.42, fillw(r - 0.76, 0.18));
    rim = mix(rim, c2, fillw(max(abs(uv.x) - 0.036, 0.76 - uv.y), 0.05));
    float cs = cos(p_turn);
    float sn = sin(p_turn);
    vec2 q = vec2(cs * uv.x + sn * uv.y, cs * uv.y - sn * uv.x);
    vec2 a = abs(q);
    float h = max(a.y, dot(a, vec2(0.8660254, 0.5)));
    float bevel = h - 0.61;
    vec3 edge = mix(c1 * 0.56, c2, smoothstep(-0.16, 0.32, lightSide));
    vec3 face = mix(c0, c2, 0.28 + 0.32 * lightSide);
    face = mix(face, c2, 0.23 * fillw(abs(lightSide - 0.24) - 0.075, 0.09));
    vec3 head = mix(edge, face, fillw(h - 0.51, 0.12));
    vec2 cut = a - vec2(0.425, p_slot);
    float groove = max(cut.x, cut.y);
    head = mix(head, c2, fillw(groove - 0.035, 0.05));
    head = mix(head, c1 * 0.32, fillw(groove, 0.09));
    head = mix(head, c1, fillw(max(abs(q.y + p_slot * 0.69) - p_slot * 0.2, cut.x), 0.045));
    vec3 col = mix(rim, inked(head, bevel), fillw(bevel, 0.15));
    return vec4(inked(col, d), fillw(d, 0.16));
  }`,
});

export const fastenerLedge = defineShape({
  name: 'fastener-ledge',
  about: 'A narrow shelf with a lit top plane, front lip and two tapered supports.',
  params: { depth: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = -uv.y;
    float lip = max(x - 0.92, abs(y - 0.5 * p_depth) - 0.5 * p_depth);
    float top = max(x - 0.92 - y * 0.68, abs(y + 0.045) - 0.045);
    float brace = max(abs(x - 0.63) + 0.24 * (y - p_depth) - 0.115, abs(y - p_depth - 0.1) - 0.11);
    float d = min(min(lip, top), brace);
    vec3 col = mix(c1 * 0.52, c0, fillw(lip, 0.1));
    col = mix(col, c1, fillw(max(lip, 0.72 * p_depth - y), 0.05));
    col = mix(col, c2, fillw(top, 0.08));
    return vec4(inked(col, d), fillw(d, 0.1));
  }`,
});
