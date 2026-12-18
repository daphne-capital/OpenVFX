import { defineShape } from '../core/define.ts';

export const trapPlate = defineShape({
  name: 'trap-plate',
  about: 'Chamfered pressure plate with a slotted deck, striped apron and recessed bolts.',
  params: { slots: 5, armed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float side = x + 0.045 * max(y - 0.1, 0.0);
    float d = max(max(side - 0.965, abs(y) - 0.91), side + 0.19 * abs(y) - 1.073);
    float pitch = 1.68 / p_slots;
    float col = (uv.x + 0.84) / pitch;
    float cell = abs(fract(col) - 0.5) * 2.0;
    float slot = length(vec2(cell / 0.91, (y - 0.43) / 0.33));
    float inside = 1.0 - step(0.84, x);
    vec3 deck = mix(c0, c1, 0.30 + 0.35 * y);
    deck = mix(deck, c2, 0.50 * step(0.76, y));
    deck = mix(deck, c2, inside * (1.0 - step(1.0, slot)));
    deck = mix(deck, 0.20 * c0, inside * (1.0 - step(0.81, slot)));
    float stripe = step(0.50, fract(uv.x * 6.0 - 0.39 * y));
    vec3 apron = mix(0.32 * c0, c1, stripe * (0.57 + 0.43 * p_armed));
    apron = mix(0.59 * c0, apron, step(-0.66, y) * step(y, -0.12) * step(x, 0.78));
    apron = mix(apron, c2, step(-0.10, y) * step(y, 0.035));
    float bolt = length(vec2((x - 0.864) * 5.0, y + 0.34));
    apron = mix(apron, 0.22 * c0, 1.0 - step(0.21, bolt));
    apron = mix(apron, c2, 1.0 - step(0.115, bolt));
    vec3 metal = mix(apron, deck, step(0.05, y));
    return vec4(inked(metal, d), fillw(d, 0.18));
  }`,
});

export const trapLance = defineShape({
  name: 'trap-lance',
  about: 'Sliding spear with a diamond grind, a polished ridge and a collared shank.',
  params: { travel: 1, point: 0.68, facet: 0.2, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 blade = uv * vec2(1.22, 1.35);
    float t = (1.0 - blade.y) * 0.5 * p_travel;
    float w = min(0.86, 0.86 * t / p_point);
    float x = abs(blade.x);
    float neck = step(p_point + 0.036, t);
    w *= 1.0 - neck * 0.29;
    float d = max((x - w) / 1.22, (abs(blade.y) - 1.0) / 1.35);
    float face = blade.x / max(w, 0.001);
    vec3 steel = mix(c0, c1, step(-p_facet, face));
    steel = mix(steel, c2, 1.0 - step(0.14, abs(face + p_facet)));
    steel = mix(steel, c2, 0.65 * step(face, -0.77));
    steel = mix(steel, c1 * 0.46, neck * step(0.0, face));
    float collar = abs(t - p_point);
    steel = mix(steel, 0.53 * c1, 1.0 - step(0.031, collar));
    steel = mix(steel, mix(c0, c2, 0.43), 1.0 - step(0.012, collar));
    float shine = 1.0 - smoothstep(0.012, 0.072, abs(t + 0.075 * uv.x - p_glint));
    steel = mix(steel, c2, 0.84 * shine);
    return vec4(inked(steel, d), fillw(d, 0.17));
  }`,
});
