import { defineShape } from '../core/define.ts';

export const woolDimple = defineShape({
  name: 'wool-dimple',
  about: 'A fleecy pad compressed from above, or the rounded stylus pressing into it.',
  params: { dent: 0, spread: 0.32, nap: 0.1, phase: 0, tip: 0.1, lift: 0, tool: 0 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_tool > 0.5) {
      vec2 q = uv - vec2(0.0, p_lift - p_dent + p_tip - p_nap * 0.4);
      vec2 t = vec2(0.22, 0.9755);
      float y = dot(q, t);
      float x = dot(q, vec2(t.y, -t.x));
      float grip = smoothstep(0.21, 0.28, y);
      float r = p_tip * (1.0 + 0.32 * grip);
      float d = length(vec2(x, y - clamp(y, 0.0, 0.49))) - r;
      vec3 paint = mix(c1, c0, 1.0 - smoothstep(0.15, 1.0, abs(x / r + 0.28)));
      float band = min(abs(y - 0.26), abs(y - 0.32));
      paint = mix(paint, c2, max(1.0 - smoothstep(0.013, 0.021, band), 1.0 - smoothstep(0.12, 0.14, y)));
      return vec4(inked(paint, d * 2.5), fillw(d, 0.19));
    }

    // Inverse compression keeps every fleck rooted, even at the bottom of the dent.
    float x = uv.x;
    float a = x / p_spread;
    float dent = p_dent * exp(-a*a);
    float y = (uv.y + 0.63) / (1.0 - dent / 0.63) - 0.63;
    vec2 p = vec2(x, y);
    vec2 st = p + vec2(p_phase, 1.8);
    float cloud = vnoise(st * 11.0);
    float fuzz = vnoise(st * 49.0);
    float d = (length(vec2(x / 0.84, (y + 0.32) / 0.32)) - 1.0) * 0.4;
    d -= p_nap * (0.59 * (cloud - 0.45) + 0.19 * (fuzz - 0.5));
    float high = smoothstep(-0.58, -0.04, y + 0.19 * (cloud - 0.5) + 0.1 * (fuzz - 0.5));
    float shade = clamp(1.0 - 2.7 * dent, 0.0, 1.0);
    vec3 wool = mix(c1, c0, (0.18 + high * 0.82) * shade);
    wool = mix(wool, c2, smoothstep(0.55, 0.96, cloud * 0.6 + fuzz * 0.4) * high * shade);
    return vec4(inked(wool, d * 2.8), fillw(d, 0.16));
  }`,
});
