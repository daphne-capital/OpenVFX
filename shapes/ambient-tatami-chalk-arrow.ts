import { defineShape } from '../core/define.ts';

export const tatamiWeave = defineShape({
  name: 'tatami-weave',
  about: 'Staggered rush bundles with tucked ends and diamond-woven cloth bindings.',
  params: { reeds: 40, hem: 0.15, phase: 0, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) - vec2(0.938, 0.865);
    float edge = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.023;
    float x = uv.x * p_reeds * 0.5 + p_phase;
    float row = uv.y * 4.5 + mod(floor(x), 2.0) * 0.5;
    float tie = smoothstep(0.36, 0.5, abs(fract(row) - 0.5));
    float rib = sin(6.2831853 * fract(x));
    float straw = hash21(vec2(floor(x), floor(row)));
    float shine = 0.47 + 0.20 * rib + 0.23 * straw - 0.22 * tie;
    vec3 rush = mix(c1, c0, shine) * (0.48 + 0.24 * shine);
    float rim = 0.888 - abs(uv.y);
    float band = rim / p_hem;
    float tile = abs(fract(uv.x * 8.0) - 0.5) * 2.0 + abs(band - 0.5) * 2.0;
    float braid = 1.0 - smoothstep(0.08, 0.17, abs(tile - 0.66));
    float piping = 1.0 - smoothstep(0.016, 0.05, abs(band - 0.88));
    vec3 cloth = mix(c2 * 0.65, c1 * 0.24, 0.85 * braid);
    cloth = mix(cloth, c2, piping);
    vec3 col = mix(cloth, rush, smoothstep(0.98, 1.04, band));
    float cut = uv.x - mix(-1.1, 1.1, p_reveal) + 0.008 * sin(uv.y * 22.0 + p_phase);
    float d = max(edge, cut);
    return vec4(inked(col, d), fillw(d, 0.12));
  }`,
});

export const chalkDrag = defineShape({
  name: 'tatami-chalk-drag',
  about: 'A blunt stroke with broken parallel tracks where the chalk catches in the weave.',
  params: { reach: 0.72, radius: 0.06, phase: 0, grain: 0.6, progress: 1, ratio: 0.3, lift: 0 },
  thin: 'radius',
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y * p_ratio;
    float hand = sin(7.0*x + p_phase) + 0.55 * sin(15.0*x - p_phase);
    y -= p_radius * 0.18 * hand;
    vec2 paper = vec2(x,y) / p_radius;
    float grit = hash21(floor(paper * 5.5) + p_phase);
    float scrape = vnoise(paper * vec2(0.86, 7.0) + p_phase);
    float pressure = 0.92 + 0.09 * sin(11.0*x + p_phase) + p_grain * (0.53 * (scrape-0.5) + 0.48 * (grit-0.5));
    float endX = mix(-p_reach, p_reach, p_progress);
    float dx = x - clamp(x, -p_reach, endX);
    float d = length(vec2(dx * 1.24, y)) - p_radius * pressure;
    float pigment = clamp(0.91 + p_grain * (scrape + grit - 1.28), 0.0, 1.0);
    vec3 paint = mix(c1, c0, pigment);
    // The mat sits behind the mark even when a light scene gives chalk a dark core.
    float value = max(paint.r, max(paint.g, paint.b));
    paint *= mix(1.0, min(5.0, 0.95 / max(value, 0.01)), p_lift);
    paint = mix(paint, vec3(max(paint.r, max(paint.g, paint.b))), 0.56 * p_lift);
    return vec4(paint, fillw(d, p_radius) * smoothstep(0.0, 0.045, p_progress));
  }`,
});
