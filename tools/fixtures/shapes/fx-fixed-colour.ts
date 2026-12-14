// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into shapes/.
// A shape for the fx-glsl-colour fixture: a filled disc in a colour its GLSL writes itself, ignoring c0, c1 and c2.
// The red channel comes from a variable, so the source rules (three colour literals in one vec3) do not see it.
import { defineShape } from '../core/define.ts';

export const fxFixedColour = defineShape({
  name: 'fx-fixed-colour',
  about: 'Fixture shape: an orange disc that ignores the colours it is given.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float r = 1.0;
  float d = length(uv) - 0.8;
  return vec4(vec3(r, 0.45, 0.1), fill(d) * 0.9);
}`,
});
