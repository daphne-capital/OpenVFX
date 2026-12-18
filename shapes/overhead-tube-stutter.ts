import { defineShape } from '../core/index.ts';

// Use one coordinate frame for the metalwork, the glass and the light they cast.
// Keeping it independent of SIZE lets all three fold away together on release.
export const tubeRail = defineShape({
  name: 'tube-rail',
  about: 'Suspended folded metal reflector with vent slots and paired ceramic sockets.',
  params: { span: 2, length: 1.42, rows: 2, gauge: 0.06, hang: 0.56 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_span;
    float x = abs(q.x);
    float y = q.y - 0.55;
    float halfH = p_rows * p_gauge * 1.48 + 0.07;
    float top = y - halfH;
    float wire = max(abs(x - p_length * 0.69) - max(0.014, PIXEL * p_span * 0.6), abs(top - p_hang * 0.5) - p_hang * 0.5);
    float nut = max(abs(x - p_length * 0.69) - 0.072, abs(top - p_hang) - 0.033);
    float panel = max(x - p_length - 0.17 + max(0.0, top) * 0.78, abs(y - 0.045) - halfH - 0.045);
    float shell = min(panel, min(wire, nut));
    float inset = max(x - p_length - 0.018, abs(y) - halfH + 0.032);
    float lip = min(abs(top), abs(y + halfH + 0.007));
    float vent = max(abs(fract(x * 11.0) - 0.5) - 0.28, abs(top - 0.05) * 9.0 - 0.17);
    vec3 metal = mix(c1, c0, 0.33 + 0.26 * smoothstep(-halfH, halfH, y));
    metal *= 0.53 + 0.4 * smoothstep(0.0, 0.09, top);
    metal = mix(metal, c1 * 0.26, fillw(inset / p_span, 0.03));
    if (top > 0.09) metal = mix(c0, c1, 0.58);
    metal = mix(metal, c2, fillw((lip - 0.022) / p_span, 0.012));
    if (top > 0.0 && x < p_length * 0.48 && vent < 0.0) metal = c1;
    float socket = max(abs(x - p_length - 0.058) - 0.061, abs(y) - halfH + 0.047);
    metal = mix(metal, mix(c0, c2, 0.48), fillw(socket / p_span, 0.04));
    if (abs(x - p_length - 0.088) < 0.014 && socket < 0.0) metal = c1;
    return vec4(inked(metal, shell * 2.8 / p_span), fillw(shell / p_span, 0.045));
  }`,
});

export const tubeGlass = defineShape({
  name: 'tube-glass',
  about: 'Parallel phosphor tubes with a lit centre and independently cooling electrodes.',
  params: { span: 2, length: 1.42, rows: 2, gauge: 0.06, first: 1, second: 1, third: 1, starter: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_span;
    float pitch = p_gauge * 2.96;
    float fromTop = 0.55 + (p_rows - 1.0) * pitch * 0.5 - q.y;
    float row = clamp(floor(fromTop / pitch + 0.5), 0.0, p_rows - 1.0);
    float power = row < 0.5 ? p_first : (row < 1.5 ? p_second : p_third);
    float y = abs(fromTop - row * pitch);
    float end = p_length - abs(q.x);
    float d = max(y - p_gauge, -end);
    float heat = smoothstep(0.0, 0.26, end);
    float bore = 1.0 - smoothstep(0.32, 1.0, y / p_gauge);
    vec3 glass = mix(c1 * 0.48, c0, (0.08 + power * 0.92) * (0.45 + 0.55 * heat));
    glass = mix(glass, c2, bore * power * (0.56 + heat * 0.44));
    if (p_starter > 0.5) {
      d = max(d, abs(end - 0.072) - 0.064);
      glass = mix(c1, c0, 0.38 + 0.62 * (1.0 - power));
      glass = mix(glass, c2, bore * (1.0 - power));
    }
    return vec4(glass, fillw(d / p_span, p_gauge / p_span));
  }`,
});

export const tubeSpill = defineShape({
  name: 'tube-spill',
  about: 'Flared downlight with a feathered edge, ribs of light and a pool at its foot.',
  params: { span: 2, length: 1.42, drop: 1.97, flare: 0.34, power: 1, haloOnly: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_span;
    float down = 0.55 - q.y;
    float x = abs(q.x);
    float reach = down / p_drop;
    float w = p_length * 0.9 + p_flare * reach;
    float side = x / max(0.1, w);
    float level = p_power;
    if (p_haloOnly > 0.5) {
      float dist = length(vec2(max(x - p_length * 0.91, 0.0), down * (down < 0.0 ? 1.52 : 1.0)));
      float glow = halo(dist, 0.25 + level * 0.28) * (1.0 - smoothstep(0.32, 0.62, dist));
      if (EDGE < 0.2) glow = fillw((dist - 0.12 - level * 0.27) / p_span, 0.04);
      return vec4(mix(c0, c2, level * 0.32), glow * (EDGE < 0.2 ? 1.0 : level * 0.57));
    }
    float fan = (1.0 - smoothstep(0.58, 1.0, side)) * (1.0 - smoothstep(0.05, 1.0, reach));
    float bands = smoothstep(0.62, 0.92, cos(side * 19.0 + PLAY * 2.0));
    float pool = length(vec2(q.x / (p_length * 0.79 + p_flare), (down - p_drop) / 0.135));
    float foot = 1.0 - smoothstep(0.0, 1.0, pool);
    float alpha = level * max(fan * (0.31 + 0.11 * bands), foot * 0.54);
    vec3 tint = mix(mix(c0, c2, 0.42 + bands * 0.26), c1, smoothstep(0.22, 1.0, reach) * 0.82);
    if (EDGE < 0.2) {
      float taper = max(0.0, level - reach);
      float rib = abs(side - 0.71) - 0.092 * taper;
      rib = min(rib, abs(side - 0.41) - 0.046 * taper);
      float beam = max(rib, reach - level * (1.0 - side * 0.24));
      alpha = max(fillw(beam, 0.014), fillw(pool - level * 0.93, 0.06));
    }
    return vec4(tint, down < 0.0 ? 0.0 : alpha);
  }`,
});
