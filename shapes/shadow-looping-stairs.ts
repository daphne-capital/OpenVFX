import { defineShape } from '../core/index.ts';

// A flight and its two walls share a vanishing point. Equal distances in log depth
// repeat at smaller and smaller scales, so the last landing opens onto the first.
export const loopingStairs = defineShape({
  name: 'looping-stairs',
  about: 'A vaulted stair passage with a repeating runner and a shadow folded over the risers.',
  params: { layer: 0, span: 0.8, steps: 7, travel: 0, pattern: 0.5, reach: 1, lean: 0, breadth: 1 },
  glsl: `float stairLimb(vec2 p, vec2 a, vec2 b, float startR, float endR) {
    vec2 v = b - a;
    float k = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0);
    return length(p - a - k * v) - mix(startR, endR, k);
  }
  vec4 shape(vec2 uv) {
    float y = 0.36 - uv.y;
    float t = max(0.001, y / 1.25);
    float x = abs(uv.x);
    float side = x / p_span;
    float arch = length(vec2(side, max(0.0, -y / 0.57)));
    float shell = max(arch, t);
    float edge = shell - 1.0;
    float well = max(0.072, shell);
    float depth = -log2(well);
    float section = fract(depth + 0.035);
    float across = x / (well * p_span);
    float wallY = y / well;
    float floorEdge = side - t;
    float stair = -log2(t) * p_steps + p_travel;
    float tread = fract(stair);
    float lane = x / (t * p_span);
    float front = smoothstep(0.34, 0.39, tread);
    float lip = 1.0 - smoothstep(0.03, 0.095, abs(tread - 0.37));
    float dist = smoothstep(0.055, 0.21, shell);
    if (p_layer < 0.5) {
      // Stone ribs, diamond wallpaper and lamps between successive arches.
      vec2 tile = vec2(section * 3.5, wallY * 1.85);
      float diamond = abs(fract(tile.x) - 0.5) + abs(fract(tile.y) - 0.5);
      float paper = 1.0 - smoothstep(0.035, 0.085, abs(diamond - 0.4));
      float band = smoothstep(0.76, 0.79, section);
      vec3 rgb = mix(c1, c0, 0.12 + 0.25 * section + 0.58 * p_pattern * paper);
      rgb *= 0.46 + 0.22 * section;
      rgb = mix(rgb, c2, 0.38 * paper * p_pattern);
      rgb = mix(rgb, c1 * 0.36, band);
      float mould = min(abs(section - 0.81), abs(section - 0.96));
      rgb = mix(rgb, c2, 1.0 - smoothstep(0.009, 0.025, mould));
      float block = abs(fract((wallY - 0.7 * across) * 4.0) - 0.5);
      rgb *= 1.0 - band * 0.46 * (1.0 - smoothstep(0.012, 0.04, block));
      vec2 lamp = vec2((section - 0.32) * 0.72, wallY - 0.36);
      float flame = abs(lamp.x) + 0.5 * abs(lamp.y);
      float pulse = 0.86 + 0.14 * sin(6.283185 * (U + PLAY + depth));
      rgb += c2 * 0.42 * pulse * halo(length(lamp), 0.28);
      rgb = mix(rgb, c2 * pulse, 1.0 - smoothstep(0.066, 0.075, flame));
      rgb = mix(rgb, c0, 1.0 - smoothstep(0.032, 0.046, flame));
      rgb = mix(c1 * 0.15, rgb, dist);
      return vec4(inked(rgb, edge), fillw(edge, 0.14));
    }
    float stepEdge = max(max(floorEdge, t - 1.0), 0.069 - t);
    if (p_layer < 1.5) {
      vec3 stone = mix(c1 * 0.58, c0, front);
      stone *= 0.82 + 0.18 * tread;
      stone = mix(stone, c2, lip * 0.84);
      stone *= 1.0 - 0.48 * smoothstep(0.82, 1.0, lane);
      return vec4(inked(stone, stepEdge * 2.0), fillw(stepEdge, 0.12));
    }
    if (p_layer < 2.5) {
      float border = abs(lane - 0.72);
      float row = abs(tread - 0.67);
      float lozenge = abs(fract(lane * 3.0) - 0.5) + row * 1.28;
      float trim = 1.0 - smoothstep(0.024, 0.042, border);
      float motif = 1.0 - smoothstep(0.04, 0.09, abs(lozenge - 0.34));
      vec3 rug = mix(c0, c1, 0.22 + 0.65 * p_pattern);
      rug = mix(rug, c2, (1.0 - smoothstep(0.6, 0.68, lane)) * motif * p_pattern);
      rug = mix(rug, c2, trim);
      rug *= 0.46 + 0.46 * front + 0.21 * lip;
      return vec4(rug, fillw(max(stepEdge, x - 0.78 * t * p_span), 0.09));
    }
    // Project a walking silhouette up the runner. The face of each step
    // compresses the projection vertically and shears it away from the light.
    float fold = (min(tread / 0.37, (1.0 - tread) / 0.63) - 0.5) * t / p_steps;
    float h = (uv.y + 0.89 + 0.36 * fold) / p_reach;
    float stride = sin(6.283185 * p_travel * 0.5);
    float axis = p_lean * (0.24 + h * 0.76) * smoothstep(0.07, 0.42, t) + fold * 0.27;
    vec2 q = vec2((uv.x - axis) / (p_breadth * p_span), h);
    float d = length((q - vec2(0.0, 0.895)) * vec2(1.0, 0.89)) - 0.088;
    d = min(d, stairLimb(q, vec2(0.0, 0.76), vec2(0.0, 0.86), 0.062, 0.043));
    d = min(d, stairLimb(q, vec2(0.0, 0.42), vec2(0.0, 0.69), 0.107, 0.135));
    for (int i = 0; i < 2; ++i) {
      float signX = float(i) * 2.0 - 1.0;
      vec2 v = vec2(q.x * signX, q.y);
      vec2 elbow = vec2(0.203, 0.55 + 0.042 * stride * signX);
      d = min(d, stairLimb(v, vec2(0.093, 0.708), elbow, 0.062, 0.039));
      d = min(d, stairLimb(v, elbow, vec2(0.23 + 0.045 * stride * signX, 0.365), 0.039, 0.031));
      d = min(d, stairLimb(v, vec2(0.052, 0.41), vec2(0.132 + 0.05 * signX * stride, 0.0), 0.072, 0.041));
    }
    float cut = max(d, stepEdge);
    vec3 shade = mix(c0, c1, 0.035 + 0.09 * front) * (0.27 + 0.16 * front);
    return vec4(inked(shade, cut * 4.0), fillw(cut, 0.075));
  }`,
});
