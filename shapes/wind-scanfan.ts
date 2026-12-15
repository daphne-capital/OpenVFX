// An ultrasound-style scan fan: a narrow wedge sweeps back and forth across a sector, leaving the picture it has crossed
// lit behind it, fading slowly. The three shapes share one coordinate system, so they line up when the effect gives them
// the same quad: the probe at the origin, the sector opening upward, 1 unit = `reach` (the quad is 0.9 wide and 0.55 high
// either side of its centre 0.5 above the probe). `cycles` whole back-and-forth sweeps per layer period, so a looping
// layer repeats without a jump.
import { defineShape } from '../core/define.ts';

/** GLSL the three shapes share: the quad's own coordinates and when the sweep last crossed an angle. */
const SCAN = `
const float SC_H = 0.55;
const float SC_REACH = 0.95;
vec2 scanQ(vec2 uv) { return vec2(uv.x * ASPECT, uv.y) * SC_H + vec2(0.0, 0.5); }
// Fractions of one sweep cycle since the centre of the wedge last stood at angle th (0 straight up).
float since(float th, float amp, float c) {
  float x = clamp(th / max(amp, 0.001), -0.999, 0.999);
  float f1 = asin(x) / 6.2831853;
  float f2 = 0.5 - f1;
  return min(fract(c - f1), fract(c - f2));
}
// Where the middle of the wedge points: the sweep.
float aimAt(float amp, float c) { return amp * sin(6.2831853 * c); }
`;

/** The wedge itself: two side rays, an arc at its reach, sound arcs travelling out inside it, and a faint fill in soft themes. */
export const scanWedge = defineShape({
  name: 'scan-wedge',
  about: 'The sweeping wedge of a scan: c0 the edge lines and fill, c1 the sound arcs. field and width are half-angles in radians, cycles whole sweeps per layer period, pulse whole sound arcs per period.',
  params: { field: 0.8, width: 0.14, cycles: 1, pulse: 2 },
  glsl: `${SCAN}
vec4 shape(vec2 uv) {
  vec2 q = scanQ(uv);
  float r = length(q);
  float th = atan(q.x, q.y);
  float amp = max(p_field - p_width, 0.0);
  float s = aimAt(amp, U * p_cycles);
  float dA = abs(th - s) - p_width;
  float rr = max(r, 0.03);
  float within = step(r, SC_REACH) * step(0.03, r);
  float inside = step(dA, 0.0) * within;
  float dWedge = max(max(dA * rr, r - SC_REACH), 0.03 - r) / SC_H;
  float rayD = abs(abs(th - s) - p_width) * rr / SC_H;
  float soft = step(0.2, EDGE);
  float lw = mix(0.028, 0.017, soft);
  float sides = stroke(rayD, lw) * within;
  float arc = stroke(abs(r - SC_REACH) / SC_H, lw) * step(dA, 0.0);
  float dr = abs(fract(r / 0.19 - U * p_pulse + 0.5) - 0.5) * 0.19 / SC_H;
  float rings = stroke(dr, lw * 0.9) * inside * mix(1.0, 1.0 - 0.75 * r / SC_REACH, soft);
  float fillA = soft * 0.34 * (1.0 - 0.5 * r / SC_REACH) * fill(dWedge);
  float a = max(max(sides, arc), max(rings, fillA));
  vec3 rgb = mix(c1, c0, max(sides, arc));
  return vec4(rgb, a);
}`,
});

/** The picture the sweep paints: a soft disc with a bright rim and a bright feature inside, lit where the sweep has just been. */
export const scanImage = defineShape({
  name: 'scan-image',
  about: 'The soft disc a scan paints on its monitor, lit as the wedge crosses it and fading as it lingers. c0 the body, c1 the rim and the bright feature. disc is its radius, linger how many sweeps it takes to fade, speckle the grain (0 smooth).',
  params: { field: 0.8, width: 0.14, cycles: 1, linger: 0.5, disc: 0.26, speckle: 1 },
  glsl: `${SCAN}
vec4 shape(vec2 uv) {
  vec2 q = scanQ(uv);
  float r = length(q);
  float th = atan(q.x, q.y);
  float amp = max(p_field - p_width, 0.0);
  float c = U * p_cycles;
  float s = aimAt(amp, c);
  float dt = since(th, amp, c);
  float nowIn = step(abs(th - s) - p_width, 0.0) * step(r, SC_REACH);
  float soft = step(0.2, EDGE);
  // Lit where the sweep has just been: smoothly fading in soft themes, a trailing cut-off in flat ones, which have no see-through paint.
  float lit = mix(step(dt, p_linger * 0.6), max(exp(-dt * 2.6 / max(p_linger, 0.05)), 0.85 * nowIn), soft);
  vec2 cD = vec2(0.0, 0.62);
  float dD = (length(q - cD) - p_disc) / SC_H;
  float body = fill(dD);
  float rim = stroke(dD + 0.02, 0.016);
  vec2 f = q - cD - p_disc * vec2(0.28, -0.12);
  float inner = fillw((length(f / vec2(1.0, 0.7)) - p_disc * 0.3) / SC_H, 0.2);
  float grain = vnoise(q * 36.0 + vec2(PLAY * 9.0, 0.0));
  float tex = mix(1.0, 0.65 + 0.7 * grain, 0.6 * p_speckle * soft);
  float dots = (1.0 - soft) * step(0.64, vnoise(q * 22.0 + vec2(PLAY * 9.0, 0.0))) * min(p_speckle, 1.0);
  vec3 rgb = mix(mix(c0, c1, 0.4), c1, max(max(rim * 0.8, inner * 0.55), dots * 0.6));
  float a = max(body * tex * mix(1.0, 0.95, soft), rim) * lit;
  return vec4(rgb, a);
}`,
});

/** The amber halo behind the sweep: a bloom round the picture and across the sector that blooms as the wedge passes and fades slowly. */
export const scanHalo = defineShape({
  name: 'scan-halo',
  about: 'The glow a scan leaves behind it: soft light over the swept sector and round the picture in soft themes, a ring of bright arcs round the picture in flat ones. c0 the light, c1 its hot edge. depth is its strength.',
  params: { field: 0.8, width: 0.14, cycles: 1, linger: 0.5, disc: 0.26, depth: 1 },
  glsl: `${SCAN}
vec4 shape(vec2 uv) {
  vec2 q = scanQ(uv);
  float r = length(q);
  float th = atan(q.x, q.y);
  float amp = max(p_field - p_width, 0.0);
  float c = U * p_cycles;
  float dt = since(th, amp, c);
  float soft = step(0.2, EDGE);
  vec2 cD = vec2(0.0, 0.62);
  float away = length(q - cD) - p_disc;
  // Soft: light over the whole swept sector, strongest round the picture, fading slowly behind the sweep.
  float bloom = exp(-dt * 1.5 / max(p_linger, 0.05));
  float sector = (1.0 - smoothstep(0.55, SC_REACH, r)) * (1.0 - smoothstep(p_field - 0.1, p_field + 0.05, abs(th))) * step(0.04, r);
  float near = halo(max(away, 0.0), 0.3);
  float a = min(1.0, p_depth * bloom * (0.1 * sector + 0.4 * near));
  // Flat: a band round the picture, drawn only where the sweep passed lately, so it shrinks away instead of fading.
  float band = stroke((away - 0.07) / SC_H, 0.055) * step(dt, p_linger * 0.9) * min(p_depth, 1.0);
  a = mix(band, a, soft);
  vec3 rgb = mix(c0, c1, soft * near * bloom * 0.7);
  return vec4(rgb, a);
}`,
});
