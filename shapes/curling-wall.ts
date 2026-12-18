import { defineShape } from '../core/define.ts';

// The front of the hemisphere meets the ground in a foreshortened ellipse.
// The cut starts on the crown and leans back towards the middle at the foot.
export const curlingWall = defineShape({
  name: 'curling-wall',
  about: 'A ribbed hemispherical membrane with a turned hem on either side of a widening doorway.',
  params: { angle: 0, ribs: 6, depth: 0.21, hem: 0.08, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) * 1.08, uv.y * 0.75 + 0.4);
  float foot = sqrt(max(0.0, 1.0 - q.x * q.x));
  float outer = length(vec2(q.x, max(q.y, 0.0))) - 1.0;
  float floorD = -p_depth * foot - q.y;
  float slope = 0.19 * sin(2.0 * p_angle);
  float cut = sin(p_angle) - slope * (cos(p_angle) - q.y) - q.x;
  float d = max(max(outer, floorD), cut);
  float h = clamp((q.y + p_depth * foot) / max(0.01, 1.0 + p_depth * foot), 0.0, 1.0);
  float section = sqrt(max(0.002, 1.0 - h*h));
  float meridian = asin(clamp(q.x / section, 0.0, 1.0)) * 0.63662;
  float bay = meridian * p_ribs;
  float rib = abs(fract(bay + 0.5) - 0.5) * section / p_ribs;
  float band = abs(fract(3.0 * h + 0.5) - 0.5) / 3.0;
  float facing = clamp(0.17 + 0.71*h + 0.16*uv.x - 0.32*meridian, 0.0, 0.88);
  float glint = abs(meridian - 0.39 - 0.26*p_phase + 0.08*h);
  vec3 tile = mix(c1, c0, facing + 0.11*step(0.5, fract(bay*0.5)));
  float reflection = (1.0 - smoothstep(0.026, 0.115, glint)) * smoothstep(0.26, 0.83, h);
  tile = mix(tile, c2, 0.68 * reflection);
  float grid = max(stroke(rib, 0.015), stroke(band, 0.019));
  tile = mix(tile, c2, grid * 0.82);
  float lip = max(cut, outer);
  float t = clamp(-lip / p_hem, 0.0, 1.0);
  vec3 fold = mix(c1, c2, 1.0 - smoothstep(0.0, 0.58, abs(t - 0.42)));
  vec3 rgb = mix(fold, tile, smoothstep(0.76, 1.0, t));
  float film = EDGE > 0.2 ? 0.54 + 0.36 * max(grid, 1.0 - t) : 1.0;
  return vec4(inked(rgb, d * 2.8), fillw(d, 0.15) * film);
}`,
});
