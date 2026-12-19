import { defineShape } from '../core/define.ts';

// All three impressions use the same board coordinates. Only the erasure front moves.
export const dryErase = defineShape({
  name: 'whiteboard-dry-erase',
  about: 'Broken marker strokes and combed residue left by a curved pass of a felt eraser.',
  params: { layer: 0, grain: 5, bow: 0.3, tracks: 9, age: 0, drag: 1, ink: 1, travel: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_drag;
  float y = uv.y - p_bow * (x*x - 0.31) + 0.024 * sin(6.0*x + p_grain);
  float row = y*p_tracks + p_grain;
  float fibre = vnoise(vec2(1.9*x + p_grain, row * 1.9));
  float drag = vnoise(vec2(x*5.6 + p_grain, row*0.84 + 3.0));
  float edge = abs(x + 0.065*y) - 0.76 + 0.09*y*y + 0.31*(fibre - 0.5) + 0.14*(drag - 0.5);
  float band = abs(y) - 0.55 + 0.15*(drag - 0.5);
  float age = min(1.0, p_age);
  float front = p_age + p_travel*(0.21*age*(1.0-age)*(-3.0*x + y));
  float strength = 0.0;
  float d = max(edge, band);
  if (p_layer < 0.5) {
    // Disconnected loops of old handwriting, cut through by the cleanest felt tracks.
    float pen = (x - 0.042*uv.y)*3.6 + p_grain;
    float cell = floor(pen + 0.5);
    float offset = hash21(vec2(cell, p_grain));
    vec2 q = vec2((fract(pen + 0.5)-0.5)*2.9, (uv.y + 0.25 - 0.38*offset)*1.8);
    float loopD = abs(length(q*vec2(1.0 + 0.45*offset, 1.2 - 0.45*offset)) - 0.81) - 0.15;
    float slashD = max(abs(q.x - 0.48*q.y - 0.34)-0.115, abs(q.y)-1.05);
    float strokeD = offset < 0.32 ? slashD : (offset > 0.64 ? loopD : min(loopD, slashD));
    d = max(edge, strokeD*0.45);
    strength = 0.68*fibre + 0.47*drag - 0.24;
  } else if (p_layer < 1.5) {
    strength = 0.15 + 0.47*fibre + 0.35*drag - 0.13*abs(y);
  } else {
    float track = row + 0.36*sin(2.3*y + p_grain) + 0.12*drag;
    float tooth = hash21(vec2(floor(track), p_grain));
    float channel = abs(fract(track) - 0.33 - 0.34*tooth);
    float groove = (channel - 0.06 - 0.2*tooth + 0.25*(0.5 - drag))/p_tracks;
    float lip = abs(abs(y)-0.54) - 0.07*(drag-0.36);
    d = max(edge, min(max(groove, band), lip));
    strength = 0.07 + 0.48*fibre + 0.55*drag;
  }
  float level = strength*p_ink - front;
  float coverage = fillw(d, 0.13);
  float opacity = smoothstep(0.0, 0.92, level) * (p_layer > 0.5 && p_layer < 1.5 ? 0.41 : 0.77);
  if (EDGE < 0.2) {
    float cutoff = p_layer > 0.5 && p_layer < 1.5 ? 0.62 : 0.34;
    opacity = step(cutoff*(1.0 - age), level) * (1.0 - smoothstep(1.05, 1.2, p_age));
  }
  // The felt drags some of the old writing colour into the denser streaks.
  float pickup = smoothstep(0.27, 0.78, fibre) * (p_layer > 1.5 ? 0.36 : 0.64);
  return vec4(inked(mix(c0, c1, pickup), d*4.0), coverage*opacity);
}`,
});
