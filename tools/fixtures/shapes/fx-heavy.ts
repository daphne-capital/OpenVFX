// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// A shape for the fx-heavy-shader fixture. Each loop keeps to the 8-step cap, but nested four deep they run 4096
// times for every pixel.
import { defineShape } from '../core/define.ts';

export const fxHeavy = defineShape({
  name: 'fx-heavy',
  about: 'Fixture shape: a glow computed the slowest possible way.',
  params: { swirl: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 0.0;
  for (int i = 0; i < 8; i++) {
    for (int j = 0; j < 8; j++) {
      for (int k = 0; k < 8; k++) {
        for (int l = 0; l < 8; l++) {
          a += sin(uv.x * float(i) + T * p_swirl + float(l)) * cos(uv.y * float(j) + float(k));
        }
      }
    }
  }
  float d = length(uv) - 0.8;
  return vec4(c0, fill(d) * (0.6 + 0.0001 * a));
}`,
});
