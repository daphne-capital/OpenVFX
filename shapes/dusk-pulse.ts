import { defineShape } from '../core/define.ts';

// A wide band of sky narrows into two horns. The luminous horizon and the
// fainter outer fold travel at different phases of the same breath.
export const duskVeil = defineShape({
  name: 'dusk-veil',
  about: 'Twilight halo with a scalloped horizon, an open crown and a drifting outer fold.',
  params: { width: 0.16, sway: 0.04, phase: 0, pulse: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.00001);
    float t = U * 6.2831853 + p_phase;
    float r = length(uv);
    float arch = 0.5 - 0.5 * sin(a);
    float swell = sin(3.0*a + t) + 0.45*cos(5.0*a - t);
    float mid = 0.65 + p_sway * swell;
    float horn = smoothstep(0.025, 0.22, arch);
    float w = p_width * (0.42 + 0.58 * arch) * (0.83 + 0.17 * p_pulse) * horn;
    float x = r - mid;
    float d = abs(x) - 0.5*w;
    float edge = 0.5 + 0.5*sin(a*2.0 - t);
    float fold = abs(x - 0.115 - 0.036*edge) - 0.029 * horn * smoothstep(0.12, 0.86, edge);
    fold = max(fold, 0.12 * (0.23 - edge));
    float line = min(d, fold);
    float body = fillw(line, 0.13) * smoothstep(0.0, 0.12, horn);
    float band = smoothstep(-0.46, 0.42, x / max(w, 0.001));
    vec3 sky = mix(c0, c1, band);
    sky = mix(sky, c2, smoothstep(0.56, 0.97, arch + 0.13*sin(a*3.0 + t)) * (1.0 - 0.62*band));
    if (fold < d) sky = mix(c1, c0, edge);
    if (EDGE > 0.2) {
      float haze = halo(abs(x), 0.23) * (0.28 + 0.30 * p_pulse) * horn;
      body = max(body, haze) * (1.0 - smoothstep(0.91, 0.99, r));
    }
    return vec4(sky, body);
  }`,
});

export const duskMoon = defineShape({
  name: 'dusk-moon',
  about: 'A tipped crescent with a bright inner lip.',
  params: { bite: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
    float rim = length(uv) - 0.78;
    float cut = 0.76 - length(uv - vec2(p_bite, 0.18));
    float d = max(rim, cut);
    vec3 col = mix(c0, c1, 0.7*smoothstep(-0.26, 0.0, cut));
    return vec4(inked(col, d), fillw(d, 0.36));
  }`,
});

export const duskStar = defineShape({
  name: 'dusk-star',
  about: 'Four points of starlight drawn out around a small bright centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) * vec2(1.23, 1.0);
    float d = (q.x + q.y + 3.5*q.x*q.y - 0.9) * 0.43;
    return vec4(mix(c0, c1, 1.0-smoothstep(0.04, 0.38, length(q))), fillw(d, 0.32));
  }`,
});
