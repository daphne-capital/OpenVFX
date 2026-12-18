import { defineShape } from '../core/index.ts';

export const grillHeat = defineShape({
  name: 'grill-heat',
  about: 'A continuous heating coil or a circle of short, rounded gas ports.',
  params: { radius: 0.71, width: 0.1, ports: 0, gap: 0.25, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.2831853;
    float line = r - p_radius;
    float w = p_width * 0.5;
    float d = abs(line) - w;
    if (p_ports > 0.5) {
      float pitch = 6.2831853 / p_ports;
      float arc = abs(mod(a + 0.5 * pitch, pitch) - 0.5 * pitch);
      float along = (arc - 0.5 * pitch * (1.0 - p_gap)) * p_radius;
      float bevel = min(w * 0.65, 0.018);
      vec2 q = vec2(along, d) + bevel;
      d = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - bevel;
    }
    float uneven = 0.5 + 0.5 * sin(a * 5.0 + PLAY * 6.2831853 + sin(a * 3.0));
    float filament = 1.0 - smoothstep(0.1, 0.76, abs(line / max(w, 0.001) - 0.19));
    vec3 shell = mix(c1, c0, 0.44 + 0.42 * p_heat + 0.12 * uneven);
    vec3 col = mix(shell, c2, filament * (0.2 + 0.6 * p_heat) * (0.58 + 0.42 * uneven));
    float body = fillw(d, 0.12);
    if (EDGE > 0.2) {
      float aura = halo(max(d, 0.0), 0.05 + 0.11 * p_heat);
      return vec4(mix(c0, col, body), max(body, aura * (0.18 + 0.44 * p_heat)));
    }
    return vec4(inked(col, d * 3.5), body);
  }`,
});

export const grillBars = defineShape({
  name: 'grill-bars',
  about: 'Parallel metal rails welded to a circular lip, catching heat at the ends.',
  params: { bars: 7, gauge: 0.044, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float pitch = 1.12 / p_bars;
    float across = dot(uv, vec2(cos(0.42), -sin(0.42)));
    float bar = mod(across + 0.56, pitch) - 0.5 * pitch;
    float rails = max(abs(bar) - p_gauge * 0.5, r - 0.544);
    float lip = abs(r - 0.55) - 0.016;
    float d = min(rails, lip);
    float ends = smoothstep(0.26, 0.54, r) * (0.32 + 0.6 * p_heat);
    float shine = 1.0 - smoothstep(0.0, 0.43, abs(bar / p_gauge + 0.2));
    vec3 metal = mix(c0 * 0.48, c1, ends);
    metal = mix(metal, c2, shine * (0.12 + 0.3 * ends));
    return vec4(inked(metal, d * 5.0), fillw(d, 0.058));
  }`,
});
