// Pressurized steam jet cone shape: narrow and fast at the vent mouth, flaring and breaking into turbulent vapor.
import { defineShape } from '../core/define.ts';

/**
 * A pressurized steam jet shooting along +x from the vent mouth (x = -0.82) toward the tip (x = 0.82).
 * Rotate the layer with `rot` to aim along a pipe (+x) or straight up (+y).
 * c0 is the pale pressurized core (hot), c1 the flaring steam body (primary), c2 the outer vapor rim.
 * Thins cleanly to zero as `open` goes to 0 so flat themes show no grey ghost or pixel checkerboard.
 */
export const steamJet = defineShape({
  name: 'steam-jet',
  about: 'A narrow high-pressure steam jet flaring outward along +x with rushing vapor streaks.',
  params: { reach: 1, open: 1, flare: 0.42, flow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float open = clamp(p_open, 0.0, 1.0);
  float reach = clamp(p_reach, 0.01, 1.0);
  if (open <= 0.03) return vec4(0.0);

  float x0 = -0.82;
  float x1 = 0.82;
  float span = x1 - x0;
  float tipX = x0 + reach * span;
  float t = clamp((uv.x - x0) / max(tipX - x0, 0.02), 0.0, 1.0);

  // Rushing turbulent vapor waves moving outward from the nozzle, periodic in U so loops are seamless.
  float seedRow = floor(fract(PLAY) * 79.0);
  float scroll = fract(U * 6.0) * 6.0 * p_flow;
  float n1 = vnoise(vec2(t * 7.5 - scroll, uv.y * 4.5 + seedRow));
  float n2 = vnoise(vec2(t * 14.0 - scroll * 1.5, uv.y * 9.0 + seedRow + 17.0));
  float turb = (n1 * 0.65 + n2 * 0.35) - 0.5;

  // Narrow throat right at the vent mouth, flaring smoothly wider down the jet and pinching cleanly at the tip.
  float mouthW = 0.11 * open;
  float endW = clamp(p_flare, 0.2, 0.62) * open;
  float tipPinch = 1.0 - smoothstep(0.65, 1.0, t);
  float mouthPinch = smoothstep(0.0, 0.06, t);
  float halfW = mix(mouthW, endW, pow(t, 0.8)) * (0.82 + 0.36 * n1) * (0.28 + 0.72 * tipPinch) * (0.45 + 0.55 * mouthPinch);

  // Smooth isotropic distance to the cone segment [x0, tipX].
  float dx = max(x0 - uv.x, uv.x - tipX);
  float dy = abs(uv.y - turb * 0.13 * t) - halfW;
  float d = dx > 0.0 ? length(vec2(dx * ASPECT, max(dy, 0.0))) : dy;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float show = step(0.04, open) * mix(1.0, step(0.55 * px, halfW), step(0.001, PIXEL));
  float body = fill(d) * show;

  // Soft themes feather the far tail into the billowing clouds; flat themes keep crisp cel-shaded vapor.
  float tailSoft = mix(1.0, 1.0 - smoothstep(0.52, 1.0, t), EDGE * 0.82);
  float edgeFade = 1.0 - smoothstep(0.84, 0.97, max(abs(uv.x), abs(uv.y)));
  float haloA = EDGE * 0.34 * open * halo(max(d, 0.0), 0.18) * tailSoft * edgeFade * show;

  // Pale pressurized steam: keeps c0 (pale core) dominant near the mouth and along the axis, tinting softly
  // toward c1/c2 at the outer flaring edges so it reads as pale steam rather than fire.
  float streak = smoothstep(-0.15, 0.35, turb) * (1.0 - t * 0.45);
  float radial = clamp(abs(uv.y) / max(halfW, 0.05), 0.0, 1.0);
  vec3 core = mix(c0, c1, 0.14 + 0.32 * t);
  vec3 outer = mix(c0, c1, 0.42 + 0.35 * t);
  outer = mix(outer, c2, 0.22 * t);
  vec3 solidRgb = mix(outer, core, clamp(0.62 + 0.38 * streak - radial * 0.5, 0.0, 1.0));
  solidRgb = inked(solidRgb, d);

  float alpha = max(body * tailSoft * mix(1.0, 0.85, EDGE), haloA);
  vec3 rgb = mix(c1, solidRgb, clamp(body / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
