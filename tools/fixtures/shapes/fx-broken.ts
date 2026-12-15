// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// A shape for the fx-broken-glsl fixture: 'radius' is never declared, so the shader does not compile.
import { defineShape } from '../core/define.ts';

export const fxBroken = defineShape({
  name: 'fx-broken',
  about: 'Fixture shape that does not compile.',
  params: { spikes: 6 },
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv) - radius;
  return vec4(c0, fill(d));
}`,
});
