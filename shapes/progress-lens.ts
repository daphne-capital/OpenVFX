import { defineShape } from '../core/index.ts';

// The advancing edge takes the colour out of the lens, revealing two pause bars.
export const progressLens = defineShape({
  name: 'progress-lens',
  about: 'A round indicator with a desaturation wipe and an inset pause mark.',
  params: { freeze: 0, mute: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float edge = r - 0.88;
    float wipe = 1.0 - smoothstep(-0.16, 0.16, uv.x + uv.y * 0.32 + 1.2 - 2.4 * p_freeze);
    float bevel = smoothstep(0.65, 0.77, r);
    float top = clamp(0.55 + uv.y * 0.55 - uv.x * 0.22, 0.0, 1.0);
    vec3 face = mix(c1, c0, 0.28 + top * 0.72);
    face = mix(face, c2, 0.48 * top * bevel);
    float grey = (face.r + 2.0 * face.g + face.b) * 0.25;
    float metal = sqrt(grey) * (0.8 + 0.17 * top) * (1.0 - 0.5 * bevel);
    face = mix(face, vec3(metal), wipe * p_mute);
    vec2 b = abs(vec2(abs(uv.x) - 0.21, uv.y)) - vec2(0.065, 0.295);
    float bars = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.047;
    vec3 mark = mix(c2, c1, smoothstep(0.52, 0.59, grey));
    mark = mix(mark, vec3(grey) * 0.19, p_mute);
    face = mix(face, mark, fillw(bars, 0.19) * smoothstep(0.38, 0.92, p_freeze));
    return vec4(inked(face, edge), fill(edge));
  }`,
});
