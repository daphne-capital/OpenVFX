// Arrow shapes: the feathers of a shaft that turns as it flies, seen from the side, and its head.
import { defineShape } from '../core/define.ts';

/**
 * The fletching of a turning arrow, seen from the side. Each vane stands out from the shaft at its own angle round it;
 * seen side on, a vane's height is the sine of that angle, so a still arrow shows its feathers fanned out and a
 * spinning one shows them swinging above and below the shaft. A vane facing the viewer covers the ones behind it.
 * The quad's x runs along the shaft (rear at the left) and the fletching fills `len` of its half-width. As the turn
 * gets faster `blur` grows: the vanes sweep out a hull, a translucent smear in a soft style and a solid growing fan
 * in a flat one, with the vanes still drawn on top.
 */
export const fletching = defineShape({
  name: 'fletching',
  about: 'Feathers round a shaft seen side on: phase is the start angle in radians, rate the full turn in radians a second reached after spinup seconds, pitch twists the vanes along the shaft, blur (a multiplier) sweeps a hull as the spin builds.',
  params: { len: 0.9, height: 0.5, vanes: 3, phase: 0, rate: 0, spinup: 0.7, pitch: 0.5, blur: 1, quill: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float xn = (uv.x + p_len) / (2.0 * p_len);
  float dx = abs(uv.x) - p_len;
  // Tall at the rear, falling away to the front, rounded where it leaves the shaft's end.
  float env = p_height * (1.0 - 0.62 * xn * xn) * smoothstep(0.0, 0.16, xn);
  // The spin builds on the layer's own clock: the rate climbs with the square of the time, so it starts slow, then
  // runs at rate radians a second from spinup seconds on.
  float w = T / max(p_spinup, 0.05);
  float run = w < 1.0 ? T * w * w / 3.0 : p_spinup / 3.0 + (T - p_spinup);
  float turn = p_phase + p_rate * run;
  float blurNow = p_blur * smoothstep(0.1, 0.85, min(w * w, 1.0));
  float n = clamp(floor(p_vanes + 0.5), 2.0, 4.0);
  float cover = 0.0;
  float zBest = -2.0;
  vec3 col = c0;
  float dBest = 1.0;
  for (int i = 0; i < 4; i++) {
    float on = step(float(i) + 0.5, n);
    float a = turn + 6.2831853 * float(i) / n + p_pitch * xn * 3.14159;
    float h = env * sin(a);
    float d = max(dx, abs(uv.y - h * 0.5) - (abs(h) * 0.5 + p_quill));
    float z = cos(a);
    cover = max(cover, fill(d) * on);
    if (on > 0.5 && d < 0.0 && z > zBest) {
      zBest = z;
      dBest = d;
      // The odd feather in the third colour; the others take the first two by turns.
      col = i == 0 ? c2 : (mod(float(i), 2.0) < 0.5 ? c1 : c0);
      col = mix(col, c1, 0.25 * (1.0 - clamp(abs(uv.y) / max(abs(h), 0.01), 0.0, 1.0)));
    }
  }
  vec3 vane = inked(col, min(dBest, 0.0));
  // The sweep of the turn: the whole space the vanes pass through, banded along the shaft.
  float hullH = env * blurNow * 0.8;
  float dh = max(dx, abs(uv.y) - hullH);
  float band = 0.5 + 0.5 * sin(xn * 14.0 + uv.y * 9.0 * p_pitch - T * 30.0);
  vec3 hullCol = mix(c1, mix(c0, c2, 0.5), band);
  float hull = fill(dh) * (EDGE > 0.2 ? 0.42 * smoothstep(0.0, 0.3, blurNow) : step(0.12, blurNow));
  float a = max(cover, hull);
  vec3 rgb = mix(hullCol, vane, clamp(cover / max(a, 0.0001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/** A leaf-shaped arrowhead pointing along +x, barbed at the back. */
export const arrowhead = defineShape({
  name: 'arrowhead',
  about: 'A barbed arrowhead pointing along +x: c0 the bright edge, c1 the body. width is its half-height as a share of the quad.',
  params: { width: 0.55, notch: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
  float tipX = 0.95;
  float baseX = -0.85;
  float slope = p_width / (tipX - baseX);
  float dEdge = (abs(uv.y) - slope * (tipX - uv.x)) / sqrt(1.0 + slope * slope);
  // The back edge is swept in toward the shaft, which leaves the two barbs.
  float backX = baseX + p_notch * (1.0 - clamp(abs(uv.y) / p_width, 0.0, 1.0));
  float d = max(dEdge, (backX - uv.x) * 0.9);
  float edge = smoothstep(0.0, p_width, abs(uv.y));
  return vec4(inked(mix(c0, c1, edge), d), fill(d));
}`,
});
