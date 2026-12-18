import { defineShape } from '../core/index.ts';

// Polar cells keep each grain on its own wave as the circumference grows.
export const pollenRaft = defineShape({
  name: 'pollen-raft',
  about: 'Patches of floating pollen gathered along a rippled waterline.',
  params: { radius: 0.7, grain: 0.02, cells: 70, depth: 0.5, drift: 0.02, fullness: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = vec2(uv.x, uv.y / p_depth);
    float r = length(pt);
    float a = atan(pt.y, pt.x + 0.00001);
    float phase = p_phase;
    float eddy = sin(3.0*a + phase + U) + 0.5*sin(7.0*a - phase - U);
    float d = r - p_radius - p_drift * eddy;
    float banks = 0.65 + 0.22*sin(5.0*a + phase) + 0.13*cos(11.0*a - phase);
    float dust = 0.0;
    float tint = 0.0;
    for (int j = 0; j < 3; ++j) {
      float row = float(j) - 1.0;
      float n = floor(p_cells * (1.0 - 0.17*row));
      float arc = (a/6.283185 + 0.5 + 0.012*row*U)*n + 0.33*row;
      vec2 key = vec2(mod(floor(arc), n), 17.0*SEED + row);
      float x = hash21(key);
      float y = hash21(key + 4.8);
      float w = (fract(arc) - 0.25 - 0.5*x) * (6.283185 * p_radius/n);
      float h = d - p_grain * (row * 1.95 + (y-0.5)*1.8);
      float rad = p_grain * (0.53 + 0.72*hash21(key+9.1)) * (1.0-0.24*abs(row));
      rad *= p_fullness * smoothstep(0.0, 0.35, banks + 0.48 - y - abs(row)*0.2);
      vec2 delta = vec2(h*cos(a) - w*sin(a), (h*sin(a) + w*cos(a))*p_depth);
      float grain = fillw(length(delta) - rad, 0.018) * smoothstep(0.0, 0.003, rad);
      tint = mix(tint, x*x, grain);
      dust = max(dust, grain);
    }
    return vec4(mix(c0, c1, 0.45*tint), dust);
  }`,
});

export const pollenWake = defineShape({
  name: 'pollen-wake',
  about: 'A narrow trough with broken reflections on the leading edge.',
  params: { radius: 0.7, width: 0.02, depth: 0.5, drift: 0.02, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 pt = vec2(uv.x, uv.y/p_depth);
    float a = atan(pt.y, pt.x + 0.00001);
    float d = length(pt) - p_radius - p_drift*(sin(3.0*a+p_phase+U) + 0.5*sin(7.0*a-p_phase-U));
    float glint = sin(3.0*a + p_phase - U) + 0.36*cos(9.0*a + U);
    float line = fillw(abs(d)*p_depth - p_width*0.5, 0.04);
    float lip = fillw(max(abs(d-0.049)*p_depth - p_width*0.45, -glint*0.1), 0.035);
    return vec4(mix(c0, c1, max(lip, 0.37*smoothstep(-0.85, 0.45, glint))), max(lip, line)*smoothstep(0.0, 0.004, p_width));
  }`,
});
