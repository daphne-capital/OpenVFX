import { defineShape } from '../core/index.ts';

// One continuous pane until the pressure front reaches each cell. Its two
// nearest seeds give both the split and the direction of the polished lip.
export const doorwayRime = defineShape({
  name: 'doorway-rime',
  about: 'A clipped sheet of rime that splits into beveled ice plates around a breach.',
  params: { span: 0.56, grain: 3.3, split: 0.02, front: 0, breach: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 wall = vec2(uv.x / p_span, uv.y / 0.84);
    float border = max(abs(uv.x) - p_span, abs(uv.y) - 0.84);
    vec2 point = uv * p_grain + vec2(PLAY * 3.1, 0.32);
    vec2 base = floor(point);
    vec2 f = fract(point);
    float first = 10.0;
    float second = 10.0;
    vec2 face = vec2(0.0);
    float tint = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = vec2(float(i), float(j));
        vec2 key = base + cell;
        float n = hash21(key);
        vec2 d = cell + 0.14 + 0.72 * vec2(n, hash21(key + 7.2)) - f;
        float dd = dot(d, d);
        if (dd < first) {
          second = first;
          first = dd;
          face = d;
          tint = n;
        } else {
          second = min(second, dd);
        }
      }
    }
    float seam = (sqrt(second) - sqrt(first)) * 0.5 / p_grain;
    vec2 strike = vec2(-0.1, 0.17);
    float wave = length(wall - strike) + 0.08 * sin(18.0*uv.y + 9.0*uv.x);
    float crack = smoothstep(wave, wave + 0.18, p_front);
    vec2 center = wall + face / (p_grain * vec2(p_span, 0.84));
    float delay = length(center - strike) + 0.24 * tint;
    float loss = smoothstep(delay, delay + 0.42, p_breach);
    float cut = crack * p_split * (0.37 + 0.45 * min(1.0, p_breach)) + loss * 0.40 - seam;
    float edge = max(border, mix(-0.12, cut, crack));
    float bevel = 1.0 - smoothstep(0.0, 0.036, seam - crack*p_split);
    float facet = step(0.0, face.x + 0.65*face.y);
    float sheen = smoothstep(0.84, 0.91, fract(uv.x * 1.7 - uv.y * 1.24 + 0.08*tint));
    vec3 ice = mix(c1, c0, 0.22 + 0.58*tint + 0.17*facet);
    ice = mix(ice, c2, 0.15*facet + 0.24*sheen + 0.12*wall.y + 0.12);
    ice = mix(ice, face.y > face.x ? c2 : c1, bevel * (0.2 + 0.8*crack));
    ice = mix(ice, c2, 0.8*smoothstep(-0.05, -0.01, border));
    return vec4(inked(ice, edge*3.0), fillw(edge, 0.12));
  }`,
});
