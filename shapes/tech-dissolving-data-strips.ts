import { defineShape } from '../core/index.ts';

// All three passes use PLAY so the tracks, their printing and the erasure line
// agree on the length and timing of each row, even when restyled separately.
export const dataTape = defineShape({
  name: 'dissolving-data-tape',
  about: 'Bowed rows of punched data tape with a staggered, crumbling read edge.',
  params: { rows: 7, pitch: 0.2, span: 0.85, fillRatio: 0.7, cells: 15, bow: 0.1, lag: 0.2, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / p_span;
    float bend = p_bow * (x*x - 0.45) * sin(2.1 + 3.0*U + PLAY*2.0);
    float rowY = (uv.y - bend) / p_pitch + p_rows * 0.5;
    float row = floor(rowY);
    if (row < 0.0 || row >= p_rows) return vec4(0.0);
    float seed = hash21(vec2(row + 1.0, PLAY * 11.0));
    float split = hash21(vec2(row + 6.0, PLAY * 23.0));
    float start = -1.0 + 0.31*seed;
    float endX = 1.0 - 0.32*split;
    float lane = (x - start) / (endX - start);
    if (lane < 0.0 || lane >= 1.0) return vec4(0.0);
    float n = floor(p_cells * (endX - start) * 0.5 + 0.5);
    float col = floor(lane*n);
    float bit = hash21(vec2(row + PLAY*8.0, col + 2.0));
    float t = (U - 0.08 - seed*p_lag) / (0.77 - p_lag);
    float cut = (col + 0.5) / n - t + (bit - 0.5)*0.16;
    float open = smoothstep(0.0, 0.1, U + 0.055 - 0.025*split);
    float keep = open * smoothstep(-0.11, 0.03, cut);
    if (keep < 0.01) return vec4(0.0);
    vec2 cell = vec2(p_span*(endX-start)/n, p_pitch*p_fillRatio);
    vec2 q = vec2((fract(lane*n)-0.5)*cell.x, (fract(rowY)-0.5)*p_pitch);
    float crumble = 1.0 - smoothstep(-0.11, 0.07, cut);
    q.y -= (bit-0.5)*crumble*p_pitch*0.68;
    vec2 halfBox = 0.5*cell*keep;
    // Join intact cells into four-bit words. Only their broken ends separate.
    float gap = mod(col, 4.0) < 0.5 ? 0.14 : -0.23 + 0.47*crumble;
    vec2 box = abs(q) - halfBox * vec2(1.0-gap, 1.0);
    float d = max(box.x, box.y);
    float edge = 1.0 - smoothstep(0.0, 0.135, abs(cut));
    if (p_pass < 0.5) {
      vec3 base = mix(c0, c1, step(0.5, fract(row*0.39 + 0.2)));
      base = mix(base, c2, 0.16*bit + 0.42*edge);
      return vec4(inked(base, d*3.0), fillw(d, 0.065));
    }
    if (p_pass < 1.5) {
      // Each byte is printed as a squared zero or a one with a short foot.
      vec2 a = abs(q) - halfBox * vec2(0.45, 0.61);
      float line = max(PIXEL*0.52, min(halfBox.x, halfBox.y)*0.23);
      float zero = abs(max(a.x, a.y)) - line;
      float one = max(abs(q.x)-line, a.y);
      one = min(one, max(a.x, abs(q.y + halfBox.y*0.59)-line));
      float digit = mix(zero, one, step(0.5, bit));
      vec3 printColor = mix(c1, c0, 0.32*(1.0-step(0.5, bit)));
      return vec4(mix(printColor, c2, edge), fillw(max(digit, d), 0.028));
    }
    // A bright read head narrows to chips instead of fading in place.
    float headWeight = smoothstep(-0.11, -0.035, cut)*(1.0-smoothstep(0.025, 0.11, cut));
    vec2 cap = abs(q) - halfBox*vec2(0.89, 1.21)*headWeight;
    float front = max(cap.x, cap.y);
    float rail = max(abs(q.y - halfBox.y*0.91) - 0.085*cell.y*keep, box.x);
    float marker = min(rail, headWeight > 0.01 ? front : 1.0);
    return vec4(mix(c0, mix(c1, c2, bit), headWeight), fillw(marker, 0.035));
  }`,
});
