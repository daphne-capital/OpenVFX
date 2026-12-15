// A mirror ball: a sphere of small square facets that turns and throws glints at a light.
import { defineShape } from '../core/define.ts';

/**
 * A sphere tiled with mirror facets. It turns about its upright axis `turn` whole times over the layer's period, so a
 * looping layer repeats exactly. `cols` facets run round the middle and half as many from pole to pole. A facet's
 * brightness follows how squarely it faces the sphere's light, and the ones turned toward the spotlight flash `c2`.
 * c0 is the lit facet, c1 the shaded one. `radius` is a share of the quad's half-size.
 */
export const mirrorBall = defineShape({
  name: 'mirror-ball',
  about: 'A turning ball of square mirror facets with flashing glints. c0 lit facets, c1 shaded ones, c2 the glints.',
  params: { radius: 0.8, cols: 12, turn: 1, grout: 0.08, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float R = max(p_radius, 0.001);
  float d = length(uv) - R;
  vec2 q = uv / R;
  float z = sqrt(max(1.0 - dot(q, q), 0.0));
  vec3 n = vec3(q.x, q.y, z);
  float spin = 6.2831853 * p_turn * U;
  float lon = atan(n.x, n.z) - spin;
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float cols = max(floor(p_cols + 0.5), 3.0);
  float rows = max(floor(cols * 0.5), 2.0);
  float cl = lon / 6.2831853 * cols;
  float rl = (lat / 3.1415927 + 0.5) * rows;
  vec2 cell = vec2(floor(cl), floor(rl));
  vec2 f = vec2(fract(cl), fract(rl));
  float lonc = (cell.x + 0.5) / cols * 6.2831853 + spin;
  float latc = ((cell.y + 0.5) / rows - 0.5) * 3.1415927;
  vec3 nf = vec3(sin(lonc) * cos(latc), sin(latc), cos(lonc) * cos(latc));
  vec3 L = normalize(vec3(-0.45, 0.6, 0.65));
  float h = hash21(vec2(mod(cell.x, cols), cell.y) + 3.7);
  float shade = clamp(0.25 + 0.75 * max(dot(n, L), 0.0) + (h - 0.5) * 0.35, 0.0, 1.0);
  float glint = pow(max(dot(nf, L), 0.0), 18.0 + 30.0 * h);
  vec3 rgb = mix(c1, c0, shade);
  float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  float seam = 1.0 - smoothstep(p_grout * 0.5, p_grout * 0.5 + 0.06, edge);
  rgb = mix(rgb, rgb * 0.45, seam * 0.8);
  rgb = mix(rgb, c2, clamp(glint * 1.3, 0.0, 1.0) * (1.0 - seam));
  float a = max(fill(d), EDGE * 0.5 * p_bloom * halo(max(d, 0.0), 0.2));
  return vec4(inked(rgb, d), a);
}`,
});
