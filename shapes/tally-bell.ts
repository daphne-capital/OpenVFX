import { defineShape } from '../core/define.ts';

/** A cast bell, with the hammer moving independently inside the lip. */
export const tallyBell = defineShape({
  name: 'tally-bell',
  about: 'A hanging bell with a rolled lip, swinging clapper and travelling reflection.',
  params: { hammer: 0, sheen: 0, flare: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float loopD = abs(length(uv - vec2(0., .705)) - .143) - .062;
  float skirt = clamp((.08 - y) / .595, 0., 1.);
  float r = .475 + p_flare * skirt * skirt * skirt;
  float shell = max(length(vec2(x, max(0., y - .125))) - r, -.515 - y);
  float lipY = y + .52 - .055 * uv.x * uv.x;
  float lip = length(vec2(max(x - (.455 + p_flare), 0.), lipY)) - .098;
  float hammer = length(uv - vec2(p_hammer, -.661 + .46 * p_hammer * p_hammer)) - .193;
  float d = min(min(shell, lip), min(loopD, hammer));

  // Follow the shoulder around the dome, then let the reflection spread out across the skirt.
  float longitude = uv.x / r + .36 - p_sheen + .95 * max(y - .12, 0.);
  float shade = smoothstep(.29, .48, longitude) * .75 + .19 * skirt;
  vec3 body = mix(c0, c1, shade);
  body = mix(body, c2, .78 * (1. - smoothstep(.105, .175, abs(longitude))) * smoothstep(-.42, -.25, y));
  body = mix(body, c1, fillw(abs(lipY - .215) - .031, .08));
  body = mix(body, c2, fillw(abs(lipY - .275) - .017, .05));
  vec3 rim = mix(c1, c2, smoothstep(-.065, .05, lipY));
  vec3 metal = mix(c0, c2, smoothstep(.64, .83, y));
  metal = mix(metal, mix(c1, c0, smoothstep(-.82, -.65, y)), fillw(hammer, .28));
  metal = mix(metal, body, fillw(shell, .45));
  metal = mix(metal, rim, fillw(lip, .16));
  return vec4(inked(metal, d), fillw(d, .36));
}`,
});
