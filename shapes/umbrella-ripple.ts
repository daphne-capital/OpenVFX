import { defineShape } from '../core/index.ts';

// Each rib sweeps away from the ferrule. The hem rises as the cloth stretches taut.
export const umbrellaCloth = defineShape({
  name: 'umbrella-cloth',
  about: 'A folding five-panel canopy with scalloped piping and stitched ribs.',
  params: { open: 1, dome: 0.75, scallop: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float span = 0.18 + 0.725 * p_open;
    float hem = mix(-0.52, 0.02, p_open);
    float height = 0.72 - hem + (p_dome - 0.7) * p_open;
    float v = clamp((0.72 - uv.y) / height, 0.0, 1.0);
    float arch = sqrt(max(0.0, v * (2.0 - v)));
    float reach = span * mix(0.09 + 0.91 * v, arch, clamp(p_open, 0.0, 1.0));
    float x = abs(uv.x);
    float rib = x / max(0.006, reach) * 2.5;
    float seam = abs(fract(rib) - 0.5);
    float cut = p_scallop * (1.0 - 4.0 * seam * seam) * p_open;
    float edge = 0.72 - height + cut - uv.y;
    float shell = (length(vec2(x / span, (uv.y - 0.72 + height) / height)) - 1.0) * min(span, height);
    float side = mix(x - reach, shell, clamp(p_open, 0.0, 1.0));
    float d = max(max(side, uv.y - 0.72), edge);
    vec3 panel = mix(c0, c1, step(0.5, rib));
    panel = mix(panel, c2, step(1.5, rib));
    panel *= 1.0 - 0.25 * v - 0.22 * seam + 0.12 * clamp(-uv.x, 0.0, 1.0);
    float piping = max(fillw(edge * -1.0 - 0.045, 0.08), fillw(seam * reach - 0.019, 0.05));
    panel = mix(panel, c2, 0.85 * piping);
    return vec4(inked(panel, d), fillw(d, 0.25));
  }`,
});

export const umbrellaHook = defineShape({
  name: 'umbrella-hook',
  about: 'A slim umbrella shaft with a round ferrule and a crook grip.',
  params: { grip: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
    float w = max(0.046, PIXEL * 0.53);
    float pole = length(uv - vec2(0.0, clamp(uv.y, -0.54, 0.81))) - w;
    vec2 q = uv - vec2(-p_grip, -0.54);
    float arc = abs(length(vec2(q.x, min(q.y, 0.0))) - p_grip);
    float hook = length(vec2(arc, max(q.y, 0.0))) - w * 1.65;
    float tip = length(uv - vec2(0.0, 0.815)) - 1.35 * w;
    float d = min(min(pole, hook), tip);
    vec3 paint = mix(c0, c1, step(uv.y, -0.395));
    return vec4(paint, fillw(d, 0.07));
  }`,
});

export const umbrellaShade = defineShape({
  name: 'umbrella-shade',
  about: 'Foreshortened cast shadow with a soft outer rim.',
  params: { spread: 1, depth: 0.19 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(p_spread, p_depth);
    float d = (length(q) - 0.9) * p_depth;
    return vec4(mix(c0, c1, 0.28 * smoothstep(0.52, 0.92, length(q))), fillw(d, 0.33));
  }`,
});
