import { defineShape } from '../core/define.ts';

/** A side view: two raised compression collars, each with a recessed bolt. */
export const dripConduit = defineShape({
  name: 'drip-conduit',
  about: 'A polished horizontal pipe with banded reflections, bolted sleeves and rolled ends.',
  params: { collar: 0.69 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float sleeve = abs(x - p_collar);
  float barrel = max(x - 0.94, abs(y) - 0.63);
  vec2 q = vec2(sleeve - 0.073, (abs(y) - 0.81) * 0.24);
  float band = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.018;
  float d = min(barrel, band);
  float side = fillw(band, 0.16);
  float h = y / mix(0.63, 0.885, side);
  float lightBand = smoothstep(-0.45, 0.44, h) * (1.0 - smoothstep(0.45, 0.96, h));
  vec3 metal = mix(c1 * 0.83, c0, lightBand);
  metal *= 0.65 + 0.35 * smoothstep(-0.91, -0.43, h);
  metal = mix(metal, c2, 1.0 - smoothstep(0.12, 0.27, abs(h - 0.47)));
  metal = mix(metal, c0, 0.72 * stroke(h + 0.75, 0.10));
  metal *= 1.0 - 0.64 * fillw(sleeve - 0.118, 0.13) * (1.0 - side);
  metal *= 1.0 - 0.59 * stroke(x - 0.90, 0.018);
  metal = mix(metal, c2, 0.72 * stroke(sleeve - 0.072, 0.014) * side);
  vec2 bolt = vec2(x - p_collar, (y + 0.07) * 0.24);
  float nut = max(abs(bolt.y), dot(abs(bolt), vec2(0.866, 0.5)));
  metal = mix(metal, c1 * 0.24, fillw(nut - 0.053, 0.10));
  metal = mix(metal, mix(c0, c2, step(0.0, bolt.y)), fillw(nut - 0.034, 0.07));
  return vec4(inked(metal, d * 2.5), fillw(d, 0.22));
}`,
});
