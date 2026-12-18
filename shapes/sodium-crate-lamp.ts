import { defineShape } from '../core/define.ts';

export const dockCrate = defineShape({
  name: 'dock-crate',
  about: 'A slatted packing case with a recessed front, diagonal battens and a foreshortened lid.',
  params: { heat: 1, boards: 5, grain: 0, key: 0 },
  glsl: `vec4 shape(vec2 uv) {
    // Project the return face and the lid along the same receding edge.
    float side = clamp((uv.x - 0.42) / 0.52, 0.0, 1.0);
    float top = clamp((uv.y - 0.61) / 0.3, 0.0, 1.0);
    vec2 q = vec2(uv.x - 0.52 * top, uv.y - 0.3 * side);
    float left = clamp((uv.x + 0.94) / 0.52, 0.0, 1.0);
    float d = max(abs(uv.x) - 0.94, max(-0.91 + 0.3 * side - uv.y, uv.y - 0.61 - 0.3 * left));
    float diagonal = (uv.y - 0.61) * 0.52 - (uv.x - 0.42) * 0.3;
    bool lid = uv.y > 0.61 && diagonal > 0.0;
    bool flank = uv.x > 0.42 && diagonal <= 0.0;
    vec2 st = vec2((uv.x + 0.94) / 1.36, (q.y + 0.91) / 1.52);
    if (flank) st.x = side;
    if (lid) st = vec2((q.x + 0.94) / 1.36, top);
    vec2 edge = min(st, 1.0 - st);
    float rim = min(edge.x * (flank ? 0.62 : 1.0), edge.y * (lid ? 0.52 : 1.0));
    float slat = st.x * (flank ? 3.0 : p_boards);
    float streak = sin(39.0 * st.x + 2.5 * sin(st.y * 4.0 + p_grain) + p_grain);
    float wood = 0.48 + 0.09 * sin(floor(slat) * 8.7 + p_grain) + 0.025 * streak;
    wood *= 0.48 + 0.52 * smoothstep(0.01, 0.09, abs(fract(slat) - 0.5));
    float brace = abs(abs(st.x - 0.5) - abs(st.y - 0.5));
    if (!lid && !flank) {
      wood = mix(wood, 0.18, fillw(brace - 0.094, 0.04));
      wood = mix(wood, 0.84, fillw(brace - 0.064, 0.04));
    }
    wood = mix(wood, 0.16, fillw(rim - 0.135, 0.03));
    wood = mix(wood, 0.96 - edge.y * 0.38, fillw(rim - 0.104, 0.03));
    if (!lid && !flank) wood *= 1.0 - 0.83 * fillw(length(edge - vec2(0.058)) - 0.023, 0.015);
    float light = p_heat * (lid ? 1.0 : flank ? 0.28 : 0.53 + 0.47 * st.y);
    light *= 1.0 - 0.23 * abs(uv.x * 0.55 + p_key);
    vec3 timber = mix(c1, c0, 0.4 + 0.59 * light);
    // The same light catches raised timber before it reaches the recessed planks.
    float batten = (!flank && !lid) ? fillw(brace - 0.064, 0.04) : 0.0;
    float raised = mix(batten, 1.0 - smoothstep(0.28, 0.48, abs(p_key)), fillw(rim - 0.104, 0.03));
    vec3 glazed = mix(timber, c2, raised * (0.36 + 0.42 * light));
    vec3 rgb = glazed * (0.46 + 0.94 * light) * wood;
    if (lid) rgb += c0 * light * 0.23;
    rgb = mix(rgb, c0, 0.92 * light * fillw(abs(q.y - 0.585) - 0.022, 0.02));
    return vec4(inked(rgb, d), fillw(d, 0.085));
  }`,
});

export const dockShade = defineShape({
  name: 'dock-shade',
  about: 'A pendant reflector suspended from a flex with a crimped socket and rolled lip.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float flex = max(a.x - 0.036, abs(uv.y - 0.68) - 0.29);
    float socket = max(a.x - 0.205, abs(uv.y - 0.21) - 0.26);
    float dome = max(length(vec2(uv.x, (uv.y + 0.61) * 1.4)) - 0.84, -0.57 - uv.y);
    float lip = max(a.x - 0.93, abs(uv.y + 0.59) - 0.075);
    float d = min(min(flex, socket), min(dome, lip));
    float shine = 0.36 + 0.27 * exp(-24.0 * (uv.x + 0.36) * (uv.x + 0.36));
    vec3 metal = mix(c1, c2, shine) * shine;
    if (socket < 0.0 && uv.y > 0.02) metal *= 0.76 + 0.2 * sin(uv.y * 53.0);
    metal = mix(metal, c0, (0.25 + 0.6 * p_heat) * fillw(lip, 0.04));
    return vec4(inked(metal, d), fillw(d, 0.065));
  }`,
});

export const dockLight = defineShape({
  name: 'dock-light',
  about: 'A sodium discharge tube, tapered shaft of light and its elliptical footprint.',
  params: { heat: 1, section: 0, focus: 0.5, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = p_heat;
    vec3 amber = mix(c1, c0, 0.38 + 0.62 * h);
    if (p_section < 0.5) {
      float t = (0.96 - uv.y) * 0.53;
      float span = mix(0.17, 0.94, t) * (0.68 + 0.32 * h);
      float ray = uv.x / max(0.05, span);
      float d = max(abs(uv.x) - span, abs(uv.y - 0.02) - 0.94);
      float light = (1.0 - smoothstep(p_focus, 1.0, abs(ray))) * (1.0 - smoothstep(0.52, 1.0, t));
      light *= 0.9 + 0.1 * cos(17.0 * ray + p_drift);
      if (EDGE < 0.2) {
        float reach = smoothstep(0.02, 0.48, h);
        float edge = max(abs(uv.x) - span * (0.64 + 0.3 * p_focus) * reach, 1.85 * (t - reach));
        return vec4(amber * (0.42 + 0.48 * light) * (0.55 + 0.45 * h), fillw(max(edge, uv.y - 0.96), 0.06));
      }
      return vec4(amber, fillw(d, 0.08) * light * h * 0.54);
    }
    if (p_section < 1.5) {
      float r = length(uv);
      float d = r - 0.78 * sqrt(h);
      float pool = EDGE < 0.2 ? fill(d) : halo(r, 0.64);
      return vec4(mix(amber, c2, 0.24 * r) * h, pool * (EDGE < 0.2 ? 1.0 : 0.84));
    }
    float tube = length(vec2(max(abs(uv.x) - 0.36, 0.0), uv.y) * vec2(1.0, 0.66)) - 0.18 * sqrt(h);
    float hot = fillw(tube, 0.12) * step(0.015, h);
    float aura = halo(max(tube, 0.0), 0.26 + 0.13 * h);
    vec3 rgb = mix(amber, c2, hot * (0.48 + 0.52 * h));
    return vec4(rgb, EDGE < 0.2 ? hot : max(hot, aura * h));
  }`,
});
