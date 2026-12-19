import { defineShape } from '../core/define.ts';

// The same circular crop on each plane leaves clear corners for a map marker.
export const lastLight = defineShape({
  name: 'eyrie-last-light', about: 'A gold sun in a band of evening light above two receding ridges.',
  params: { radius: 0.21, altitude: 0.29, phase: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float rim = length(uv) - 0.94;
    float t = 6.2831853 * (U + p_phase);
    vec2 sun = uv - vec2(0.39, p_altitude + 0.032 * p_motion * cos(t));
    float r = length(sun);
    float glow = exp(-3.5 * r) * (1.0 + 0.14 * p_motion * sin(t));
    vec3 sky = mix(c0, c2 * 0.83, smoothstep(-0.15, 0.38, uv.y));
    float twilight = smoothstep(0.23, 0.72, uv.y);
    sky = mix(sky, c1 * (0.91 - 0.37 * smoothstep(0.64, 0.96, uv.y)), twilight);
    sky = mix(sky, c0, glow);
    sky = mix(sky, c0 * 1.24, fillw(r - p_radius, 0.23));
    float ridge = -0.17 + 0.15 * abs(uv.x) + 0.08 * sin(uv.x * 9.0 + p_phase) + 0.027 * sin(29.0 * uv.x);
    float nearer = -0.55 + 0.39 * uv.x + 0.061 * sin(13.0 * uv.x + 5.0 * p_phase) + 0.012 * cos(40.0 * uv.x);
    sky = mix(sky, mix(c1, c2, 0.29) * 0.78, fillw(uv.y - ridge, 0.3));
    sky = mix(sky, mix(c1, c2, 0.12) * 0.5, fillw(uv.y - nearer, 0.2));
    return vec4(inked(sky, rim), fillw(rim, 0.22));
  }`,
});

export const highCloud = defineShape({
  name: 'eyrie-high-cloud', about: 'Tapering slivers of cloud crossing the light at different speeds.',
  params: { drift: 0.19, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * (U + p_phase);
    float d = 2.0;
    for (int i = 0; i < 5; ++i) {
      float f = float(i);
      float x = (i == 1 || i == 4 ? -0.32 : 0.51) + p_drift * sin(t + 2.3 * f);
      float y = 0.13 + 0.117 * f + 0.018 * cos(f * 7.3 + p_phase);
      float dx = uv.x - x;
      float w = 0.37 + 0.1 * cos(f * 7.5);
      float dy = uv.y - y - dx * 0.034;
      float profile = (0.022 + 0.009 * sin(dx * 26.0 + f)) * (1.0 - abs(dx) / w);
      d = min(d, max(abs(dx) - w, abs(dy) - profile));
    }
    d = max(d, length(uv) - 0.929);
    vec3 col = mix(c0, c2, smoothstep(0.12, 0.6, uv.y)) * 0.77;
    return vec4(mix(col, c1, 0.12), fillw(d, 0.045));
  }`,
});

