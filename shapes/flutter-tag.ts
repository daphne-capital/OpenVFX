import { defineShape } from '../core/define.ts';

export const textile = defineShape({
  name: 'tag-cloth',
  about: 'Gathered fabric with a folded selvage and running stitch.',
  params: { drift: 0, depth: 0.46, pleats: 3 },
  glsl: `vec4 shape(vec2 uv) {
    float wave = p_pleats * uv.x * 3.14 + uv.y * 1.3 + p_drift;
    float ridge = sin(wave) + 0.24 * sin(2.0 * wave);
    float h = uv.y - 0.42 - 0.052 * ridge - 0.06 * uv.x;
    float side = abs(uv.x + 0.025 * cos(7.0 * h + p_drift)) - 0.85;
    float d = max(side, max(-h, h - p_depth));
    vec3 cloth = mix(c1, c0, 0.22 + 0.71 * smoothstep(-0.95, 0.9, ridge));
    cloth = mix(cloth, c1, 0.75 * fillw(h - 0.119, 0.1));
    cloth = mix(cloth, c0, stroke(h - 0.133, 0.027));
    float stitches = max(abs(h - 0.059) - 0.018, abs(mod(uv.x, 0.14) - 0.07) - 0.042);
    cloth = mix(cloth, c2, fillw(stitches, 0.07));
    return vec4(inked(cloth, d), fillw(d, 0.32));
  }`,
});

// The paper and print sample the same bent surface. The eyelet stays at the pin.
const surface = `
vec2 paperSpace(vec2 uv) {
  vec2 q = rot2(p_turn) * (uv - vec2(0.0, 0.5));
  float drop = -q.y / p_drop;
  float wave = p_phase - 5.1 * drop;
  q.x -= p_curl * drop * sin(wave);
  q.x /= p_span * (1.0 - 0.14 * drop * cos(wave));
  q.y = drop + p_curl * drop * (0.62 * q.x * cos(wave) + 0.48 * sin(wave));
  return q;
}
`;
const paper = { turn: 0, drop: 1.18, span: 0.33, curl: 0.08, phase: 0 };

export const labelPaper = defineShape({
  name: 'flutter-paper',
  about: 'Manila label with chamfered shoulders, a reinforced eye and a dog ear.',
  params: paper,
  glsl: surface + `
  vec4 shape(vec2 uv) {
    vec2 q = paperSpace(uv);
    float side = (abs(q.x) - 1.0) * p_span;
    float corner = (1.0 - q.x) * p_span + (1.0 - q.y) * p_drop;
    float d = max(max(side, max(-0.124 - q.y, q.y - 1.0) * p_drop),
      max((side - q.y * p_drop) * 0.7, (0.14 - corner) * 0.7));
    float eye = length(q * vec2(p_span, p_drop));
    vec3 sheet = mix(c0, c1, 0.16 * (1.0 + sin(p_phase - 5.1 * q.y)));
    sheet = mix(sheet, c2, fillw(q.y - 0.115, 0.14));
    sheet = mix(sheet, c1, fillw(eye - 0.108, 0.1));
    sheet = mix(sheet, c0, fillw(eye - 0.08, 0.1));
    sheet = mix(sheet, c1, fillw(eye - 0.045, 0.06));
    sheet = mix(sheet, c2, fillw(corner - 0.29, 0.12));
    sheet = mix(sheet, c1, stroke(corner - 0.29, 0.025));
    return vec4(inked(sheet, d), fillw(d, 0.28));
  }`,
});

export const tagPrint = defineShape({
  name: 'flutter-print',
  about: 'Block letters spelling AIR between a pair of ruled lines.',
  params: { ...paper, print: 1 },
  glsl: surface + `
  vec4 shape(vec2 uv) {
    vec2 q = paperSpace(uv);
    vec2 a = vec2(q.x + 0.53, q.y - 0.48);
    float letterA = max(abs(abs(a.x) - 0.118 - 0.62 * a.y) - 0.079, abs(a.y) - 0.122);
    letterA = min(letterA, max(abs(a.x) - 0.14, abs(a.y - 0.028) - 0.024));
    float letterI = max(abs(q.x) - 0.088, abs(a.y) - 0.122);
    vec2 r = vec2(q.x - 0.35, a.y);
    float letterR = max(abs(r.x) - 0.078, abs(r.y) - 0.122);
    float bowl = length(vec2((r.x - 0.13) * 0.35, r.y + 0.05)) - 0.054;
    letterR = min(letterR, abs(bowl) - 0.026);
    letterR = min(letterR, max(abs(r.x - 0.16 - 1.77 * r.y) - 0.082, abs(r.y - 0.07) - 0.053));
    float letters = min(letterA, min(letterI, letterR));
    float rules = max(abs(abs(a.y) - 0.212) - 0.015, abs(q.x) - 0.78);
    float mark = fillw(letters, 0.08) * p_print;
    return vec4(mix(c1, c0, fillw(letters, 0.08)), max(mark, fillw(rules, 0.07)));
  }`,
});
