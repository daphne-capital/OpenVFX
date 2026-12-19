import { defineShape } from '../core/define.ts';

// The last leaf rotates into view as the roof reaches the pavement.
export const foldedRoof = defineShape({
  name: 'paper-tower-roof',
  about: 'Top leaf of the flattened stack with a triangular dog-ear and the shadow of the folded corner.',
  params: { slant: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - uv.y * p_slant;
    float d = max(abs(x) - 0.8, abs(uv.y) - 0.78);
    float seam = x + 0.24 * uv.y - 0.53;
    vec3 paper = mix(c0, c1, 0.17 + 0.20 * uv.y);
    paper = mix(paper, c1, fillw(uv.y + 0.48, 0.15));
    paper = mix(paper, c2, fillw(-seam, 0.09));
    paper = mix(paper, c1, fillw(abs(seam) - 0.014, 0.06));
    return vec4(inked(paper, d * 1.7), fillw(d, 0.2));
  }`,
});

export const paperStorey = defineShape({
  name: 'paper-storey',
  about: 'A printed window row with a shaded return, front door or stepped rooftop and a scored paper edge.',
  params: { bottom: 0, top: 0, face: 1, fold: 0, level: 0, panes: 4, seed: 0, padding: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = uv * vec2(1.2, p_padding);
    float y = (local.y + 0.94) / 1.2;
    float t = clamp(y, 0.0, 1.0);
    float x = local.x - mix(p_bottom, p_top, t);
    float a = abs(x);
    float wall = max(a - 0.63, abs(y - 0.5) * 1.2 - 0.61);
    float shade = step(0.37, x);
    float ridge = p_fold * p_face;
    vec3 paper = mix(c0, c1, 0.13 + 0.57 * shade);
    paper *= (0.89 + 0.11 * t) * (1.0 + ridge * 0.37);
    paper = mix(paper, c2, max(ridge, 0.0) * 0.32);
    float front = (x + 0.63) * p_panes;
    float cell = mix(front, (x - 0.37) / 0.26, shade);
    float lane = abs(fract(cell) - 0.5);
    float pane = max((lane - 0.31) * 0.22, abs(y - 0.52) - 0.31);
    float lit = step(0.39, hash21(vec2(floor(cell) + 7.0 * shade, p_seed)));
    vec3 glass = mix(c1 * 0.41, c2, lit) * (1.0 - 0.34 * shade);
    glass = mix(glass, c1 * 0.27, 0.55 * fillw(y - 0.32, 0.08));
    if (p_level < -0.5 && abs(x + 0.13) < 0.25) {
      pane = max(abs(x + 0.13) - 0.19, y - 0.78);
      glass = mix(c1 * 0.32, c2, fillw(abs(x + 0.13) - 0.015, 0.05));
    }
    paper = mix(paper, glass, fillw(pane, 0.12) * (1.0 - smoothstep(0.7, 0.98, p_fold)));
    paper = mix(paper, c1 * 0.42, fillw(abs(x - 0.37) - 0.012, 0.06));
    float edge = abs(y - 0.94) - 0.055;
    paper = mix(paper, mix(c1 * 0.42, c2, step(0.0, p_face)), fillw(edge, 0.13));
    float d = wall;
    if (p_level > 0.5) {
      float cap = max(a - 0.68, abs(y - 1.01) - 0.09);
      float attic = max(abs(x + 0.12) - 0.31, abs(y - 1.17) - 0.15);
      float mast = max(abs(x + 0.25) - 0.023, abs(y - 1.4) - 0.14);
      float roof = min(cap, min(attic, mast));
      vec3 trim = mix(c1 * 0.65, c2, fillw(abs(y - 1.05) - 0.045, 0.09));
      paper = mix(paper, trim, fillw(roof, 0.15));
      d = min(wall, roof);
    }
    return vec4(inked(paper, d * 1.8), fillw(d, 0.22));
  }`,
});
