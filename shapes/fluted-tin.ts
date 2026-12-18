import { defineShape } from '../core/index.ts';

export const flutedTin = defineShape({
  name: 'fluted-tin',
  about: 'A folded sheet of roofing metal with crimped ribs, a rolled lip and two rows of rivets.',
  params: { ribs: 11, depth: 0.35, flex: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y + p_flex * (1.0 - uv.x * uv.x);
    float t = (0.30 * p_depth - y) / p_depth;
    float x = uv.x - 0.14 * (t - 0.30);
    float roll = (x / (1.52 + 0.12 * t) + 0.5) * p_ribs;
    float groove = fract(roll) - 0.5;
    float wave = cos(6.2831853 * groove);
    float edge = (t - 0.97) * p_depth - wave * 0.013;
    float d = max(abs(x) - (0.76 + 0.06 * t), max(-t * p_depth + wave * 0.013, edge - 0.045));
    float shine = smoothstep(-0.34, -0.16, groove) * (1.0 - smoothstep(-0.16, 0.02, groove));
    float seam = smoothstep(0.18, 0.28, groove) * (1.0 - smoothstep(0.28, 0.5, groove));
    vec3 metal = mix(c1, c0, 0.21 + 0.23 * (wave * 0.5 + 0.5) + 0.12 * t);
    metal = mix(metal, c2, shine * 0.76) * (1.0 - 0.45 * seam);
    metal *= 0.73 + 0.22 * smoothstep(0.0, 0.18, abs(t - 0.48 + 0.23 * x));
    float bolt = length(vec2((groove + 0.07) * 1.6 / p_ribs, (abs(t - 0.5) - 0.32) * p_depth));
    metal = mix(metal, c2, fillw(bolt - 0.012, 0.022));
    metal = mix(metal, c1 * 0.54, smoothstep(-0.004, 0.004, edge));
    metal = mix(metal, c2, 0.82 * fillw(abs(edge + 0.007) - 0.006, 0.014));
    return vec4(inked(metal, d), fillw(d, 0.12));
  }`,
});
