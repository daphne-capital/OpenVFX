import { defineShape } from '../core/define.ts';

const rig = { blades: 3, gauge: 0.097, fan: 0.36, tilt: 0.56, scan: 0, power: 1, phase: 0 };

export const bladeFan = defineShape({
  name: 'blade-sweep-fan',
  about: 'Faceted sword blades with short wrapped grips and a moving reflection on each bevel.',
  params: { ...rig, width: 0.046 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float d = 2.0;
    vec3 paint = c0;
    for (int i = 0; i < 5; i++) {
      if (float(i) < p_blades) {
        float f = 2.0 * float(i) / (p_blades - 1.0) - 1.0;
        float x = uv.x - f * (0.455 + y * p_fan * 0.44);
        float tip = 0.87 - 0.18 * abs(f) + 0.035 * sin(p_phase + float(i) * 2.7);
        float h = (y + 0.46) / (tip + 0.46);
        float w = p_gauge * (1.0 - 0.22 * h);
        float point = (tip - y) * 0.39;
        float edge = abs(x) - min(w, point);
        float blade = max(edge, -0.46 - y);
        float handle = max(abs(x) - p_gauge * 0.46, abs(y + 0.645) - 0.167);
        float spacing = (0.455 + y * p_fan * 0.44) / (p_blades - 1.0);
        float cap = abs(x) + abs(y + 0.82) * 0.88 - min(p_gauge * 0.76, 0.79 * spacing);
        float guard = max(abs(x) - min(p_gauge * 1.64, 0.88 * spacing), abs(y + 0.47 - abs(x) * 0.31) - 0.041 + 0.13 * abs(x));
        float steel = min(min(handle, cap), min(guard, blade));
        if (steel < d) {
          d = steel;
          float face = smoothstep(-0.012, 0.012, x + 0.014);
          float honed = 1.0 - smoothstep(0.09, 0.24, -edge / p_gauge);
          float stripe = y + uv.x * p_tilt - p_scan;
          float shine = 1.0 - smoothstep(p_width * 0.6, p_width * 3.6, abs(stripe + x * (face * 2.0 - 1.0)));
          float glimmer = 0.5 + 0.5 * cos(y * 9.0 + f * 2.0 + p_phase);
          paint = mix(c1, c0, 0.09 + 0.55 * face + 0.2 * glimmer);
          paint = mix(paint, c2, honed * 0.91);
          paint = mix(paint, c0, p_power * shine);
          if (handle < blade) paint = mix(c1, c0, 0.45 * step(0.48, sin(y * 91.0 + x * 38.0)));
          if (guard <= steel || cap <= steel) paint = mix(c2, c0, step(0.0, x));
        }
      }
    }
    return vec4(inked(paint, d * 3.8), fillw(d, 0.085));
  }`,
});

export const keenRay = defineShape({
  name: 'blade-sweep-ray',
  about: 'A sharp shaft of light with a narrow trailing echo and tapered ends.',
  params: { tilt: 0.56, scan: 0, power: 1, width: 0.046 },
  glsl: `vec4 shape(vec2 uv) {
    float across = (uv.y + uv.x * p_tilt - p_scan) / sqrt(1.0 + p_tilt * p_tilt);
    float taper = 1.0 - smoothstep(0.53, 0.97, length(uv));
    float w = max(p_width * p_power * taper, PIXEL * 0.63 * smoothstep(0.0, 0.35, taper * p_power));
    float edge = abs(across) - w;
    float echo = abs(across + p_width * 1.73) - w * 0.17;
    float a = max(fillw(edge, 0.05), fillw(echo, 0.018) * step(PIXEL, w * 0.58));
    float shine = halo(abs(across), p_width * 3.0) * EDGE * 0.65 * taper;
    vec3 col = mix(c0, c1, smoothstep(-p_width * 1.5, 0.0, across));
    col = mix(col, c2, 1.0 - smoothstep(w * 0.32, w * 0.66 + 0.001, abs(across)));
    return vec4(col, max(a, shine) * smoothstep(0.0, 0.1, taper * p_power));
  }`,
});

export const edgeStars = defineShape({
  name: 'blade-sweep-stars',
  about: 'Four-point glints that track the intersection of the shaft and each sharpened edge.',
  params: { ...rig, glint: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
    float rays = 0.0;
    float blaze = 0.0;
    for (int i = 0; i < 5; i++) {
      if (float(i) < p_blades) {
        float f = 2.0 * float(i) / (p_blades - 1.0) - 1.0;
        float root = f * 0.455 + p_gauge * 0.83;
        float lean = f * p_fan * 0.44;
        float y = (p_scan - root * p_tilt) / (1.0 + lean * p_tilt);
        float tip = 0.87 - 0.18 * abs(f) + 0.035 * sin(p_phase + float(i) * 2.7);
        float contact = smoothstep(-0.47, -0.29, y) * (1.0 - smoothstep(tip - 0.21, tip, y));
        float pulse = 0.75 + 0.25 * sin(y * 8.0 + p_phase + f * 4.0);
        float r = p_glint * contact * pulse * p_power;
        vec2 q = uv - vec2(root + lean * y, y);
        vec2 b = abs(vec2(q.x - 0.25 * q.y, q.y + 0.25 * q.x));
        float d = sqrt(b.x) + sqrt(b.y * 0.68) - sqrt(r);
        float weight = smoothstep(0.0, 0.035, r);
        rays = max(rays, fillw(d * 0.26, 0.055) * weight);
        blaze = max(blaze, halo(length(q), r * 0.92 + 0.001) * weight);
      }
    }
    return vec4(mix(mix(c2, c1, blaze), c0, rays), max(rays, EDGE * blaze * 0.7));
  }`,
});
