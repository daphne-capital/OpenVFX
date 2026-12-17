import { defineShape } from '../core/index.ts';

// The fold reverses the reflection on the lower facet. All three passes use
// the same silhouette so the reflection can also play alone over game art.
export const metalBand = defineShape({
  name: 'metal-band',
  about: 'A brushed blade, a slanted reflection or its fine polished lip.',
  params: { pass: 0, depth: 0.23, tip: 0.32, lean: 0.55, halfBand: 0.14, center: 0, lip: 0.03, tone: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y / p_depth;
    float edge = max(abs(x) - 0.92, abs(uv.y) - p_depth);
    edge = max(edge, (x - 0.92 + abs(y) * p_tip) * 0.53);
    edge = max(edge, (-x - 0.92 + max(0.0, abs(y) - 0.68) * 0.24) * 0.8);
    float ridge = y + 0.17 * (1.0 - smoothstep(0.48, 0.93, x));
    float brushed = vnoise(vec2(x * 5.0 + PLAY * 12.0, y * 31.0));
    float face = smoothstep(-0.018, 0.018, ridge);
    float reflection = x - p_center - p_lean * p_depth * abs(ridge);
    float grain = (brushed - 0.5) * 0.1;
    if (p_pass < 0.5) {
      float sky = 0.5 + 0.5 * cos(8.0 * x + y * 1.3 + PLAY);
      vec3 top = mix(c0, c2, 0.26 + sky * 0.62);
      vec3 bottom = mix(c1, c0, 0.11 + 0.24 * (1.0 - sky));
      vec3 metal = mix(bottom, top, face) * (0.86 + grain + y * 0.1);
      metal = mix(metal, c2, 0.78 * stroke(ridge * p_depth, 0.019));
      metal = mix(metal, c2, 0.95 * stroke(edge + 0.034, 0.035));
      return vec4(inked(metal, edge), fillw(edge, 0.18));
    }
    edge += min(p_depth * 0.24, max(0.043, PIXEL));
    float d = abs(reflection) - p_halfBand;
    if (p_pass < 1.5) {
      float roll = smoothstep(0.0, p_halfBand, abs(reflection));
      vec3 band = mix(c0, c1, 0.18 + 0.45 * face + 0.28 * roll);
      band *= p_tone * (0.8 + 0.2 * face + grain + 0.14 * roll);
      band = mix(band, c1, 0.37 * stroke(ridge * p_depth, 0.019));
      return vec4(band, fillw(max(edge, d), 0.24));
    }
    float rim = abs(reflection - p_halfBand) - p_lip;
    float echo = abs(reflection + p_halfBand + 2.8 * p_lip) - p_lip * 0.42;
    vec3 glint = mix(c0, c1, smoothstep(-0.3, 0.7, ridge));
    return vec4(glint, fillw(max(edge, min(rim, echo)), 0.07));
  }`,
});
