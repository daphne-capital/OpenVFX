// Shapes for ambient.athletics: a taut diamond-mesh net that a ball pushes into a cone, and the ball itself.
import { defineShape } from '../core/define.ts';

/**
 * A square of diamond-mesh netting seen from behind, pushed toward the viewer into a cone (or, with a negative dent,
 * away from it). The net is drawn by looking, for every screen point, for the point of the flat net that is pushed
 * there, so the cords stretch, bunch and brighten where the net is strained. c0 the cords, c1 the cords at full
 * strain, c2 the frame rope round the edge. radius, wave and phase are fractions of the quad's half-size.
 */
export const netCone = defineShape({
  name: 'net-cone',
  about: 'A diamond-mesh net with a cone pushed into it. dent is the signed depth, radius the cone width, wave a ripple running out from the cone.',
  params: { dent: 0, radius: 0.8, sharp: 1.3, wave: 0, phase: 0, cells: 7, cord: 0.05, half: 0.9, frame: 0.05 },
  thin: 'cord',
  glsl: `vec4 shape(vec2 uv) {
  // Find the flat-net point g that the dent pushes onto this screen point (a few steps of fixed-point search).
  vec2 g = uv;
  float z = 0.0;
  for (int i = 0; i < 5; i++) {
    float r = length(g);
    float cone = pow(clamp(1.0 - r / p_radius, 0.0, 1.0), p_sharp);
    float ripple = sin(r * 11.0 - p_phase) * clamp(1.0 - r, 0.0, 1.0) * smoothstep(0.0, 0.3, r);
    z = p_dent * cone + p_wave * ripple;
    g = uv / max(1.0 + 0.7 * z, 0.35);
  }
  float m = max(1.0 + 0.7 * z, 0.35);
  float k = p_cells * 0.5;
  float a = (g.x + g.y) * k;
  float b = (g.x - g.y) * k;
  float da = abs(fract(a + 0.5) - 0.5) / (k * 1.4142);
  float db = abs(fract(b + 0.5) - 0.5) / (k * 1.4142);
  float dc = min(da, db) * m;
  float strain = clamp(abs(z) * 1.5, 0.0, 1.0);
  float w = p_cord * 0.5 * (0.85 + 0.35 * strain);
  float dbox = max(abs(g.x), abs(g.y)) - p_half;
  float cords = stroke(dc, w) * fill(dbox);
  float rope = stroke(dbox * m, p_frame * 0.5);
  vec3 col = mix(c0, c1, EDGE > 0.2 ? strain : step(0.4, strain));
  return vec4(mix(col, c2, step(cords, rope)), max(cords, rope));
}`,
});

/** A ball, seen as a sphere with dark patches that roll as it turns. c0 the body, c1 the patches. */
export const patchBall = defineShape({
  name: 'patch-ball',
  about: 'A ball with patches. roll turns it round its upright axis in radians.',
  params: { radius: 0.8, roll: 0, tilt: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  vec2 q = uv / p_radius;
  float h = sqrt(max(1.0 - dot(q, q), 0.0));
  vec3 n = vec3(q, h);
  float cr = cos(p_roll), sr = sin(p_roll);
  n = vec3(cr * n.x + sr * n.z, n.y, -sr * n.x + cr * n.z);
  float ct = cos(p_tilt), st = sin(p_tilt);
  n = vec3(n.x, ct * n.y - st * n.z, st * n.y + ct * n.z);
  float edge = max(max(abs(n.x), abs(n.y)), abs(n.z));
  float spot = fillw((0.86 - edge) * 0.9, 0.5);
  float lit = 0.78 + 0.22 * dot(vec3(q, h), normalize(vec3(-0.4, 0.6, 0.7)));
  vec3 col = mix(c0, c1, spot);
  return vec4(inked(col * lit, d), fill(d));
}`,
});
