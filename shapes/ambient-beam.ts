// Shapes for a single narrow beam of light in a dark room. The beam lies along the quad's +x axis: its source at
// x = -1, its far end at x = +1. Turn the quad (`rot`) to aim it.
import { defineShape } from '../core/define.ts';

/**
 * A beam that widens from a narrow source to its far end. c0 is the far end, c1 the hot source end, c2 a stripe along its middle. `edge` is how soft
 * the side of the beam is (0 a knife edge, 1 a long falloff), `open` how wide it is (1 full width; a closing beam
 * narrows to nothing), `fade` how much it thins toward the far end. A flat theme draws it solid, with a sharp edge.
 */
export const spotBeam = defineShape({
  name: 'spot-beam',
  about: 'A narrow beam from a point source at the left end to a wider far end at the right. root is the width at the source and edge the softness of its sides, as fractions.',
  params: { root: 0.05, edge: 0.5, open: 1, fade: 0.5 },
  // Its thickness is `open`: a flat theme thins the beam in place as it fades, instead of drawing a ghost.
  thin: 'open',
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.x + 0.9) / 1.8, 0.0, 1.0);
  float hw = mix(p_root, 0.9, t) * p_open;
  float ay = abs(uv.y);
  float soft = clamp(p_edge, 0.0, 1.0) * (0.12 + 0.88 * EDGE);
  float side = 1.0 - smoothstep(hw * (1.0 - soft), hw, ay);
  float ends = smoothstep(-0.9, -0.86, uv.x) * (1.0 - smoothstep(0.78, 0.9, uv.x));
  float thin = mix(1.0, 1.0 - 0.7 * t, EDGE * p_fade);
  float a = side * ends * thin * mix(1.0, 0.6, EDGE);
  float mid = 1.0 - clamp(ay / max(hw, 0.001), 0.0, 1.0);
  vec3 rgb = mix(c1, c0, smoothstep(0.0, 1.0, t));
  rgb = mix(rgb, c2, mix(mid * mid * 0.85, mid * (0.4 + 0.5 * mid), EDGE));
  return vec4(rgb, a);
}`,
});

/**
 * The darkness round a beam, with the beam and the pool of light where it lands cut out of it, so the rest of the room
 * goes black. Coordinates are in the quad's own units (-1 to 1). c0 is the colour of the dark, which is darkened to near black. It fades out toward the quad's
 * edges in a round vignette, so there is no visible frame.
 */
export const spotShade = defineShape({
  name: 'spot-shade',
  about: 'A dark veil with a beam-shaped and an oval hole in it. sx, sy: the source; ang: the beam direction in radians; len: its length; w0, w1: its half widths at source and far end; prx, pry: the pool at the far end.',
  params: { sx: -0.6, sy: 0.6, ang: -0.6, len: 1, w0: 0.02, w1: 0.2, prx: 0.3, pry: 0.12, dark: 0.7, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 dir = vec2(cos(p_ang), sin(p_ang));
  vec2 q = uv - vec2(p_sx, p_sy);
  float along = dot(q, dir);
  float perp = dot(q, vec2(-dir.y, dir.x));
  float t = clamp(along / max(p_len, 0.001), 0.0, 1.0);
  float hw = max(mix(p_w0, p_w1, t) * p_open, 0.0005);
  float beam = (1.0 - smoothstep(hw * 0.2, hw * 1.35, abs(perp))) * smoothstep(-0.02, 0.02, along) * (1.0 - smoothstep(p_len * 0.97, p_len * 1.03, along));
  vec2 pc = vec2(p_sx, p_sy) + dir * p_len;
  float e = length((uv - pc) / vec2(max(p_prx * p_open, 0.001), max(p_pry * p_open, 0.001)));
  float pool = 1.0 - smoothstep(0.55, 1.15, e);
  float lit = max(beam, pool);
  float frame = 1.0 - smoothstep(0.4, 0.98, length(uv));
  return vec4(c0 * 0.45, p_dark * (1.0 - lit) * frame);
}`,
});
