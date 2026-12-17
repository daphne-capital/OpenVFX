import { defineShape } from '../core/index.ts';

// Mirrored forewings, rounded hindwings and two filaments. Folding draws the
// tips inward rather than shrinking the whole insect on each downstroke.
export const silkMoth = defineShape({
  name: 'silk-moth',
  about: 'A silk moth with crescent wing markings and curved antennae.',
  params: { fold: 1, bloom: 0.2, petal: 0 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_petal > 0.5) {
      vec2 q = vec2(abs(uv.x + 0.14 * uv.y * uv.y), uv.y);
      float d = length(vec2(q.x * 1.62, q.y + 0.12 * exp(-36.0*q.x*q.x))) - 0.75 + 0.25 * max(-q.y, 0.0);
      return vec4(inked(mix(c0,c1,smoothstep(-0.6,0.6,q.y)),d),fill(d));
    }
    vec2 q = vec2(abs(uv.x), uv.y) * 1.23;
    float x = q.x / p_fold;
    float t = clamp(x / 0.87, 0.0, 1.0);
    float arch = 0.06 + t * (0.75 - 0.32*t);
    float fore = length(vec2((x-0.435)*0.75, q.y-arch)) - 0.33;
    float hind = length(vec2((x-0.31)*0.84, q.y+0.15+0.19*x)) - 0.265;
    float wings = min(fore,hind) * p_fold;
    float body = length(vec2(q.x, (q.y-0.01)*0.235)) - 0.093;
    float feeler = max(abs(q.x-0.033-1.64*(q.y-0.295)*(q.y-0.295))-0.022, max(0.3-q.y,q.y-0.69));
    float d = min(wings, min(body, feeler));
    float stripe = smoothstep(0.52,0.58,x+0.25*q.y*q.y);
    vec3 wing = mix(c1,c0,smoothstep(-0.06,0.02,hind-fore));
    wing = mix(wing,c1,0.75*stripe);
    float moon = length(vec2(x-0.54,q.y-0.345));
    wing = mix(wing,c2,fillw(moon-0.097,0.17));
    vec3 col = mix(wing,c2,fillw(min(body,feeler),0.17));
    float aura = p_bloom * halo(max(d,0.0),0.19);
    return vec4(inked(col,d),max(fillw(d,0.38),aura));
  }`,
});
