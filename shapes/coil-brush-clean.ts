import { defineShape } from '../core/define.ts';

// Measure in turns from the outer end. The closest turn alone is not enough
// near a cut end, where the next winding can be closer than the end cap.
export const woundWire = defineShape({
  name: 'wound-wire',
  about: 'Round stock wound into a flat spiral, with a removable crust following the same centreline.',
  params: { start: 0, turns: 2.4, gauge: 0.09, crust: 0, clean: 0, gleam: -2, grit: 14 },
  glsl: `vec4 shape(vec2 uv) {
    float tau = 6.2831853;
    float r = length(uv);
    float pitch = 0.72 / p_turns;
    float a = (atan(uv.y, uv.x + 0.000001) - p_start) / tau;
    float turn = a + floor((0.86 - r) / pitch - a + 0.5);
    float across = r - (0.86 - pitch * turn);
    float last = p_start + tau * p_turns;
    float outer = length(uv - 0.86 * vec2(cos(p_start), sin(p_start)));
    float inner = length(uv - 0.14 * vec2(cos(last), sin(last)));
    float dist = turn < 0.0 || turn > p_turns ? 2.0 : abs(across);
    if (min(outer, inner) < dist) {
      dist = min(outer, inner);
      turn = outer < inner ? 0.0 : p_turns;
      across = r - (outer < inner ? 0.86 : 0.14);
    }
    float n = clamp(across / p_gauge, -1.0, 1.0);
    float d = dist - p_gauge;
    float facing = dot(uv / max(r, 0.001), vec2(-0.56, 0.83));
    vec3 paint;
    if (p_crust > 0.5) {
      vec2 spot = uv * p_grit + PLAY * 23.0;
      float flakes = vnoise(spot) * 0.6 + vnoise(spot * 3.8) * 0.4;
      float edge = (p_clean - turn / p_turns) * tau * p_turns * max(r, 0.14);
      d = max(d - p_gauge * (flakes - 0.36) * 0.42, edge + 0.045 * (flakes - 0.5));
      paint = mix(c1, c0, smoothstep(0.34, 0.68, flakes) * (0.92 - 0.37 * abs(n)));
      paint = mix(paint, c2, smoothstep(0.70, 0.78, flakes) * 0.65);
      paint *= 0.48 + 0.39 * flakes + 0.12 * n * facing;
    } else {
      float bevel = sqrt(max(0.0, 1.0 - n * n));
      float glint = 1.0 - smoothstep(0.06, 0.31, abs(n - 0.48 * facing));
      float sweep = 1.0 - smoothstep(0.02, 0.22, abs(uv.x - uv.y * 0.36 - p_gleam));
      paint = mix(c1, c0, clamp(0.82 * bevel + 0.35 * n * facing, 0.0, 1.0));
      paint = mix(paint, c2, min(1.0, (0.35 + 0.62 * abs(facing)) * glint + sweep * bevel));
    }
    return vec4(inked(paint, d * 2.8), fillw(d, p_gauge * 0.72));
  }`,
});

export const coilBrush = defineShape({
  name: 'coil-scrub-brush',
  about: 'A pierced grip, crimped ferrule and a splayed row of flexible wire tufts.',
  params: { bend: 0, fan: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
    // Reserve a transparent margin for the filter when the tool first appears.
    float x = uv.x * 1.25;
    float y = uv.y * 1.25;
    float grip = length(vec2(x - clamp(x, -0.10, 0.69), y)) - (0.158 + 0.058 * smoothstep(0.08, 0.59, x));
    float hole = length(vec2(x - 0.71, y));
    grip = max(grip, 0.067 - hole);
    float collar = max(abs(x + 0.265) - 0.195, abs(y) - 0.224 - 0.15 * (0.25 - x - 0.4));
    float t = clamp((-x - 0.42) / 0.43, 0.0, 1.0);
    float v = (y - p_bend * t * t) / mix(0.224, p_fan, t);
    float tuft = (v + 1.0) * 3.5;
    float gap = abs(fract(tuft) - 0.5);
    float tip = 0.826 + 0.04 * cos(floor(tuft) * 4.0);
    float hair = max(max(-x - tip, x + 0.414), (abs(v) - 1.0) * 0.28);
    hair = max(hair, (gap - 0.53 + 0.2 * t) * 0.11);
    float d = min(min(hair, collar), grip);
    vec3 paint = mix(c1, c0, smoothstep(-0.12, 0.03, y));
    if (hole < 0.10 || (x > 0.01 && x < 0.08)) paint = c2;
    if (hair < grip) paint = mix(c1 * 0.54, c2, smoothstep(0.26, 0.92, t) * (0.95 - gap));
    if (collar <= min(hair, grip)) {
      paint = mix(c1, c2, 0.3 + 0.63 * (1.0 - smoothstep(0.01, 0.105, abs(y - 0.07))));
      if (abs(abs(x + 0.265) - 0.132) < 0.019) paint = c1;
    }
    return vec4(inked(paint, d * (hair < 0.0 ? 3.8 : 1.4)), fillw(d, 0.085));
  }`,
});
