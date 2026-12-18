import { defineShape } from '../core/index.ts';

// The seams are gaps in the reflected light, fixed in floor coordinates as the sun moves.
export const sunlitFloor = defineShape({
  name: 'sunbeam-floor-pool',
  about: 'A foreshortened pool of sunlight broken by stationary floorboard seams.',
  params: { depth: 0.5, xFloor: 0, yFloor: 0, radius: 1, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float r = length(q);
    float d = (r - 0.88) * p_depth;
    vec2 floorPos = uv * p_radius + vec2(p_xFloor, p_yFloor);
    float board = (floorPos.y + 0.11 * floorPos.x) * 3.5;
    float seam = abs(fract(board + 0.5) - 0.5);
    float joint = abs(fract(floorPos.x * 0.58 + floor(board + 0.5) * 0.37) - 0.5);
    float footprint = min(0.065, PIXEL * p_radius);
    float gap = max(1.0 - smoothstep(0.012 + footprint, 0.043 + footprint, seam),
                    1.0 - smoothstep(0.004 + 0.21 * footprint, 0.012 + 0.21 * footprint, joint));
    float hot = 1.0 - smoothstep(0.12, 0.82, length(q + vec2(0.12, -0.12)));
    float lip = smoothstep(0.54, 0.85, r);
    if (EDGE < 0.2) {
      hot = step(0.36, hot);
      lip = step(0.5, lip);
    }
    vec3 paint = mix(mix(c0, c1, hot), c2, lip);
    paint = mix(paint, c2, gap * p_grain);
    return vec4(inked(paint, d), fillw(d, 0.38) * (1.0 - gap * p_grain * 0.36));
  }`,
});

export const sunSpill = defineShape({
  name: 'sunbeam-floor-spill',
  about: 'The corona spreading from the edge of the illuminated floor.',
  params: { depth: 0.5, spread: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float r = length(q);
    float d = r - 0.46;
    vec3 paint = mix(c0, c1, smoothstep(0.38, 0.46 + p_spread, r));
    if (EDGE < 0.2) {
      float edge = d - p_spread * (0.27 + 0.12 * q.x);
      return vec4(inked(paint, edge), fillw(edge, 0.24));
    }
    return vec4(paint, halo(max(d, 0.0), p_spread) * 0.63);
  }`,
});

export const sunShaft = defineShape({
  name: 'sunbeam-floor-shaft',
  about: 'Slanting parallel streaks of sunlight that soften into the air above the disk.',
  params: { lean: -0.35, halfWidth: 0.3, height: 0.84, haze: 0.5, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = 0.5 + uv.y / max(p_height, 0.001);
    float x = (uv.x - h * p_lean) / max(0.001, p_halfWidth * (1.0 - 0.25 * clamp(h, 0.0, 1.0)));
    float stripe = x + 0.04 * sin(p_phase);
    float side = abs(stripe + 0.62) - 0.105;
    float middle = abs(stripe + 0.21) - 0.22;
    float fine = abs(stripe - 0.57) - 0.048;
    float ray = min(side, min(middle, fine));
    float top = 0.97 - 0.26 * abs(x) + 0.05 * sin(13.0 * x);
    float mask = smoothstep(-0.045, 0.12, h) * (1.0 - smoothstep(0.12, top, h));
    vec3 paint = mix(c0, c1, smoothstep(0.0, 0.86, h));
    if (EDGE < 0.2) {
      float broad = min(abs(stripe + 0.19) - 0.31, abs(stripe - 0.43) - 0.135);
      float end = 0.48 + 0.48 * p_haze - 0.32 * abs(x) - 0.18 * step(0.2, stripe);
      float taper = smoothstep(0.15, max(0.2, end), h);
      float narrow = min(broad, side - 0.015) + mix(0.23, 0.105, step(0.31, abs(stripe + 0.19))) * taper + 0.065 * (1.0 - p_haze);
      float cut = max(narrow * p_halfWidth, max(-h, h - end) * p_height);
      return vec4(mix(c2, paint, step(-0.4, stripe)), fillw(cut, 0.13));
    }
    float body = 1.0 - smoothstep(0.56, 1.0, abs(x));
    float rays = 1.0 - smoothstep(-0.025, 0.11, ray);
    return vec4(mix(paint, c2, rays * 0.48), mask * (0.33 * body + 0.49 * rays) * p_haze);
  }`,
});
