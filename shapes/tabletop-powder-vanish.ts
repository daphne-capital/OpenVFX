import { defineShape } from '../core/index.ts';

export const powderTable = defineShape({
  name: 'powder-table',
  about: 'Foreshortened worktop with a bevel, plank joints and cut grain.',
  params: { depth: 0.47 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float side = abs(q.x) + q.y * 0.115 - 0.825;
    float face = max(side, (abs(q.y) - 0.77) * p_depth);
    float lip = max(abs(q.x) - 0.913, abs(uv.y + 0.77 * p_depth + 0.05) - 0.052);
    float below = -uv.y - 0.77 * p_depth;
    float legs = max(abs(abs(uv.x) - 0.763) - 0.077 + 0.065 * below, abs(below - 0.19) - 0.16);
    float edge = min(min(face, lip), legs);
    vec2 wood = vec2(q.x / (0.825 - 0.115 * q.y), q.y);
    float joint = abs(fract((wood.y + 0.77) * 1.948) - 0.5);
    float grain = vnoise(wood * vec2(4.0, 31.0) + SEED * 7.0);
    float line = smoothstep(0.43, 0.49, joint);
    vec3 top = mix(c1, c0, 0.18 + 0.33 * grain - 0.17 * line) * 0.63;
    vec3 frame = mix(c1, c2, 0.72) * 0.58;
    vec3 rgb = mix(top, frame, step(0.0, face));
    rgb = mix(rgb, frame * (0.62 + 0.32 * step(0.76, abs(uv.x))), step(0.099, below));
    rgb = mix(rgb, c2, 0.72 * stroke(uv.y + 0.77 * p_depth, 0.026));
    return vec4(inked(rgb, edge), fillw(edge, 0.16));
  }`,
});

export const powderSpill = defineShape({
  name: 'powder-spill',
  about: 'A bank of powder with a stippled fringe, a lit crest and a broken receding edge.',
  params: { depth: 0.47, spread: 0.68, front: -1, grit: 28 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth) / p_spread;
    vec2 seed = vec2(PLAY * 11.0, PLAY * 5.0);
    float drift = vnoise(q * 4.2 + seed);
    float crumbs = vnoise(uv * p_grit + seed);
    float bank = length(vec2(q.x, (q.y - 0.06 * sin(5.0 * q.x)) * 1.36)) - 0.67;
    float border = bank + 0.37 * (drift - 0.5) + 0.42 * (crumbs - 0.5);
    float wipe = p_front - q.x + 0.16 * sin(q.y * 5.0 + PLAY) + 0.46 * (crumbs - 0.5);
    float d = max(border, wipe) * p_spread * p_depth;
    float crest = smoothstep(-0.22, 0.22, q.y - q.x * 0.24 + (drift - 0.5) * 0.4);
    vec3 rgb = mix(c1, c0, 0.34 + 0.66 * crest);
    rgb = mix(rgb, c2, smoothstep(0.41, 0.81, crumbs + crest * 0.22));
    return vec4(inked(rgb, d * 3.0), fillw(d, 0.06));
  }`,
});
