import { defineShape } from '../core/index.ts';

// In the folded quadrant the two sides of the tear share the same tooth profile.
export const cardboardCut = defineShape({
  name: 'cardboard-cut',
  about: 'A punched star in fluted card, with four detachable scored tips.',
  params: { piece: 0, cut: 0.19, hole: 0.21, gap: 0, shrink: 1, twist: 0, fold: 1, tooth: 0.01, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    vec2 edge = vec2(0.49, 0.39);
    vec2 pivot = edge - vec2(p_cut / 3.0);
    float pair = sign(uv.x * uv.y);
    if (p_piece > 0.5) {
      vec2 v = q - pivot - vec2(p_gap, p_gap * (0.83 + 0.07 * pair));
      float a = p_twist * (0.88 + 0.12 * pair);
      v = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
      // Bend about the scored diagonal, not the centre of the loose triangle.
      v -= 0.5 * (v.x + v.y + p_cut / 3.0) * (1.0 - 1.0 / p_fold);
      q = pivot + v / max(p_shrink, 0.001);
    }
    vec2 inset = edge - q;
    float across = inset.x - inset.y;
    float flute = abs(fract(across * 19.0 + p_grain) - 0.5) * 2.0;
    float seam = (inset.x + inset.y - p_cut) * 0.7071 + p_tooth * (flute - 0.5);
    float d = -min(inset.x, inset.y);
    float hole = 1.0;
    if (p_piece < 0.5) {
      // Fold a five-point die about its nearest spoke and measure the straight cut.
      float a = abs(mod(atan(uv.x, uv.y + 0.00001) + 0.628319, 1.256637) - 0.628319);
      vec2 s = length(uv) * vec2(sin(a), cos(a));
      hole = dot(s - vec2(0.0, p_hole), vec2(0.905, 0.425));
      d = max(max(d, -hole), -seam);
    } else {
      d = max(d, seam);
    }
    float fibre = hash21(floor(q * vec2(65.0, 145.0)) + vec2(p_grain));
    vec3 paper = mix(c0, c1, 0.09 + 0.16 * fibre);
    float fluteBand = fillw(abs(seam) - 0.045, 0.06);
    vec3 corrugation = mix(c1, c2, smoothstep(0.28, 0.52, flute));
    paper = mix(paper, corrugation, fluteBand);
    float stripe = fillw(abs(d + 0.044) - 0.014, 0.04);
    paper = mix(paper, c1, stripe * (1.0 - fluteBand));
    if (p_piece < 0.5) {
      // Exposed corrugated core runs along the lower edge between the two liners.
      float ripple = 0.014 * cos(uv.x * 108.0 + p_grain * 6.28);
      float lower = fillw(uv.y + 0.322, 0.035);
      float rib = fillw(abs(uv.y + 0.355 - ripple) - 0.008, 0.025);
      paper = mix(paper, mix(c1, c2, rib), lower);
      float lip = fillw(hole - 0.045, 0.05);
      paper = mix(paper, mix(c1, c2, step(0.0, uv.y)), lip);
    }
    return vec4(inked(paper, d * 3.0), fillw(d, 0.08));
  }`,
});
