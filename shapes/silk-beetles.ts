import { defineShape } from '../core/index.ts';

// Both passes use the same fold coordinates, so the hems follow the cloth.
export const beetleSilk = defineShape({
  name: 'beetle-silk',
  about: 'A bias-cut silk panel with traveling satin highlights and a double stitched selvedge.',
  params: { folds: 3, ripple: 1, hem: 0, border: 0.06, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float phase = p_drift + PLAY * 2.2;
    float warp = uv.x + 0.115 * uv.y + 0.045 * sin(4.0 * uv.y + phase);
    float crest = warp * 3.14159 * p_folds + phase;
    vec2 cloth = uv;
    cloth.y -= p_ripple * (0.051 * sin(5.2 * uv.x + phase) + 0.024 * sin(crest) + 0.056 * uv.x);
    cloth.x += p_ripple * (0.043 * sin(4.7 * uv.y + phase) - 0.042 * uv.y);
    vec2 edge = vec2(0.82, 0.607) - abs(cloth);
    float inset = min(edge.x, edge.y);
    float lightBand = 0.5 + 0.5 * sin(crest + 0.57 * sin(crest + 1.3));
    float gloss = pow(lightBand, 7.0);
    float thread = sin(cloth.y * 260.0 + 3.2 * sin(crest)) * 0.021;
    float sheen = 0.5 + 0.5 * sin(crest * 0.47 + 2.8 * cloth.y - phase);
    vec3 clothColor = mix(c1, c0, 0.24 + 0.48 * lightBand + 0.24 * sheen);
    clothColor = mix(clothColor, c2, gloss * (0.43 + 0.4 * sheen)) * (0.77 + 0.23 * sheen + thread);
    if (p_hem > 0.5) {
      float along = edge.x < edge.y ? cloth.y : cloth.x;
      float stitch = abs(fract(along * 12.0) - 0.5);
      float seam = min(abs(inset - p_border * 0.48) - p_border * 0.30,
                       abs(inset - p_border * 1.48) - 0.009);
      float gold = smoothstep(0.19, 0.28, stitch);
      vec3 trim = mix(c0, c1, gold * 0.64 + gloss * 0.28) * (0.64 + 0.35 * gold);
      return vec4(mix(trim, c2, step(p_border, inset) * 0.65), fillw(seam, 0.07));
    }
    return vec4(inked(clothColor, -inset), fillw(-inset, 0.28));
  }`,
});

export const silkImprint = defineShape({
  name: 'silk-imprint',
  about: 'A beetle print with bent legs, feelers and a split wing case that absorbs dye from the head down.',
  params: { cx: 0, cy: 0, radius: 0.3, angle: 0, dye: 0, stain: 1, reach: 1, drift: 0 },
  glsl: `float silkLine(vec2 q, vec2 a, vec2 b) {
    vec2 v = b - a;
    return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_cx, p_cy);
    q.y -= 0.039 * sin(uv.x * 5.2 + p_drift + PLAY * 2.2);
    float turn = p_angle + 0.36 * (SEED - 0.5);
    q = vec2(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn)) / p_radius;
    q.x = abs(q.x);
    float abdomen = length((q + vec2(0.0, 0.16)) * vec2(1.34, 1.0)) - 0.55;
    float collar = length((q - vec2(0.0, 0.32)) * vec2(0.68, 1.0)) - 0.234;
    float head = length(q - vec2(0.0, 0.55)) - 0.18;
    float shell = min(abdomen, min(collar, head));
    vec2 foot = q / vec2(p_reach, 1.0);
    float legs = silkLine(foot, vec2(0.20,0.29), vec2(0.51,0.44));
    legs = min(legs, silkLine(foot, vec2(0.51,0.44), vec2(0.59,0.66)));
    legs = min(legs, silkLine(foot, vec2(0.30,0.03), vec2(0.62,0.10)));
    legs = min(legs, silkLine(foot, vec2(0.62,0.10), vec2(0.78,-0.05)));
    legs = min(legs, silkLine(foot, vec2(0.23,-0.20), vec2(0.56,-0.39)));
    legs = min(legs, silkLine(foot, vec2(0.56,-0.39), vec2(0.61,-0.69)));
    float feeler = silkLine(q, vec2(0.07,0.59), vec2(0.31,0.86));
    feeler = min(feeler, length(q - vec2(0.31,0.86)) - 0.034);
    float d = min(shell, min(legs - 0.048, feeler - 0.031));
    float wet = smoothstep(0.0, 0.55, 2.55 * p_dye - 0.92 + q.y + 0.08 * sin(q.x * 16.0));
    vec3 dye = mix(c0, c1, 0.34 + 0.58 * wet) * (0.89 - 0.77 * wet * p_stain);
    float cleft = min(abs(q.y - 0.19 + 0.50 * q.x * q.x), max(q.x, q.y - 0.19));
    float dots = min(length(q - vec2(0.22,-0.10)), length(q - vec2(0.15,-0.43)) + 0.022);
    float detail = max(1.0 - smoothstep(0.015, 0.043, cleft), 1.0 - smoothstep(0.05, 0.09, dots));
    vec3 printColor = mix(dye, c2, detail * step(shell, -0.043) * (0.86 - 0.42 * wet));
    return vec4(printColor, fillw(d * p_radius, 0.055));
  }`,
});
