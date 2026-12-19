import { defineShape } from '../core/define.ts';

export const packCans = defineShape({
  name: 'pack-cans',
  about: 'A row of cans with rolled rims, recessed lids and pull tabs, closing the gaps between them.',
  params: { n: 3, h: 0.38, span: 0.55, air: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_span / p_n;
    float pitch = 2.0 * r + 0.36 * p_air / (p_n - 1.0);
    float column = floor(uv.x / pitch + 0.5 * p_n);
    float x = uv.x - (clamp(column, 0.0, p_n - 1.0) - (p_n - 1.0) * 0.5) * pitch;
    float q = x / r;
    float cap = 0.34 * r;
    float curve = sqrt(max(0.0, 1.0 - q * q));
    float y = uv.y + cap * curve;
    float neck = smoothstep(p_h - 0.06, p_h - 0.012, abs(y));
    float wall = max(abs(x) - r * (0.973 - 0.105 * neck), abs(y) - p_h);
    float lid = (length(vec2(x / 0.9, (uv.y - p_h) / 0.34)) - r) * 0.42;
    float base = max(abs(y + p_h) - 0.015, abs(x) - 0.9 * r);
    float d = min(wall, min(base, lid));
    float sun = clamp(curve - 0.34 * q, 0.0, 1.0);
    vec3 metal = mix(c1, c0, 0.18 + 0.78 * sun);
    float band = abs(y / p_h - 0.17 * q + 0.05);
    vec3 rgb = mix(metal, c2 * (0.55 + 0.45 * sun), fillw((band - 0.39) * p_h, 0.1));
    rgb = mix(rgb, c1, stroke((band - 0.49) * p_h, 0.018));
    rgb = mix(rgb, c0, 0.35 * stroke(x + r * 0.55, 0.022));
    rgb = mix(rgb, mix(c1, c2, sun), fillw(base, 0.05));
    vec3 top = mix(c1, c0, 0.43 + 0.18 * q);
    top = mix(top, c2, stroke(lid + 0.011, 0.015));
    float tab = length(vec2(x * 1.9, (uv.y - p_h) * 2.7)) - r * 0.31;
    top = mix(top, c1, fillw(tab, 0.04));
    rgb = mix(rgb, top, fillw(lid, 0.1));
    return vec4(inked(rgb, d * 3.0), fillw(d, 0.09));
  }`,
});

export const shrinkFilm = defineShape({
  name: 'shrink-film',
  about: 'A loose transparent sleeve, the pleats along its welds and a sweeping reflection as the film stretches flat.',
  params: { n: 3, h: 0.38, span: 0.55, air: 0.24, folds: 4, phase: 0, travel: 0, gloss: 1, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_span / p_n;
    float w = p_span + 0.03 + p_air;
    float h = p_h + 0.34 * r + 0.028 + 0.76 * p_air;
    vec2 st = uv / vec2(w, h);
    float pleat = st.x * p_folds * 3.14159 + p_phase + 0.9 * st.y;
    pleat += 0.52 * sin(4.7 * st.x + 2.4 * st.y + p_phase);
    float wave = (sin(pleat) + 0.34 * sin(2.0 * pleat + p_phase)) * (0.72 + 0.28 * cos(7.0 * st.x - st.y));
    float drawIn = 1.0 - smoothstep(0.0, 0.18, p_air);
    float groove = pow(abs(sin(1.5707963 * (uv.x / r + p_n - 1.0))), 6.0);
    vec2 gap = abs(uv) - vec2(w, h);
    gap.x += p_air * (0.105 * cos(st.y * 4.6 + p_phase) + 0.11 * (1.0 - st.y * st.y));
    gap.y += 0.105 * p_air * wave + drawIn * 0.023 * groove;
    float corner = 0.065 + 0.22 * p_air;
    vec2 b = gap + corner;
    float d = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - corner;
    float clipFilm = fillw(d, 0.065);
    if (p_pass < 0.5) {
      float rim = stroke(d + 0.009, 0.023);
      float seal = stroke(d + 0.045, 0.012) * smoothstep(0.68, 0.86, abs(st.y));
      float haze = EDGE > 0.2 ? 0.1 + 0.13 * smoothstep(0.5, 1.0, abs(st.x)) : 0.0;
      vec3 edge = mix(c1, c2, smoothstep(-0.68, 0.61, st.y - st.x + wave * 0.22));
      vec3 weld = mix(edge, c1 * 0.58, seal);
      return vec4(mix(c0, weld, max(rim, seal)), max(max(rim, seal), haze * clipFilm));
    }
    if (p_pass < 1.5) {
      float reach = (1.0 - abs(st.y)) / (0.22 + 0.94 * p_air);
      float f = sin(pleat - reach * (0.6 + 0.8 * st.x));
      float taper = 1.0 - smoothstep(0.16, 1.0, reach);
      float crimp = fillw((abs(f) - 0.32 * taper) * w / (p_folds * 3.14), 0.025) * taper;
      float pinch = abs(gap.x - abs(gap.y) * -0.63 + 0.039);
      float fold = stroke(pinch, 0.026) * (1.0 - smoothstep(0.04, 0.26 + p_air * 0.52, -gap.y));
      return vec4(mix(c1, c0, smoothstep(-0.16, 0.12, f)), max(crimp, fold) * clipFilm);
    }
    float sweep = st.x - 0.36 * st.y - mix(-1.12, 0.64, p_travel);
    sweep += 0.16 * p_air * wave + 0.055 * sin(4.0 * st.y + p_phase);
    float streak = 1.0 - smoothstep(0.18, 0.84, abs(st.y - 0.13));
    float wide = stroke(sweep * w, (EDGE > 0.2 ? 0.086 : 0.039) * p_gloss * streak) * streak;
    float line = stroke((sweep + 0.14 * p_gloss) * w, 0.016 * p_gloss) * smoothstep(0.12, 0.35, -st.y);
    float bend = stroke(d + 0.072, 0.024 * p_gloss) * smoothstep(0.72, 0.9, abs(st.x));
    float reflection = max(bend, max(wide, line) * (1.0 - smoothstep(0.54, 0.95, abs(st.y))));
    return vec4(mix(c0, c2, 0.14 * wide), reflection * clipFilm * (EDGE > 0.2 ? 0.68 : 1.0));
  }`,
});
