import { defineShape } from '../core/index.ts';

// The lit front and the shade behind it share the same signed distance. Only
// the window is fixed to the ground: the edge can tilt and bend across it.
export const surfaceSweep = defineShape({
  name: 'surface-sweep',
  about: 'A feathered light boundary crossing a softly masked patch of ground.',
  params: { front: 0, tilt: 0.3, bow: 0.1, softness: 0.2, depth: 0.7, zone: 0, height: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_height);
    float y = q.y;
    float x = q.x - p_tilt*y + p_bow*(y*y - 0.25);
    x += 0.022*sin(5.0*y + 6.283*PLAY) + 0.009*sin(10.0*y + 4.0*PLAY);
    float d = x - p_front;
    float radius = sqrt(length(q*q));
    float soft = p_softness;
    float w = d / soft;
    float a = 0.0;
    vec3 rgb = c0;
    if (p_zone < 0.5) {
      // The shaded side rolls off more slowly than the leading edge.
      a = (1.0 - smoothstep(-1.4, 0.0, w)) * smoothstep(-p_depth-0.32, -0.18*p_depth, d);
      rgb = mix(c0, c1, 0.65*smoothstep(-p_depth, 0.0, d));
    } else if (p_zone < 1.5) {
      a = 1.0 - smoothstep(0.0, 1.32, abs(w + 0.12));
      rgb = mix(c0, c1, smoothstep(-0.88, 0.5, w));
    } else {
      float lip = w - 0.44 - 0.09*sin(6.0*y+PLAY*6.28);
      a = (1.0 - smoothstep(0.0, 0.68, abs(lip))) * (1.0 - 0.64*y*y);
      rgb = mix(c0, c1, 0.37*(1.0-smoothstep(0.0, 0.26, abs(lip))));
    }
    float mask = 1.0 - smoothstep(0.40, 0.96, radius);
    if (EDGE < 0.2) {
      float contour = max(radius - 0.82, (0.33-a)*soft);
      return vec4(mix(c0, rgb, floor(a*3.0+0.5)/3.0), fillw(contour, 0.16));
    }
    return vec4(rgb, a * mask * fillw(radius-0.97, 0.12));
  }`,
});
