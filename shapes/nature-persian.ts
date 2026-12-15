// A chahar-bagh water feature: four straight stone channels running out from a round pool to the garden's walls.
import { defineShape } from '../core/define.ts';

/**
 * The four channels alone (no pool): an axis-aligned cross of stone beds, each carrying a bright band of water that
 * slides outward and brightens into a glassy sheet near the wall. armStart and armW are fractions of the quad's
 * half-size; the quad must be square (size [reach, reach]) so the four arms stay equal. phase is the loop's own
 * 0..1 time; cycles is how many times the water band repeats along one arm per loop (an integer keeps the loop
 * seamless at any flow speed).
 */
export const channelArms = defineShape({
  name: 'channel-arms',
  about:
    'Four straight stone channels from the quad centre to its edge: c0 the stone bed, c1 the water, c2 the bright ' +
    'glassy sheet at the wall. armStart is where the channel begins (past the pool); armW its half-width; sheen the ' +
    "brightness of the wall's sheet; phase (0..1) and the whole-number cycles drive the water band outward.",
  params: { armStart: 0.42, armW: 0.1, sheen: 1, phase: 0, cycles: 3, flow: 1 },
  glsl: `float channelBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float armHalf = (1.0 - p_armStart) * 0.5;
  vec2 mid = vec2(p_armStart + armHalf, 0.0);
  float dArmX = channelBox(vec2(abs(uv.x), uv.y) - mid, vec2(armHalf, p_armW));
  float dArmY = channelBox(vec2(abs(uv.y), uv.x) - mid, vec2(armHalf, p_armW));
  float d = min(dArmX, dArmY);
  // Where along its own channel a point sits, 0 at the pool, 1 at the wall; shared by both axes.
  float along = clamp((max(abs(uv.x), abs(uv.y)) - p_armStart) / max(1.0 - p_armStart, 1e-4), 0.0, 1.0);
  float widthFrac = min(abs(uv.x), abs(uv.y)) / max(p_armW, 1e-4);
  vec3 col = c0;
  // A band of water down the middle of the bed, brighter toward the centre of the channel's width.
  float waterW = 0.72;
  float water = (1.0 - smoothstep(waterW * 0.5, waterW, widthFrac)) * step(widthFrac, 1.0);
  col = mix(col, c1, water);
  // The current: a soft bright streak sliding outward, repeating a whole number of times per loop.
  float band = fract(along * p_cycles - p_phase * p_cycles);
  float glint = (1.0 - smoothstep(0.0, 0.22, min(band, 1.0 - band))) * p_flow * water;
  col = mix(col, c2, glint * 0.8);
  // The glassy sheet: the last fifth of the channel brightens into a steady sheen.
  float sheetK = smoothstep(0.78, 1.0, along) * p_sheen;
  col = mix(col, c2, sheetK * water * 0.9);
  float a = fill(d);
  return vec4(inked(col, d), a);
}`,
});
