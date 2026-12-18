import { defineShape } from '../core/index.ts';

// Fold each sector onto the centre line of one crystal. The inner faces catch
// the lantern a little before the tips do. A rounded lip joins them into a shell.
export const lanternCluster = defineShape({
  name: 'lantern-cluster',
  about: 'A hollow rosette of split crystals with a lit bevel around the opening.',
  params: { count: 9, depth: 0.27, roundness: 0.1, light: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.x, uv.y + 0.00001) + (PLAY - 0.5) * 0.54;
    float sector = a * p_count / 6.2831853;
    float cell = floor(sector + 0.5);
    float side = sector - cell;
    float f = abs(side) * 2.0;
    float r = length(uv);
    float height = 0.5 + 0.5 * sin(cell * 12.56637 / p_count + PLAY * 6.28);
    float pointed = 0.94 - 0.105 * height - p_depth * (0.65 * f + 0.35 * f * f);
    float roundLip = 0.81 + 0.045 * cos(6.2831853 * side);
    float outer = mix(pointed, roundLip, p_roundness);
    float inner = 0.423 + (0.044 - 0.025 * p_roundness) * f;
    float d = max(inner - r, r - outer);
    float along = clamp((r - inner) / max(0.02, outer - inner), 0.0, 1.0);
    float facet = smoothstep(-0.025, 0.025, side + 0.13 * (1.0 - along));
    float split = smoothstep(0.82, 0.99, f);
    float face = mix(facet, 1.0 - f * f, p_roundness);
    vec3 stone = mix(c0, c1, 0.13 + 0.45 * face) * (0.38 + 0.32 * along + 0.18 * height);
    float reflected = 1.0 - smoothstep(0.02, 0.19 + p_light * 0.65, along + 0.14 * f);
    vec3 col = mix(stone, c2, reflected * (0.36 + 0.54 * p_light));
    col *= 1.0 - (0.54 - 0.38 * p_roundness) * split;
    float edge = 1.0 - smoothstep(0.014, 0.032, outer - r);
    col = mix(col, c1, edge * (0.24 + 0.62 * face));
    float lip = 1.0 - smoothstep(0.035, 0.15, along);
    float nacre = stroke(along - 0.22, 0.055) * (0.38 + 0.42 * face);
    col = mix(col, c1, p_roundness * max(lip, nacre));
    return vec4(inked(col, d), fillw(d, 0.26));
  }`,
});

export const lanternCage = defineShape({
  name: 'lantern-cage',
  about: 'A wire handle, flared roof, two bowed uprights and a stepped foot.',
  params: { breadth: 0.46, light: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float w = p_breadth;
    float loop = abs(length(q - vec2(0.0, 0.73)) - 0.15) - 0.035;
    float roof = max(abs(q.y - 0.515) - 0.114, q.x - w * (1.15 - 2.7 * (q.y - 0.401)));
    float foot = max(abs(q.y + 0.51) - 0.085, q.x - w * (1.09 - 0.96 * abs(q.y + 0.51)));
    float neck = max(abs(q.y - 0.652) - 0.052, q.x - w * 0.4);
    float base = max(abs(q.y + 0.627) - 0.051, q.x - w * 0.76);
    float rail = max(abs(q.x - w * (1.0 - 0.61 * q.y * q.y)) - max(0.061, 0.58 * PIXEL), abs(q.y) - 0.49);
    float d = min(min(min(roof, foot), min(neck, base)), min(loop, rail));
    float band = max(stroke(q.y - 0.451, 0.036), stroke(q.y + 0.47, 0.038));
    vec3 metal = mix(c0, c1, 0.14 + 0.37 * step(0.0, uv.x)) * (0.35 + 0.27 * p_light);
    metal = mix(metal, c2, max(band, step(q.y, 0.39) * step(-0.42, q.y) * 0.55) * (0.58 + 0.42 * p_light));
    return vec4(inked(metal, d * 2.0), fillw(d, 0.105));
  }`,
});

export const lanternLight = defineShape({
  name: 'lantern-light',
  about: 'A warm pool of light with an oval centre and a broad penumbra.',
  params: { light: 0.5, softness: 1, aspect: 1, taper: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float taper = 1.0 + p_taper * (0.18 + 0.68 * uv.y);
    float r = length(uv * vec2(p_aspect * taper, 1.0));
    float d = r - (0.48 + 0.29 * p_light);
    float shade = smoothstep(0.08, 0.8, r);
    vec3 col = mix(c0, c1, shade * 0.72);
    col = mix(col, c2, (1.0 - smoothstep(0.0, 0.19 + p_light * 0.31, r)) * (0.27 + 0.67 * p_light));
    float soft = halo(r, 0.98) * (1.0 - smoothstep(0.84, 0.99, r));
    return vec4(mix(inked(col, d), col, p_softness), mix(fill(d), soft, p_softness));
  }`,
});
