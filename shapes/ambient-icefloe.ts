import { defineShape } from '../core/define.ts';

/**
 * A slab of ice seen from above: a rounded slab with a lighter rim, a drift of frost and one hairline fracture, each
 * slab (a different `SEED` per layer) with its own uneven edge. `wide` and `tall` are the slab's half-sizes as shares of
 * the quad's half-size, so a game can stretch or tilt it over time. Colours: c0 the body, c1 the rim, c2 the frost.
 */
export const iceFloe = defineShape({
  name: 'ice-floe',
  about: 'A rounded slab with a pale rim, frost patches and a hairline crack; wide and tall are its half-sizes. Also draws a pool of water when frost is 0.',
  params: { wide: 0.9, tall: 0.6, round: 0.16, rough: 0.5, frost: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = clamp(p_round, 0.02, 0.5) * min(p_wide, p_tall) * 2.0;
  vec2 h = vec2(max(p_wide, 0.02), max(p_tall, 0.02));
  float rr = min(r, min(h.x, h.y) - 0.005);
  vec2 d2 = abs(uv) - (h - rr);
  float sd = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0) - rr;
  float ang = atan(uv.y, uv.x);
  sd += p_rough * 0.09 * min(h.x, h.y) * (sin(ang * 3.0 + SEED * 6.2831) + 0.7 * sin(ang * 5.0 + SEED * 17.0));
  float rim = smoothstep(-0.7 * min(h.x, h.y), 0.0, sd);
  vec3 col = mix(c0, c1, rim * 0.85);
  float fr = fbm(uv * 3.2 + vec2(SEED * 13.0, SEED * 7.0));
  float fp = smoothstep(0.52, 0.72, fr) * p_frost;
  col = mix(col, c2, fp * 0.8);
  float line = abs(uv.x * 0.8 + uv.y * 0.6 + (fract(SEED * 7.0) - 0.5) * 0.9) - 0.012;
  col = mix(col, c1, fillw(line, 0.05) * 0.7 * step(sd, -0.05));
  return vec4(inked(col, sd), fill(sd));
}`,
});
