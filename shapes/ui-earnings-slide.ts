import { defineShape } from '../core/define.ts';

/** A clipped payout ticket. Measure the bevel and reflections in height units. */
export const payoutTicket = defineShape({
  name: 'payout-ticket',
  about: 'Cut corners, a recessed number well and a moving reflection along the bevel.',
  params: { haze: 0, shine: 0, lip: 0.09, paper: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv * vec2(ASPECT, 1.0);
    vec2 q = abs(p) - vec2(ASPECT - 0.16, 0.82);
    float d = max(max(q.x, q.y), (q.x + q.y + 0.24) * 0.7071);
    float inside = fillw(d + p_lip, 0.14);
    float swipe = max(0.0, 1.0 - abs(uv.x - p.y * 0.12 - p_shine) * 5.0);
    vec3 rim = mix(c0, c2, clamp(0.4 + 0.54 * p.y + swipe, 0.0, 1.0));
    float inset = fillw(d + p_lip + 0.14, 0.12);
    vec3 enamel = mix(c1, c0, 0.15 + 0.12 * p.y);
    vec3 well = mix(enamel, c1 * (0.46 + 0.1 * p.y + 0.18 * swipe), inset);
    well = mix(well, mix(c1, c0, 0.63) * (1.6 + 0.22 * p.y + 0.35 * swipe), p_paper);
    float cover = mix(fillw(d, 0.28), 1.0 - smoothstep(-0.34, 0.16, d), p_haze);
    return vec4(inked(mix(rim, well, inside), d), cover);
  }`,
});

export const payoutCoin = defineShape({
  name: 'payout-coin',
  about: 'A milled coin with a recessed face and a shifting diagonal glint.',
  params: { shine: 0, haze: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.88;
    float light = clamp(0.5 + 0.62 * uv.y - 0.31 * uv.x, 0.0, 1.0);
    float shine = max(0.0, 1.0 - abs(uv.x - 0.4 * uv.y - p_shine) * 3.0);
    float face = fillw(r - 0.66, 0.24);
    vec3 edge = mix(c1, c2, light);
    vec3 metal = mix(c0, c2, 0.32 * light + 0.55 * shine);
    vec3 rgb = mix(edge, metal, face);
    rgb = mix(rgb, c1, 0.8 * stroke(r - 0.69, 0.065));
    return vec4(inked(rgb, d), mix(fillw(d, 0.32), 1.0 - smoothstep(-0.35, 0.12, d), p_haze));
  }`,
});
