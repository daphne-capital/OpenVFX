// An instrument case side-on: a rounded body with a lining strip, and a lid hinged at the back that swings open.
import { defineShape } from '../core/define.ts';

/**
 * The case. `open` is the lid's angle in radians (0 lies shut on the body, about 1.9 leans back past upright), `lid` its
 * length as a share of the quad's half-width. c0 is the lid, c1 the body, c2 the lining along the mouth.
 */
export const instrumentCase = defineShape({
  name: 'instrument-case',
  about: 'A side-on hardshell instrument case with clasps, plush lining and a domed hinged lid. open is the lid angle in radians. c0 lid, c1 body, c2 lining and clasps.',
  params: { open: 1.7, lid: 0.8 },
  glsl: `float caseBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  // Scale coordinates so the domed lid stays well inside the quad even swung past upright.
  float k = 1.65;
  vec2 p = uv * k;
  vec2 hinge = vec2(-0.62, -0.24);
  float db = caseBox(p - vec2(0.18, -0.46), vec2(0.76, 0.16)) - 0.06;
  float dm = caseBox(p - vec2(0.18, -0.28), vec2(0.70, 0.05)) - 0.02;
  float dHandle = caseBox(p - vec2(0.18, -0.49), vec2(0.22, 0.045)) - 0.02;
  float dClaspL = caseBox(p - vec2(-0.28, -0.34), vec2(0.06, 0.04)) - 0.015;
  float dClaspR = caseBox(p - vec2(0.64, -0.34), vec2(0.06, 0.04)) - 0.015;
  float dClasp = min(dClaspL, dClaspR);
  vec2 pl = rot2(p_open) * (p - hinge);
  float dl = caseBox(pl - vec2(p_lid, 0.09), vec2(p_lid - 0.04, 0.095)) - 0.05;
  float di = caseBox(pl - vec2(p_lid, 0.01), vec2(p_lid - 0.12, 0.05)) - 0.02;
  float d = min(db, dl) / k;
  vec3 col = c1;
  col = mix(col, c0, step(dHandle, 0.0) * step(db, 0.0));
  col = mix(col, c2, step(dm, 0.0) * step(db, 0.0));
  col = mix(col, c2, step(dClasp, 0.0) * step(db, 0.0));
  col = mix(col, c0, step(dl, 0.0) * step(0.0, db + 0.001));
  col = mix(col, c2, step(di, 0.0) * step(dl, 0.0));
  return vec4(inked(col, d), fill(d));
}`,
});
