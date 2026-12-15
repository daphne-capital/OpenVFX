// Spotlight on a brick wall: the lit bricks, the soft oval pool, the beam that drops into it and the shadow round it.
// All four are drawn in a quad centred on what they light; sizes are given in the quad's own units (-1..1).
import { defineShape } from '../core/define.ts';

/**
 * A brick wall lit by a pool of light. Bricks sit in running bond; each is drawn lit by how far its middle is from the
 * pool, with a share of them dimmer or missing at random so the edge of the light is uneven. Soft themes shade every
 * brick smoothly; flat themes draw each one whole, solid and inked, or leave it out.
 */
export const spotBricks = defineShape({
  name: 'spot-bricks',
  about: 'Bricks in running bond, lit by an oval pool: bright in the pool, dying out in uneven bricks round it.',
  params: { wide: 0.5, tall: 0.3, reach: 0.4, rows: 14, grain: 0.5, mortar: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(p_wide, p_tall);
  float rowH = 2.0 / p_rows;
  float bw = rowH * 2.2;
  float y = uv.y + 1.0;
  float row = floor(y / rowH);
  float shift = mod(row, 2.0) * bw * 0.5;
  float xo = uv.x + 1.0 + shift;
  float col = floor(xo / bw);
  vec2 f = vec2(xo / bw - col, y / rowH - row);
  vec2 mid = vec2((col + 0.5) * bw - 1.0 - shift, (row + 0.5) * rowH - 1.0);
  float outer = 1.0 + p_reach;
  float litPix = 1.0 - smoothstep(0.45, outer, length(q));
  float litMid = 1.0 - smoothstep(0.45, outer, length(mid / vec2(p_wide, p_tall)));
  float lit = mix(litPix, litMid, mix(1.0, 0.6, EDGE));
  float h = hash21(vec2(mod(col, 61.0) + 3.0, mod(row, 61.0) + PLAY * 9.0));
  float bright = lit * mix(1.0 - p_grain, 1.0, h);
  float inset = min((0.5 - abs(f.x - 0.5)) * bw, (0.5 - abs(f.y - 0.5)) * rowH);
  float d = rowH * p_mortar - inset;
  float cover = fillw(d, 0.05);
  float a = cover * mix(step(0.3, bright), bright, step(0.2, EDGE));
  vec3 face = mix(c0, c1, clamp(bright * bright * 1.3, 0.0, 1.0));
  // The hottest bricks, in the middle of the pool, and a few odd ones, take the third colour.
  float odd = clamp(smoothstep(0.6, 1.0, lit) * 0.55 + step(0.82, h) * lit * 0.5, 0.0, 0.8);
  face = mix(face, c2, mix(step(0.4, odd), odd, step(0.2, EDGE)));
  // The ink is a fixed share of the quad: on a brick this small it would be all ink, so keep it a thin edge.
  return vec4(inked(face, d * max(1.0, 0.2 / (rowH * 0.5))), a);
}`,
});

/** The oval pool of light on the wall: a soft warm glow, or in flat themes a clean outline of where it lands. */
export const spotPool = defineShape({
  name: 'spot-pool',
  about: 'An oval pool of light: a soft glow hot in the middle, or a plain outline in flat themes.',
  params: { wide: 0.5, tall: 0.3, soft: 0.5, amount: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(p_wide, p_tall);
  float r = length(q);
  float d = (r - 1.0) * min(p_wide, p_tall);
  if (EDGE > 0.2) {
    float x = 1.0 - smoothstep(0.0, 1.0 + p_soft, r);
    return vec4(mix(c0, c1, x * x), p_amount * pow(x, 1.3));
  }
  return vec4(c0, stroke(d, 0.018 + 0.02 * p_amount));
}`,
});

/**
 * The beam: a narrow top and a wider foot at the pool. Soft themes draw haze, brightest at the source and across
 * the axis, with slow streaks in it; flat themes draw its two edges as clean lines.
 */
export const spotBeam = defineShape({
  name: 'ambient-stand-up-spot-beam',
  about: 'A cone of haze dropping from a narrow source to a wide foot, or in flat themes its two edge lines.',
  params: { top: 0.06, bottom: 0.4, ytop: 0.95, ybase: -0.95, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.y - p_ybase) / max(p_ytop - p_ybase, 0.001), 0.0, 1.0);
  float hw = mix(p_bottom, p_top, t);
  float inside = step(p_ybase, uv.y) * step(uv.y, p_ytop);
  float x = abs(uv.x);
  if (EDGE > 0.2) {
    float across = 1.0 - smoothstep(0.0, hw, x);
    float streak = 0.8 + 0.2 * sin(uv.x / max(hw, 0.01) * 5.0 + sin(U * 6.2831853) * 1.5 + PLAY * 6.0);
    float along = mix(0.3, 1.0, t) * smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.92, 1.0, t));
    float a = p_haze * pow(across, 1.3) * along * streak * inside;
    return vec4(mix(c0, c1, across * across), a);
  }
  return vec4(c0, stroke(x - hw, 0.016 + 0.02 * p_haze) * inside * (1.0 - 0.35 * (1.0 - t)));
}`,
});

/** Deep, uneven shadow round the pool: a dark veil, thinner near the light, patchy further out. Soft themes only. */
export const spotShade = defineShape({
  name: 'ambient-stand-up-spot-shade',
  about: 'A dark veil outside an oval pool, patchy like unevenly lit brick.',
  params: { wide: 0.5, tall: 0.3, shade: 0.5, reach: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  if (EDGE <= 0.2) return vec4(c0, 0.0);
  vec2 q = uv / vec2(p_wide, p_tall);
  float r = length(q);
  float blotch = 0.7 + 0.3 * vnoise(uv * 5.0 + PLAY * 17.0);
  float veil = smoothstep(0.7, 1.0 + p_reach, r);
  float rim = 1.0 - smoothstep(0.4, 1.0, length(uv));
  return vec4(c0, p_shade * veil * blotch * rim);
}`,
});
