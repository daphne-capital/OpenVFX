// FIXTURE for the gate's tests, not an effect: deliberately broken. Checked only inside a throwaway mirror of the
// repository (tools/lib/test-kit.mjs); it must never be copied into effects/.
// A scene warp for the warp-fallback fixture: wobbles the picture behind it.
import { defineShape } from '../core/define.ts';

export const fxWarp = defineShape({
  name: 'fx-warp',
  about: 'Fixture warp: a sideways ripple of the scene behind the effect.',
  params: { amount: 0.02 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  return vec2(sin(uv.y * 20.0 + T * 6.0) * p_amount, 0.0);
}`,
});
