import { defineShape } from '../core/define.ts';

/** A bevelled cut edge with a row of punched holes. The open holes share their pitch with the loose ends. */
export const leatherWelt = defineShape({
  name: 'leather-welt',
  about: 'Grained leather with a rolled edge, saddle stitching and empty awl holes in the middle.',
  params: { pitch: 0.42, holes: 5, grain: 15 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(1.8, 0.54) - vec2(0.0, 0.25);
  p.y -= 0.055 * p.x - 0.038 * p.x * p.x;
  vec2 cell = p * vec2(1.0, 1.65) * p_grain + PLAY * 8.0;
  float skin = vnoise(cell + 1.8 * vnoise(cell * 0.32));
  float pores = vnoise(2.6 * cell);
  float ridge = abs(skin - 0.48);
  vec2 b = abs(vec2(p.x + 0.14 * p.y, p.y + 0.164)) - vec2(1.49, 0.223);
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.106 + 0.022 * (pores - 0.5);
  float bevel = smoothstep(-0.105, -0.025, d);
  float gleam = 1.0 - smoothstep(0.003, 0.026, abs(d + 0.055));
  float leather = clamp(0.06 + 0.5 * skin + 0.19 * pores - 0.18 * (1.0 - smoothstep(0.0, 0.085, ridge)), 0.0, 1.0);
  vec3 hide = mix(c0, c1, leather) * (0.55 + 0.36 * smoothstep(-0.49, 0.04, p.y));
  float crease = p.y + 0.34 + 0.006 * skin;
  hide *= 0.66 + 0.34 * smoothstep(0.004, 0.022, abs(crease));
  hide = mix(hide, c1, 0.37 * (1.0 - smoothstep(0.004, 0.018, abs(crease + 0.024))));
  hide *= (1.0 - 0.42 * bevel) * (1.0 - 0.35 * (1.0 - smoothstep(-0.43, -0.40, p.y)));
  hide = mix(hide, c1, gleam * 0.59);
  float groove = abs(p.y + 0.012);
  hide *= 0.62 + 0.38 * smoothstep(0.024, 0.085, groove);
  float ix = p.x / p_pitch + 0.5 * p_holes;
  float dx = (fract(ix) - 0.5) * p_pitch;
  float hole = length(vec2(dx, 1.32 * p.y));
  hide = mix(hide, c1, 0.62 * (1.0 - smoothstep(0.041, 0.068, hole)));
  hide *= 0.18 + 0.82 * smoothstep(0.033, 0.049, hole);
  float stitchX = (fract(ix + 0.5) - 0.5) * p_pitch;
  float stitch = length(vec2(max(abs(stitchX) - p_pitch * 0.34, 0.0), p.y - stitchX * 0.13));
  float sewn = step(0.5 * p_holes, abs(ix - 0.5 * p_holes + 0.5 - fract(ix + 0.5))) * (1.0 - smoothstep(1.40, 1.48, abs(p.x)));
  hide = mix(hide, c2, sewn * (1.0 - smoothstep(0.017, 0.036, stitch)));
  return vec4(inked(hide, d * 1.6), fillw(d, 0.075));
}`,
});
