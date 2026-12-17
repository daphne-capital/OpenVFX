import { defineShape } from '../core/define.ts';

// Coordinates are in cap radii, with the rim at y = 0. The foot and crown
// share a quad so a fading silhouette never breaks into disconnected pieces.
export const duskMushroom = defineShape({
  name: 'dusk-mushroom',
  about: 'A bowed mushroom with a spotted crown, a fluted underside and a luminous collar.',
  params: { stem: 1.4, dome: 0.76, bend: 0.1, spots: 1, lit: 1, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = mix(-p_stem - 0.08, p_dome + 0.13, 0.5 + 0.5 * uv.y);
  float h = clamp(-y / p_stem, 0.0, 1.0);
  float x = uv.x * 1.12;
  float sx = x - p_bend * h * (2.3 - 1.3 * h);
  float foot = smoothstep(0.54, 1.0, h);
  float frill = 1.0 - smoothstep(0.0, 0.09, abs(y + p_stem * 0.32));
  float w = 0.156 + 0.104 * foot + 0.073 * frill + 0.04 * (1.0 - h);
  float stem = max(abs(sx) - w, max(y, -y - p_stem + 0.07 * sx * sx / (w * w)));
  float rib = smoothstep(-0.8, 0.2, -sx / w);
  vec3 stalk = mix(c1, c0, 0.24 + 0.52 * rib);
  stalk = mix(stalk, c2, (0.18 + 0.68 * p_lit) * (1.0 - h) * (0.4 + 0.6 * rib));
  stalk *= (0.29 + 0.71 * p_lit) * (1.0 - 0.32 * foot);
  float cy = y + p_tilt * x;
  float arch = sqrt(max(0.0, 1.0 - x * x));
  float crown = length(vec2(x, max(cy, 0.0) / p_dome)) - 1.0;
  float bottom = length(vec2(x, min(cy, 0.0) / 0.255)) - 1.0;
  float cap = max(crown, bottom);
  float lip = cy - 0.088 * arch + 0.022 * sin(9.0 * x + PLAY * 3.0);
  float flare = clamp(cy / p_dome, 0.0, 1.0);
  float lightSide = clamp(0.45 - x * 0.35 + flare * 0.26, 0.0, 1.0);
  vec3 skin = mix(mix(c1, c0, lightSide * 0.78), c2, 0.24 + 0.19 * flare);
  skin *= 0.35 + 0.65 * p_lit;
  float pattern = length((vec2(x + 0.29, cy / p_dome - 0.61)) * vec2(1.0, 1.28)) - 0.147 * p_spots;
  pattern = min(pattern, length(vec2(x - 0.24, cy / p_dome - 0.4)) - 0.112 * p_spots);
  pattern = min(pattern, length(vec2((x - 0.53) * 1.35, cy / p_dome - 0.62)) - 0.08 * p_spots);
  pattern = min(pattern, length(vec2((x + 0.68) * 1.37, cy / p_dome - 0.31)) - 0.103 * p_spots);
  float shine = fillw(pattern, 0.12) + 0.47 * stroke(crown + 0.078, 0.046) * smoothstep(0.1, 0.65, flare - x * 0.32);
  skin = mix(skin, c2, clamp(shine * (0.13 + 0.87 * p_lit), 0.0, 1.0));
  float flutes = 0.5 + 0.5 * cos(34.0 * x / max(0.53, 1.0 + cy * 1.7));
  vec3 gills = mix(c1, c2, (0.2 + 0.8 * p_lit) * (0.54 + 0.43 * flutes));
  vec3 bell = mix(gills * (0.32 + 0.68 * p_lit), skin, smoothstep(-0.022, 0.022, lip));
  bell = mix(bell, c2, stroke(lip, 0.054) * (0.06 + 0.94 * p_lit));
  float d = min(stem, cap);
  vec3 paint = mix(stalk, bell, fillw(cap, 0.35));
  return vec4(inked(paint, d), fillw(d, 0.38));
}`,
});

export const duskAura = defineShape({
  name: 'dusk-aura',
  about: 'A glimmer around the cap with a fan of short rays in inked styles.',
  params: { lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float fan = cos(13.0 * atan(uv.y, uv.x) + PLAY * 5.0);
  float ray = max(abs(r - 0.72) - 0.125 * p_lit, 0.12 * (0.81 - fan));
  float hard = fillw(ray, 0.06) * step(-0.13, uv.y);
  float soft = halo(r, 0.94) * (0.65 + 0.35 * p_lit);
  return vec4(mix(c0, c1, r), EDGE > 0.2 ? soft : hard);
}`,
});
