import { defineShape } from '../core/define.ts';

/** Two soft cheek pads with a scalloped lip, three follicles per side and a shaded chin. */
export const whiskerPads = defineShape({
  name: 'whisker-pads',
  about: 'A paired muzzle with a centre crease and whisker roots.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    vec2 cheek = (q - vec2(0.393, 0.0)) * vec2(1.0, 0.7);
    float d = length(cheek) - 0.494;
    float lip = length(cheek - vec2(0.012, 0.078)) - 0.441;
    float shade = length(cheek - vec2(-0.04, 0.18)) - 0.492;
    vec3 fur = mix(c1, c0, fillw(lip, 0.32));
    fur = mix(fur, c2, fillw(shade, 0.48) * fillw(lip, 0.32) * 0.76);
    float freckles = min(length(q - vec2(0.48, 0.03)), length(q - vec2(0.66, 0.12)));
    freckles = min(freckles, length(q - vec2(0.57, -0.19)));
    float seam = max(q.x - 0.032, -q.y - 0.29);
    fur = mix(fur, c1, fillw(min(seam, freckles - 0.052), 0.08));
    return vec4(inked(fur, d), fillw(d, 0.45));
  }`,
});

export const sniffNose = defineShape({
  name: 'sniff-nose',
  about: 'Rounded triangular nose with a wet glint and darker lower edge.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(abs(uv.x), uv.y);
    vec2 v = vec2(0.545, 0.845);
    vec2 a = p - vec2(0.0, -0.49);
    float side = length(a - v * clamp(dot(a, v) / dot(v, v), 0.0, 1.0));
    float top = length(p - vec2(min(p.x, 0.545), 0.355));
    float d = min(side, top) * (p.y < 0.355 && a.x * v.y < a.y * v.x ? -1.0 : 1.0) - 0.30;
    float spot = length((uv - vec2(-0.28, 0.37)) * vec2(0.7, 1.15)) - 0.125;
    vec3 nose = mix(c1, c0, fillw(d + 0.115 - uv.y * 0.18, 0.35));
    return vec4(inked(mix(nose, c2, fillw(spot, 0.16)), d), fillw(d, 0.55));
  }`,
});
