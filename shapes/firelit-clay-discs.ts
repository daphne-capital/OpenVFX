import { defineShape } from '../core/index.ts';

// A shallow fired tablet viewed obliquely. The incisions expose a lit lip on
// the side opposite the flame; the outer rim catches light on the near side.
export const firelitTablet = defineShape({
  name: 'firelit-tablet',
  about: 'A hand-pressed clay round with a sun stamp and a moving bevel reflection.',
  params: { beam: 1, side: 0, depth: 0.28, stamp: 6, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - 0.12) * 1.23);
    float grain = vnoise(uv * 19.0 + p_turn * 2.0);
    float edge = 0.89 + 0.023 * (vnoise(uv * 5.0 + p_turn) - 0.5);
    float r = length(q);
    float top = r - edge;
    float body = length(vec2(q.x, q.y - clamp(q.y, -p_depth, 0.0))) - edge;
    vec2 lamp = normalize(vec2(p_side, 0.88));
    vec2 normal = q / max(0.01, r);
    float facing = dot(normal, lamp);
    float field = clamp(0.54 + 0.57 * dot(q, lamp), 0.0, 1.0);
    float wash = smoothstep(0.1, 1.2, p_beam * field);
    float angle = atan(q.y, q.x + 0.0001) + p_turn;
    float petals = 0.395 + 0.115 * cos(angle * p_stamp);
    float groove = min(abs(r - 0.68), abs(r - petals));
    float cut = fillw(groove - 0.056, 0.1);
    float lip = fillw(abs(r - 0.773) - 0.048, 0.09);
    float rim = smoothstep(0.74, 0.86, r) * max(0.0, facing);
    vec3 face = mix(c0 * 0.63, c1, wash) * (0.78 + 0.26 * grain);
    face *= 1.0 - 0.74 * cut;
    face = mix(face, c2, clamp(p_beam * (0.78 * rim + lip * (0.26 + 0.61 * field)), 0.0, 1.0));
    vec3 foot = c0 * (0.28 + 0.21 * grain + 0.18 * field);
    vec3 clay = mix(foot, face, fillw(top, 0.23));
    return vec4(inked(clay, body), fillw(body, 0.34));
  }`,
});

export const clayWick = defineShape({
  name: 'clay-wick',
  about: 'A hooked outer tongue rolling around a shorter bright wick flame.',
  params: { lean: 0, heat: 1, curl: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = (uv.y + 0.91) / max(0.001, p_open);
    float t = y / (1.54 + 0.33 * (p_heat - 1.0));
    float h = clamp(t, 0.0, 1.0);
    float bend = h * h * p_lean + (0.12 + p_curl) * sin(h * 6.283185) * h;
    float x = uv.x / max(0.001, p_open) - bend;
    float bulge = 0.78 * (1.0 - h) * (0.89 + 0.16 * p_heat) * (1.0 - 0.36 * smoothstep(0.3, 0.78, h));
    float shell = length(vec2(x, 1.17 * (t - 0.5))) - 0.585;
    float d = max(shell, abs(x) - bulge);
    float inner = length(vec2(x + 0.055 * h, 1.43 * (t - 0.29))) - 0.385;
    inner = max(inner, abs(x + 0.055 * h) - 0.57 * (0.57 - h));
    vec3 flame = mix(c0, c1, smoothstep(0.0, 0.26, -d) * (1.0 - 0.35 * h));
    flame = mix(flame, c2, fillw(inner, 0.34));
    return vec4(inked(flame, d), fillw(d, 0.52));
  }`,
});
