import { defineShape } from '../core/define.ts';

// A scalloped shelf rolls over vertical sheets of suspended grit. The thin
// downwind fibres erode first as the clearing gust travels across the bank.
export const greyWindBank = defineShape({
  name: 'grey-wind-bank',
  about: 'A wind front with a rolling crest and a shredded lower edge.',
  params: { folds: 7, flow: 0, erosion: 0, lean: 0.1, grey: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - p_lean * y;
  float t = p_flow;
  vec2 q = vec2(x * p_folds + PLAY * 17.0, y);
  float swell = vnoise(q * vec2(0.52, 1.4) - vec2(t, -t));
  q.x += 0.44 * swell + 0.12 * sin(y * 5.0 + t) - 0.73 * t;
  float drape = vnoise(q * vec2(2.3, 1.2) + vec2(0.0, t * 1.9));
  float mist = vnoise(q * vec2(6.0, 3.8) + vec2(0.0, t * 2.5));
  float folds = 0.56 * swell + 0.32 * drape + 0.12 * mist;
  float dome = sqrt(max(0.0, 1.0 - 4.0 * pow(abs(fract(q.x * 0.61) - 0.5), 2.0)));
  float crest = 0.42 + 0.37 * folds + 0.14 * dome - 0.17 * x * x;
  float base = -0.28 - 0.29 * swell - 0.29 * drape - 0.1 * mist;
  float rim = max(y - crest, base - y);
  float end = abs(x) - 0.68 - 0.19 * folds + 0.13 * y * y;
  float d = max(rim, end);
  float sweep = p_erosion * 2.8 - 1.42 - x + (0.5 - folds) * 1.18;
  d = max(d, sweep);
  float lip = smoothstep(-0.38, -0.04, y - crest + 0.15 * folds);
  float shade = 0.04 + 0.57 * folds + 0.49 * drape - 0.18 * smoothstep(-0.34, 0.04, y);
  float shine = lip + 0.25 * drape + 0.25 * smoothstep(0.55, 0.81, -y);
  if (EDGE < 0.2) {
    shade = step(0.51, shade);
    shine = step(0.64, shine);
  }
  vec3 col = mix(mix(c1 * 0.55, c0, min(shade, 1.0)), c2, min(1.0, shine));
  float value = (col.r + 2.0 * col.g + col.b) * 0.25;
  col = mix(col, vec3(value), p_grey);
  float haze = 1.0 - EDGE * (0.55 - 0.48 * folds);
  return vec4(inked(col, d * 2.3), fill(d) * haze);
}`,
});
