import { defineShape } from '../core/define.ts';

export const seaReflections = defineShape({
  name: 'sea-reflections',
  about: 'Foreshortened wave rows, the broken reflection on their crests and a low sun.',
  params: { pass: 0, waves: 10, band: 0.32, swell: 0.65, x: 0, opening: 1, clock: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = p_opening;
  if (a < 0.001) return vec4(0.0);
  float z = (0.25 - uv.y) / 0.91;
  float t = p_clock;
  if (p_pass > 1.5) {
    float radius = a * (0.12 + 0.17 * p_band);
    vec2 q = uv - vec2(p_x, 0.25 + 0.6 * radius);
    float sun = max(length(q) - radius, 0.244 - uv.y - 0.5 * PIXEL);
    vec3 sky = mix(c0, c1, smoothstep(-0.11, 0.12, q.y));
    float haze = EDGE * 0.42 * halo(max(sun, 0.0), radius * 0.88);
    return vec4(mix(c2, sky, fillw(sun, 0.08)), max(fillw(sun, 0.08), haze));
  }

  // Compress distant rows and break the straight crests into overlapping swells.
  float v = (sqrt(max(z, 0.0) + 0.09) - 0.3) / 0.744;
  float f = uv.x * (10.0 - 4.0 * v) + p_phase;
  float row = v * p_waves + p_swell * (0.19 * sin(f + 7.0 * v - t)
            + 0.11 * sin(2.4 * f - 11.0 * v + t * 1.4) + 0.055 * sin(f * 4.0 + t));
  float ridge = abs(fract(row) - 0.5);
  float noise = vnoise(vec2(uv.x * 5.0 - t * 0.24, row + p_phase));
  float coast = max(-z, z - a + 0.13 * noise + 0.2 * uv.x * uv.x);
  float flank = 0.95 - z * (0.53 - 0.34 * noise) - ridge * (0.12 + z * 0.32);
  float side = abs(uv.x - p_x * (1.0 - a)) - a * flank;
  float bounds = max(side, coast);
  float lens = (noise - 0.5) * (0.21 + 0.38 * z);
  float dx = abs(uv.x - p_x + lens);
  float path = (p_band * (0.52 + 0.84 * z) + 0.65 * PIXEL) * a;
  if (p_pass < 0.5) {
    float trough = (ridge - 0.39 - 0.19 * noise + z * 0.18) / p_waves;
    float d = max(bounds, trough);
    float light = smoothstep(0.1, 0.7, noise - ridge * 0.48);
    vec3 sea = mix(c0, c1, light);
    sea = mix(sea, c2, 0.75 * smoothstep(0.65, 0.93, noise - ridge));
    return vec4(sea, fillw(d, 0.045) * (EDGE > 0.2 ? 0.74 : 1.0));
  }
  float spark = (ridge - a * (0.4 - 0.26 * dx / max(path, 0.01))) / p_waves;
  float d = max(bounds, max(spark, dx - path * (0.53 + noise)));
  vec3 shine = mix(c0, c1, smoothstep(0.37, 1.15, dx / max(path, 0.01)));
  shine = mix(shine, c2, 1.0 - smoothstep(0.03, 0.58, dx / max(path, 0.01) + ridge));
  float glow = EDGE * 0.46 * halo(max(0.0, d), 0.055);
  return vec4(shine, max(fillw(d, 0.035), glow));
}`,
});