export const basaltShelf = defineShape({
  name: 'eyrie-basalt-shelf', about: 'Stepped shadowed cliff with an undercut lip and fractured faces.',
  params: { shelf: 0.41, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float rim = length(uv) - 0.94;
    float crags = 0.027 * sin(26.0 * y + p_phase * 5.0) + 0.013 * cos(57.0 * y);
    float wall = x + 0.59 - crags - 0.11 * y;
    float top = y + 0.185 + 0.012 * sin(x * 17.0) + 0.008 * cos(x * 47.0 + p_phase);
    float face = x - p_shelf - min(0.0, y + 0.27) * 1.68 - crags;
    float lip = max(top, max(face, x - p_shelf - 0.06 + abs(y + 0.25) * 0.74));
    float base = max(x + 0.26 - 0.19 * y - crags, y + 0.53);
    float d = max(rim, min(wall, min(lip, base)));
    float grain = x - y * 0.22 + 0.023 * sin(12.0 * y) + 0.05 * cos(8.0 * x + p_phase);
    float plane = fract(grain * 4.7 + p_phase);
    float seam = 0.57 + 0.24 * sin(8.0 * y + 6.0 * x);
    vec3 stone = c0 * (0.115 + 0.18 * step(seam, plane));
    float sunFace = min(max(abs(face), top), max(abs(wall), -top));
    stone = mix(stone, c1 * 0.41, 1.0 - smoothstep(0.005, 0.065, sunFace));
    stone = mix(stone, mix(c1, c2, 0.5) * 0.55, fillw(abs(top + 0.023) - 0.019, 0.05) * step(-0.6, x));
    stone *= 1.0 - 0.48 * step(0.91, plane) * step(0.08, abs(top));
    return vec4(inked(stone, d * 2.0), fillw(d, 0.14));
  }`,
});

export const twigBowl = defineShape({
  name: 'eyrie-twig-bowl', about: 'Woven cup of crossed twigs, pale eggs nestled behind its front rim.',
  params: { span: 0.36, depth: 0.25, eggs: 3, phase: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = (uv.x + 0.105) / p_span;
    float y = (uv.y + 0.205) / p_depth;
    float lip = 0.91 + 0.17 * x * x;
    float edge = 0.037 * sin(23.0 * x + 6.0 * p_phase);
    float bowl = max(abs(x) - 1.0, max(0.74 * x * x - y, y - lip - edge - 0.18)) * p_depth;
    float d = bowl;
    vec3 col = c0 * 0.11;
    for (int i = 0; i < 3; ++i) {
      float f = float(i);
      if (f < p_eggs) {
        float offset = f - (p_eggs - 1.0) * 0.5;
        vec2 q = vec2(x - offset * 0.43, y - 1.09 + 0.11 * abs(offset));
        q.x -= offset * q.y * 0.13;
        q /= vec2(0.213, 0.38);
        q.x *= 1.0 + 0.13 * q.y;
        float shell = (length(q) - 1.0) * 0.08;
        float sunward = smoothstep(-0.82, 0.92, q.x + q.y * 0.56);
        vec3 egg = mix(c0 * 0.38, mix(c1, c2, 0.36), sunward);
        egg = mix(egg, c1, 0.76 * smoothstep(0.58, 1.0, sunward));
        col = mix(col, egg, fillw(shell, 0.08));
        d = min(d, shell);
      }
    }
    float front = max(bowl, (y - lip - edge + 0.11) * p_depth);
    col = mix(col, c0 * 0.18, fillw(front, 0.13));
    float gust = 0.055 * p_motion * sin(6.2831853 * (U + p_phase));
    for (int i = 0; i < 8; ++i) {
      float f = float(i);
      float slope = 0.21 * sin(f * 4.0 + p_phase) + gust * max(0.0, abs(x) - 0.6);
      float reach = 0.76 + 0.055 * f + 0.12 * cos(2.3 * f + p_phase);
      float weave = 0.13 + f * 0.096 + 0.35 * x * x + x * slope + 0.026 * sin(f + x * 8.0);
      float stick = max((abs(x) - reach) * p_span, abs(y - weave) * p_depth - 0.014);
      vec3 bark = mix(c0 * 0.16, c1 * 0.58, (0.56 + 0.4 * sin(f * 3.7)) * (0.65 + 0.32 * x));
      col = mix(col, bark, fillw(stick, 0.032));
      d = min(d, stick);
    }
    return vec4(inked(col, d * 5.0), fillw(d, 0.048));
  }`,
});

export const valleyDust = defineShape({
  name: 'eyrie-valley-dust', about: 'Glints suspended in small looping eddies over the precipice.',
  params: { phase: 0, motion: 1, count: 6 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    for (int i = 0; i < 8; ++i) {
      float f = float(i);
      if (f < p_count) {
        float a = 6.2831853 * (U + p_phase) + f * 2.4;
        vec2 pos = vec2(0.51 + 0.19 * cos(f * 3.7), -0.32 + 0.22 * sin(f * 2.5));
        pos += p_motion * vec2(0.1 * cos(a), 0.16 * sin(a));
        d = min(d, length(uv - pos) - (0.013 + 0.006 * sin(a + f)));
      }
    }
    return vec4(mix(c0, c1, 0.32), fillw(max(d, length(uv) - 0.928), 0.03));
  }`,
});
