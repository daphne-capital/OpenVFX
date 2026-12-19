import { defineShape } from '../core/define.ts';

// Keep the top of the binding fixed in book space while the bottom passes behind the lip.
export const slottedTome = defineShape({
  name: 'slotted-tome',
  about: 'A bound volume with raised bands, a foil compass and a forked ribbon bookmark.',
  params: { shown: 1, lean: 0, seal: 0.34, tab: 0.28, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float windowY = uv.y * 1.12;
    float y = 1.0 - (1.0 - windowY) * p_shown;
    float x = uv.x - p_lean * y;
    vec2 q = vec2(x, y);
    vec2 back = abs(q - vec2(0.025, -0.012)) - vec2(0.758, 0.833);
    float d = length(max(back, 0.0)) + min(0.0, max(back.x, back.y)) - 0.055;
    vec2 page = abs(q - vec2(0.043, 0.005)) - vec2(0.732, 0.826);
    float paper = max(page.x, page.y);
    float inset = min(0.775 - x, y + 0.821);
    float grooves = fillw(abs(abs(inset - 0.079) - 0.031) - 0.009, 0.024);
    vec3 rgb = mix(c1 * 0.44, mix(c2, c1, grooves * 0.66), fillw(paper, 0.09));
    vec2 cover = q - vec2(-0.088, 0.128);
    vec2 edge = abs(cover) - vec2(0.655, 0.734);
    float lid = length(max(edge, 0.0)) + min(0.0, max(edge.x, edge.y)) - 0.057;
    vec3 leather = mix(c1, c0, 0.24 + 0.39 * (y + 0.8));
    float spine = fillw(x + 0.515, 0.12);
    float rib = fillw(abs(abs(y - 0.09) - 0.555) - 0.046, 0.06);
    leather = mix(leather, mix(c1 * 0.55, c2, rib), spine);
    leather *= 1.0 - 0.55 * fillw(abs(x + 0.496) - 0.022, 0.05);
    vec2 plate = abs(cover - vec2(0.12, 0.0));
    float frame = max(plate.x - 0.441, plate.y - 0.638);
    float trim = max(stroke(frame, 0.029), fillw(max(frame - 0.029, 0.926 - plate.x - plate.y), 0.12));
    vec2 star = plate / p_seal;
    float compass = min(star.x * 3.3 + star.y, star.y * 3.3 + star.x * 1.25) - 1.24;
    float emblem = max(stroke((length(star) - 0.77) * p_seal, 0.04), fillw(compass * p_seal, 0.16));
    leather = mix(leather, c2, max(trim, emblem));
    leather = mix(leather, c1, fillw((star.x + star.y - 0.26) * p_seal, 0.09));
    float bookmark = max(abs(x - p_tab) - 0.079, max(y + 0.66, -0.89 - y - abs(x - p_tab)));
    rgb = mix(rgb, c0, fillw(bookmark, 0.1));
    rgb = mix(rgb, leather, fillw(lid, 0.26));
    d = max(min(d, min(lid, bookmark)), -1.0 - windowY);
    rgb = mix(rgb, c2, 0.7 * p_shine * halo(max(0.0, windowY + 1.0) * p_shown, 0.18));
    return vec4(inked(rgb, d * 1.5), fillw(d, 0.24));
  }`,
});

export const tomeSocket = defineShape({
  name: 'tome-socket',
  about: 'A chamfered recess with paired jewel stops, seen just above the front edge.',
  params: { lip: 0.24, power: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float body = max(q.y - 0.72, max(q.x - 0.965, q.x + q.y * 0.22 - 1.02));
    float cut = max(q.y - p_lip, q.x + q.y * 0.14 - 0.754);
    float inlay = max(q.y - 0.51, q.x + q.y * 0.18 - 0.81);
    vec3 metal = mix(c1 * 0.46, c0, clamp(uv.y * 0.6 + 0.53, 0.0, 1.0));
    metal = mix(metal, c1 * 0.35, fillw(inlay, 0.2));
    metal = mix(metal, c2, stroke(inlay, 0.055));
    metal = mix(metal, c1 * 0.13, fillw(cut, 0.2));
    float gem = abs(q.x - 0.866) + q.y * 0.18 - 0.068;
    metal = mix(metal, mix(c0, c2, 0.45 + p_power * 0.55), fillw(gem, 0.08));
    return vec4(inked(metal, body * 1.6), fillw(body, 0.24));
  }`,
});

export const tomeLight = defineShape({
  name: 'tome-light',
  about: 'A bright line pinched at each end, with light spilling out of the slit.',
  params: { power: 0, spread: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    float taper = 1.0 - smoothstep(0.68, 0.89, abs(uv.x));
    float d = abs(uv.y) - (0.06 + p_power * 0.09) * taper;
    float line = fillw(max(d, abs(uv.x) - 0.84), 0.12);
    float spill = halo(max(d, 0.0), p_spread) * taper;
    float a = max(line, EDGE * spill * (0.52 + 0.47 * p_power));
    return vec4(mix(c0, c1, line * (0.66 + 0.34 * p_power)), a);
  }`,
});
