import { defineShape } from '../core/define.ts';

export const brassBell = defineShape({
  name: 'brass-bell',
  about: 'Flared brass bell with a rolled lip, a hanging eye and a swinging clapper.',
  params: { clapper: 0, reflection: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float eye = abs(length(uv - vec2(0., .634)) - .145) - .070;
  float dome = length(vec2(x, max(y - .07, 0.))) - .466;
  float flare = clamp((.07 - y) / .50, 0., 1.);
  float wall = max(dome - .238 * flare * flare * flare, -.425 - y);
  float bead = length(vec2(max(x - .665, 0.), y + .425)) - .084;
  float mouth = length(vec2(x * .29, y + .488)) - .20;
  float rim = length(vec2(x * .29, y + .488)) - .16;
  float ball = length(uv - vec2(p_clapper, -.705 + p_clapper * p_clapper * .95)) - .155;
  float shell = min(wall, min(eye, min(bead, mouth)));
  float d = min(shell, ball);

  // A narrow vertical reflection travels around the curved body as the bell turns.
  float nx = uv.x / (.466 + .238 * flare * flare * flare) + p_reflection;
  float shine = 1. - smoothstep(.045, .235, abs(nx + .39 + .75 * max(y - .12, 0.)));
  float shade = smoothstep(.03, .66, nx) * (1. - smoothstep(.71, .94, nx));
  float groove = 1. - smoothstep(.013, .024, abs(y + .234 + .048 * nx * nx));
  vec3 metal = mix(c0, c1 * .42, .74 * max(shade, groove));
  metal *= .81 + .19 * smoothstep(-.18, .12, y);
  metal = mix(metal, c2, .74 * shine * smoothstep(-.39, -.23, y));
  metal = mix(metal, c2, .72 * (1. - smoothstep(.005, .052, abs(y + .39))));
  metal = mix(metal, c1 * .46, fillw(rim, .25));
  vec3 striker = mix(c0, c2, .77 * fillw(ball + .102, .12));
  vec3 rgb = mix(metal, striker, fillw(ball, .18));
  return vec4(inked(rgb, min(d, max(ball, -rim))), fillw(d, .55));
}`,
});

export const tollWave = defineShape({
  name: 'toll-wave',
  about: 'Opposed sound fronts with tapered ends and a bright leading edge.',
  params: { width: .1, spread: .9 },
  glsl: `vec4 shape(vec2 uv) {
  float angle = atan(abs(uv.y), max(abs(uv.x), .0001));
  float arc = angle / p_spread;
  float wave = length(uv) - .80;
  float w = p_width * max(0., 1. - arc * arc);
  float d = max(abs(wave) - w * .5, angle - p_spread);
  vec3 body = mix(c0, c1, smoothstep(-.14, .35, wave / max(w, .0001)));
  float bloom = EDGE * .48 * halo(max(0., d), .8 * w + .004);
  return vec4(inked(body, d * max(1., .19 / max(w, .001))), max(fillw(d, w), bloom));
}`,
});
