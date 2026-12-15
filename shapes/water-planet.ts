// A lit ocean planet for effects that circle something round: sun side, night side, wave bands and an air rim.
import { defineShape } from '../core/define.ts';

/**
 * A sphere seen from outside. c0 is its sunlit water, c1 its deep water and night side, c2 the glint on it and the air
 * round its edge. `radius` is a share of the quad's half-size, the light comes from (lx, ly, lz) (lz is towards the
 * viewer), and the wave bands turn `spin` whole times every layer period, so a looping layer repeats seamlessly.
 */
export const oceanPlanet = defineShape({
  name: 'ocean-planet',
  about: 'A sphere of water lit from one side: wave bands, a dark night side, a glint and a rim of air.',
  params: { radius: 0.74, lx: -0.6, ly: 0.4, lz: 0.6, spin: 1, bands: 1, air: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  vec2 q = uv / max(p_radius, 0.001);
  float rr = dot(q, q);
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - rr)));
  vec3 L = normalize(vec3(p_lx, p_ly, p_lz));
  float lit = dot(n, L);
  float day = smoothstep(-0.3, 0.4, lit);

  // Wave bands: smooth sums of sines of the point's place on the sphere, turned about its axis. No seam, so a whole
  // number of turns repeats exactly.
  float a = U * 6.2831853 * p_spin;
  vec3 m = vec3(cos(a) * n.x + sin(a) * n.z, n.y, -sin(a) * n.x + cos(a) * n.z);
  float w = 0.5 + 0.28 * sin(m.y * 7.0 + 1.8 * sin(m.x * 4.0 + m.z * 3.0)) + 0.22 * sin(m.x * 6.0 - m.y * 3.0 + 2.0 * m.z);
  vec3 sea = mix(c1, c0, clamp(0.35 + p_bands * (w - 0.5) * 1.3 + 0.45 * day, 0.0, 1.0));
  vec3 night = c1 * 0.38;
  vec3 body = mix(night, sea, day);

  // A glint where the light would bounce straight at the viewer, and a rim of air that is brightest on the sunlit edge.
  vec3 h = normalize(vec3(L.x, L.y, L.z + 1.0));
  float spec = pow(max(dot(n, h), 0.0), 40.0) * day;
  float rim = pow(1.0 - n.z, 3.0) * (0.25 + 0.75 * day);
  body = mix(body, c2, clamp(spec * 0.8 + rim * 0.55 * p_air, 0.0, 1.0));

  float halo2 = EDGE * 0.5 * p_air * halo(max(d, 0.0), 0.16) * (0.3 + 0.7 * smoothstep(-0.6, 0.5, dot(normalize(uv + vec2(0.0001)), normalize(L.xy + vec2(0.0001)))));
  return vec4(mix(c2, inked(body, d), step(d, 0.0)), max(fill(d), halo2));
}`,
});
