import { defineShape } from '../core/define.ts';

export const paleDrain = defineShape({
  name: 'pale-pigment-drain',
  about: 'A sinking pool of pigment, its pale residue and the ridge of color between them.',
  params: { depth: 0.22, ripples: 6, width: 0.09, level: 0, layer: 0, still: 0, local: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * ASPECT * p_ripples + PLAY * 8.0;
    float y = uv.y * 0.5 + 0.5;
    float fibers = vnoise(vec2(x * 2.8, y * 1.5));
    float fold = vnoise(vec2(x, PLAY * 5.0 + p_level * 1.4));
    float ripple = 0.73 * fold + 0.17 * fibers + 0.07 * sin(x * 3.14);
    float reach = 1.08 + p_depth * 1.06 + p_width * 1.36;
    float front = mix(reach, -reach, p_level);
    float d = uv.y - front - p_depth * (ripple - 0.45) * 2.0;
    float edge = 0.024 + EDGE * 0.042;
    float pale = mix(smoothstep(-edge, edge, d), p_level, p_still);
    vec3 pool = mix(c1, c0, smoothstep(0.03, 0.57, y + 0.17 * (fibers - 0.5)));
    pool = mix(pool, c2, smoothstep(0.42, 0.95, y + 0.15 * (fold - 0.5)));
    if (p_layer < 0.5) {
      return vec4(pool, (1.0 - pale) * (0.78 + 0.22 * fibers));
    }
    if (p_layer < 1.5) {
      float luma = pool.r * 0.2126 + pool.g * 0.7152 + pool.b * 0.0722;
      float pearl = mix(0.54, 0.85, luma) + (fibers - 0.5) * 0.015;
      vec3 residue = mix(vec3(pearl), pool, p_local);
      return vec4(residue, pale * (0.82 + 0.1 * y));
    }
    float ridge = abs(d + p_width * 0.36);
    float line = 1.0 - smoothstep(p_width * 0.37, p_width + edge, ridge);
    vec3 dye = mix(c2, c0, smoothstep(0.0, p_width, ridge));
    return vec4(mix(dye, pool, p_still), mix(line, 0.4 * sin(p_level * 3.14159), p_still));
  }`,
});
