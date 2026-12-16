// A flooded plain seen from above, for the Nile flood effect: a body of muddy water whose front advances and draws back,
// and the green growth that opens along the edge as the water leaves. Both are drawn by one shape and told apart by
// `water` and `growth`, so the two parts share one edge: the growth begins exactly where the water ends.
import { defineShape } from '../core/define.ts';

/**
 * The land is a rounded patch with a ragged top and bottom; the water fills it from the left to `front` (0 nothing,
 * 1 all the way) with a lapping edge, and the growth fills from the water's edge to `band` further on (0 a thin line,
 * 1 the whole rest of the land): a bright thin line at its leading edge, furrowed rows behind it. `fade` takes the
 * growth apart in patches. c0 is the water (or the growth), c1 its streaks (or the leading line), c2 its deep tone
 * (growth uses c0 and c1 only). `hues` is how far c1 and c2 tint the water.
 */
export const floodField = defineShape({
  name: 'ambient-ancient-egypt-flood',
  about: 'A flooded plain: muddy water with a lapping front, and a thin green line of growth with furrowed fields behind it.',
  params: { front: 1, band: 0, fade: 0, dark: 0.55, depth: 1, rows: 7, lap: 1, water: 1, growth: 0, hues: 1 },
  glsl: `float edgeAt(float y) {
  float rough = (fbm(vec2(y * 2.8 + 1.7, PLAY * 5.0)) - 0.5) * 0.22;
  float lapping = 0.018 * sin(y * 10.0 + U * 6.2831853) + 0.010 * sin(y * 21.0 - U * 12.566371);
  return (rough + lapping) * p_lap * smoothstep(0.0, 0.15, p_front);
}
vec4 shape(vec2 uv) {
  // The river plain: an organic curved floodplain narrower toward the far right, with ragged banks.
  float bankTop = (fbm(vec2(uv.x * 2.2 + PLAY * 7.0, 1.3)) - 0.5) * 0.24;
  float bankBot = (fbm(vec2(uv.x * 2.2 + PLAY * 7.0, 4.9)) - 0.5) * 0.24;
  float meander = 0.06 * sin(uv.x * 3.1 + PLAY * 6.2831853);
  float taper = 0.09 * smoothstep(-0.8, 0.85, uv.x);
  float yShifted = uv.y - meander;
  float halfH = 0.64 - taper + mix(bankBot, bankTop, smoothstep(-0.2, 0.2, yShifted));
  float leftBank = -0.84 + (fbm(vec2(uv.y * 2.5 + 2.1, PLAY * 3.7)) - 0.5) * 0.10;
  float rightBank = 0.84 + (fbm(vec2(uv.y * 2.5 + 5.3, PLAY * 3.7)) - 0.5) * 0.10;
  float cx = 0.5 * (leftBank + rightBank);
  float halfW = 0.5 * (rightBank - leftBank);
  vec2 q = abs(vec2(uv.x - cx, yShifted)) - vec2(halfW - 0.10, max(halfH - 0.10, 0.12));
  float land = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.10;

  float edge = -0.96 + p_front * 1.88 + edgeAt(uv.y);
  float dWater = max(land, uv.x - edge);
  float lead = -0.96 + clamp(p_band, 0.0, 1.0) * 1.88;
  float dField = max(max(land, edge - 0.018 * EDGE - uv.x), uv.x - lead);

  // Water: rich silt-laden currents, deeper toward the river, lighter shallows and bright foam at the advancing front.
  float distEdge = max(0.0, edge - uv.x);
  float shallow = 1.0 - smoothstep(0.0, 0.55, distEdge);
  float flowField = fbm(vec2(uv.x * 2.0 + PLAY * 3.0, uv.y * 3.4 + 1.1));
  float streak = 0.5 + 0.5 * sin(uv.y * 12.0 + uv.x * 5.0 + 4.5 * flowField - U * 6.2831853);
  float ripple = 0.5 + 0.5 * sin(distEdge * 22.0 + 3.0 * flowField - U * 6.2831853);
  vec3 mud = c0 * (1.0 - 0.50 * p_dark);
  vec3 s1 = c1 * (1.0 - 0.15 * p_dark);
  vec3 s2 = c2 * (1.0 - 0.12 * p_dark);
  float depthAmt = clamp(p_depth, 0.0, 1.6);
  float streakMask = smoothstep(0.32, 0.78, streak);
  float deepMask = smoothstep(0.08, 0.88, 0.5 - uv.x * 0.55);
  vec3 wcol = mix(mud * (0.62 + 0.14 * (1.6 - depthAmt)), mud * 1.28, shallow * 0.72);
  wcol = mix(wcol, mud * 1.48, 0.34 * streakMask * clamp(depthAmt, 0.3, 1.5));
  wcol = mix(wcol, s1, 0.65 * p_hues * streakMask * clamp(depthAmt, 0.25, 1.5));
  wcol = mix(wcol, s2, 0.52 * p_hues * depthAmt * deepMask);
  wcol = mix(wcol, min(wcol * 1.28 + c0 * 0.16, vec3(1.0)), 0.26 * shallow * smoothstep(0.45, 0.85, ripple));
  float foam = 1.0 - smoothstep(0.0, 0.068, distEdge);
  float foamBreak = 0.6 + 0.4 * fbm(vec2(uv.y * 8.0 + PLAY * 9.0, U * 2.0));
  wcol = mix(wcol, min(mix(c0, vec3(1.0), 0.58), vec3(1.0)), foam * foamBreak * 0.88);
  wcol = inked(wcol, dWater);
  float aW = fill(dWater) * p_water * step(0.001, p_front);

  // Growth: furrowed crop rows emerging behind the receding water up to the fertile line, darker where older.
  float rowPhase = abs(fract(uv.y * p_rows * 0.5 + 0.12 * meander * p_rows) - 0.5);
  float rowsLine = smoothstep(0.30, 0.48, rowPhase);
  float age = smoothstep(edge, max(lead, edge + 0.05), uv.x);
  vec3 gcol = c0 * (1.0 - 0.32 * age) * (1.0 - 0.34 * rowsLine);
  float wetTip = 1.0 - smoothstep(0.0, 0.06, abs(uv.x - max(edge, -0.92)));
  float farTip = 1.0 - smoothstep(0.0, 0.04, abs(uv.x - lead));
  gcol = mix(gcol, c1, max(wetTip * 0.85, farTip * 0.65));
  gcol = inked(gcol, dField);
  float soft = 0.012 + 0.065 * EDGE;
  float grain = smoothstep(0.24, 0.76, fbm(uv * 3.0 + 6.1 + PLAY * 4.0));
  float nOut = 0.65 * grain + 0.35 * (0.5 - 0.5 * uv.x);
  float thr = mix(-soft * 1.15, 1.05 + soft * 1.15, clamp(p_fade, 0.0, 1.0));
  float gone = smoothstep(thr - soft, thr + soft, nOut);
  float aG = fill(dField) * gone * p_growth;

  float a = max(aW, aG);
  return vec4(mix(wcol, gcol, step(aW, aG)), a);
}`,
});
