import { defineShape } from '../core/index.ts';

// All three passes sample the same displaced surface. The two relief passes
// also work on their own over a game's wall when the masonry is switched off.
export const wallRelief = defineShape({
  name: 'wall-relief',
  about: 'Running-bond masonry or a rounded slab with a travelling fold in its face.',
  params: { pass: 0, roundness: 0.04, courses: 5, lift: 1, front: 0, waves: 3, joints: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 box = vec2(0.92, 0.68);
    vec2 edge = abs(uv) - box + p_roundness;
    float d = length(max(edge, vec2(0.0))) + min(max(edge.x, edge.y), 0.0) - p_roundness;
    float cover = fillw(d, 0.16);
    vec2 centre = vec2(PLAY - 0.5, hash21(vec2(PLAY, 3.0)) - 0.5) * 0.14;
    vec2 q = uv - centre;
    float r = length(q);
    vec2 radial = q / max(0.025, r);
    float offset = r - p_front;
    float phase = offset * 6.2831853 * p_waves;
    float envelope = (1.0 - smoothstep(0.09, 0.52, abs(offset))) * smoothstep(0.0, 0.16, -d);
    float height = cos(phase) * envelope * p_lift;
    float slope = sin(phase) * envelope * p_lift * smoothstep(0.0, 0.08, r);
    float bend = 1.0 / (0.65 + 0.18 * p_waves + 0.32 * max(0.0, p_lift - 0.7));
    vec2 stone = uv - bend * (vec2(0.022, 0.062) * height + 0.022 * radial * slope);
    float incidence = dot(radial, vec2(-0.55, 0.835));
    float light = slope * incidence + 0.24 * height;
    float pitch = 1.36 / p_courses;
    vec2 grid = (stone + box) / vec2(pitch * 1.96, pitch);
    grid.x += 0.5 * mod(floor(grid.y), 2.0);
    vec2 cell = floor(grid);
    vec2 brick = (fract(grid) - 0.5) * vec2(1.96, 1.0) * pitch;
    vec2 bevel = abs(brick) - vec2(0.98, 0.5) * pitch + 0.032;
    float joint = length(max(bevel, vec2(0.0))) + min(max(bevel.x, bevel.y), 0.0) - 0.032;
    float seam = max(0.012, min(0.16 * pitch, 0.54 * PIXEL));
    float face = mix(1.0, fillw(joint + seam, 0.045), p_joints);
    if (p_pass < 0.5) {
      float variation = hash21(cell + PLAY * 9.0);
      float grain = mix(0.5, vnoise(stone * 28.0 + PLAY * 6.0), 0.16 + 0.84 * p_joints);
      float dome = length((stone + vec2(0.15, -0.16)) / box);
      float shade = (0.14 + 0.52 * variation) * p_joints + 0.1 * (1.0 - grain)
                  + 0.32 * (1.0 - p_joints) * smoothstep(0.14, 1.3, dome);
      vec3 body = mix(c0, c1, shade);
      body = mix(body, c2, p_joints * 0.5 * smoothstep(0.63, 0.94, variation));
      float lip = smoothstep(-0.05, -0.016, joint) * p_joints;
      float facing = bevel.y > bevel.x ? sign(brick.y) : -sign(brick.x) * 0.58;
      body = mix(body, c0, lip * max(0.0, facing) * 0.8);
      body *= (0.84 + 0.13 * uv.y + 0.09 * grain + 0.26 * light + 0.32 * lip * min(0.0, facing));
      body *= 1.0 - 0.36 * smoothstep(-0.07 - p_roundness * 0.4, 0.0, d);
      vec3 mortar = mix(c1, c2, 0.3) * 0.36;
      return vec4(inked(mix(mortar, body, face), d), cover);
    }
    float strength = p_pass < 1.5 ? -light : light;
    float mask = smoothstep(0.065, 0.68, strength);
    if (EDGE < 0.2) mask = smoothstep(0.19, 0.23, strength);
    vec3 relief = mix(c0, c1, smoothstep(0.42, 0.97, strength));
    if (p_pass < 1.5) relief *= 0.42;
    return vec4(relief, mask * cover * face);
  }`,
});
