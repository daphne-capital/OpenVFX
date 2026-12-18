import { defineShape } from '../core/define.ts';

export const scopeGrid = defineShape({
  name: 'smoky-scope-grid',
  about: 'An open oscilloscope graticule with a ruled centre line and four registration corners.',
  params: { cells: 6, weight: 0.008 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.5);
  vec2 edge = vec2(0.94, 0.47) - abs(q);
  float columns = min(p_cells, max(2.0, floor(0.22 / max(PIXEL, 0.001))));
  vec2 pitch = vec2(columns, 2.0 * floor(0.5 * columns + 0.5)) / 0.94;
  vec2 dist = abs(fract(q * pitch + 0.5) - 0.5) / pitch;
  float line = min(dist.x, dist.y);
  float width = max(0.54 * PIXEL, p_weight);
  float lattice = stroke(line, width);
  float tick = abs(fract(q.x * pitch.x * 4.0 + 0.5) - 0.5) / (pitch.x * 4.0);
  float axis = min(abs(q.y), max(tick, abs(q.y) - 0.023));
  float corner = max(min(abs(edge.x), abs(edge.y)), max(edge.x - 0.085, edge.y - 0.06));
  float brackets = fillw(max(corner - width, -min(edge.x, edge.y) - width), 0.04);
  float rule = fillw(axis - width * 0.58, 0.03);
  float mask = fillw(-min(edge.x, edge.y), 0.02);
  float grid = lattice * mask;
  if (EDGE > 0.2) grid *= 0.58;
  vec3 paint = mix(mix(c0, c1, rule), c2, brackets);
  if (PIXEL > 0.0) paint *= 0.55 + 0.45 * brackets;
  return vec4(paint, max(brackets, max(rule * mask, grid)));
}`,
});

// The two passes sample the same carrier. The vapour lags behind the peaks,
// while the bright thread always sits on the instantaneous displacement.
export const smokeSignal = defineShape({
  name: 'smoky-scope-signal',
  about: 'A modulated audio trace and the curling wake of its previous oscillations.',
  params: { phase: 0, cycles: 4, seed: 0, height: 0.7, hiss: 0.18, spread: 0.24, pen: 0.023, mist: 0 },
  glsl: `float signalAt(float x, float t) {
  float k = 3.14159265 * p_cycles * x - t + p_seed;
  float env = 0.62 + 0.38 * cos(5.3*x - t + 0.8*sin(4.0*x + p_seed));
  float note = sin(k + 0.36*sin(6.0*x + t)) + p_hiss * sin(k*3.0 + p_seed);
  return p_height * (1.0 - smoothstep(0.3, 0.96, abs(x))) * env * note / (1.0 + 0.64*p_hiss);
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = p_phase;
  float y = signalAt(x, t);
  float dy = uv.y - y;
  float fade = 1.0 - smoothstep(0.83, 0.95, abs(x));
  if (p_mist < 0.5) {
    float slope = (signalAt(x + 0.003, t) - y) / 0.006;
    float d = abs(dy) * inversesqrt(1.0 + min(12.0, 0.32*slope*slope));
    float w = max(PIXEL * 0.78, p_pen * (EDGE < 0.2 ? 1.5 : 1.0));
    float inner = fillw(d - w*0.58, 0.022);
    float ink = fillw(d - w, 0.034);
    float haloLight = EDGE * 0.65 * halo(d, 4.8*w);
    vec3 paint = mix(mix(c0, c1, 0.5 + 0.5*sin(5.0*x - t)), c2, inner);
    return vec4(paint, max(ink, haloLight) * fade);
  }
  vec2 spin = vec2(cos(t), sin(t));
  vec2 q = uv * vec2(5.5, 2.8) + vec2(p_seed, 1.7);
  float curl = fbm(q + 0.7*spin);
  float grain = fbm(q*1.8 + vec2(curl*3.0, -curl*2.0) - spin);
  float drift = signalAt(x, t - 0.78 - 0.8*curl);
  float air = (curl - 0.5) * 3.2 + (grain - 0.5) * 1.9;
  float wake = abs(uv.y - mix(y, drift, 0.78) + p_spread*air);
  float body = abs(dy + p_spread * 0.48*air);
  float veil = min(body, wake * 1.08) / p_spread;
  float density = exp(-veil*veil) * clamp(0.5 + grain - 0.45*curl, 0.0, 1.0);
  float ridge = 1.0 - smoothstep(0.0, 0.19, abs(veil - 0.64));
  float alpha = (density*0.86 + 0.24*ridge) * fade * (1.0 - smoothstep(0.76, 0.98, abs(uv.y)));
  vec3 paint = mix(c0, c1, smoothstep(0.22, 0.84, density));
  paint = mix(paint, c2, ridge*0.62);
  if (EDGE < 0.2) alpha = step(0.36, alpha);
  return vec4(paint, alpha);
}`,
});
