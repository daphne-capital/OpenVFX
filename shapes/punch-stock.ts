import { defineShape } from '../core/index.ts';

// A clipped sorting corner, a registration band and two banks of through-cuts.
export const punchStock = defineShape({
  name: 'punch-stock',
  about: 'A stiff punched card with a clipped corner and a keyed pattern of rectangular slots.',
  params: { depth: 0.49, code: 1, punch: 1, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth) * 1.25;
    float edge = max(max(abs(q.x) - 0.89, (abs(q.y) - 0.93) * p_depth),
                     (q.x + q.y * p_depth - 0.68 - 0.93 * p_depth) * 0.707);
    float pitch = PIXEL > 0.0 ? 0.32 : 0.2;
    float column = floor((q.x + 0.8) / pitch);
    float x = q.x + 0.8 - (column + 0.5) * pitch;
    float bit = step(0.5, hash21(vec2(column + 2.0, p_code + PLAY)));
    float y = q.y + 0.09 + (bit - 0.5) * 0.55;
    vec2 slot = abs(vec2(x, y * p_depth)) - vec2(pitch * 0.275, 0.19 * p_depth) * p_punch;
    float cut = max(max(slot.x, slot.y), abs(q.x) - 0.79);
    float d = max(edge, -cut);
    float band = fillw(abs(q.y - 0.62) - 0.15, 0.12);
    float lip = fillw(q.y + 0.70, 0.12);
    vec3 paper = mix(c0, c2, 0.11 + 0.09 * q.y + 0.22 * p_shine);
    paper = mix(paper, c1, band);
    paper = mix(paper, c1 * 0.66, lip);
    float tick = max(abs(x) - 0.025, abs(q.y + 0.79) - 0.072);
    paper = mix(paper, c2, fillw(max(tick, abs(q.x) - 0.78), 0.04));
    paper = mix(paper, c2, fillw(abs(q.y - 0.84) - 0.033, 0.055));
    return vec4(inked(paper, d), fillw(d, 0.11));
  }`,
});
