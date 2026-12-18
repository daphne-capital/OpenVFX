import { defineShape } from '../core/define.ts';

// The seam coordinate follows a section of the inflated dome. At the skirt it
// becomes the same sine projection used by the suspension line attachments.
export const parachuteSilk = defineShape({
  name: 'parachute-silk',
  about: 'A vented round canopy with curved sewn gores and a scalloped skirt.',
  params: { spread: 0.9, depth: 0.8, panels: 7, wave: 0, ripple: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
    float x = clamp(uv.x / p_spread, -1.0, 1.0);
    float wind = p_ripple * sin(p_wave - x * 5.0);
    float y = uv.y + 0.31 - wind;
    float bow = sqrt(max(0.0, 1.0 - x*x));
    float rise = p_depth * bow;
    float base = 0.09 * bow * bow;
    float t = clamp((y-base) / max(0.01, rise-base), 0.0, 1.0);
    float arc = sqrt(max(0.01, 1.0 - 0.93 * pow(max(0.0, (y-base) / p_depth), 2.0)));
    float longitude = asin(clamp(x / arc, -1.0, 1.0)) / 3.141593 + 0.5;
    float gore = longitude * p_panels;
    float across = fract(gore);
    float puff = sin(3.141593 * across);
    float hem = base + 0.085 * bow * puff;
    float d = max(abs(uv.x) - p_spread, max(hem-y, y-rise-0.028*bow*puff));
    float stripe = mod(floor(gore), 3.0);
    vec3 silk = stripe < 0.5 ? c1 : (stripe < 1.5 ? c0 : c2);
    float sheen = smoothstep(0.05, 0.7, puff) * (1.0 - smoothstep(0.69, 0.98, across));
    silk *= 0.60 + 0.23*puff + 0.17*t;
    silk = mix(silk, c2, 0.21 * sheen * smoothstep(0.1, 0.68, t));
    silk = mix(silk, c1 * 0.68, 1.0 - smoothstep(0.018, 0.035, y-hem));
    silk = mix(silk, c0, smoothstep(0.92, 0.97, y / p_depth));
    return vec4(inked(silk, d * 1.7), fillw(d, 0.28));
  }`,
});
