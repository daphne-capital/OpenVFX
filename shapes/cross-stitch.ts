import { defineShape } from '../core/index.ts';

export const crossStitch = defineShape({
  name: 'cross-stitch',
  about: 'A row of paired needle holes or one pass of twisted embroidery floss through them.',
  params: { count: 5, pitch: 0.36, span: 0.12, gauge: 0.03, bow: 0.06, pass: 0, sewn: 0, release: 0, twist: 6, slack: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
    float mid = (p_count - 1.0) * 0.5;
    float cell = clamp(floor(uv.x / p_pitch + mid + 0.5), 0.0, p_count - 1.0);
    float indexX = cell - mid;
    float delta = indexX / max(mid, 1.0);
    float grain = hash21(vec2(cell, PLAY * 17.0));
    vec2 q = uv - vec2(indexX * p_pitch, p_bow * (0.5 - delta * delta) + (grain - 0.5) * p_span * 0.08);
    float done = smoothstep(cell, cell + 0.85, p_release);
    float time = p_sewn - cell;
    float r = p_gauge * (0.94 + grain * 0.12);
    if (p_pass < 0.5) {
      float opened = smoothstep(-0.18, 0.12, time) * (1.0 - smoothstep(0.0, 0.56, done));
      vec2 eye = abs(q) - vec2(p_span);
      float hole = length(eye * vec2(1.0, 1.14));
      float d = hole - 1.26 * r * opened;
      vec3 dye = mix(c0 * 0.38, c1, smoothstep(0.6, 1.16, hole / r));
      return vec4(dye, fillw(d, r) * step(0.01, opened));
    }
    float top = p_pass - 1.0;
    float pull = clamp((time - top * 0.48) / 0.52, 0.0, 1.0);
    float lengthwise = p_span * 1.414214;
    float side = 1.0 - 2.0 * top;
    vec2 yarn = vec2(q.x + side * q.y, q.y - side * q.x) * 0.707107;
    float along = clamp(0.5 + 0.5 * yarn.x / lengthwise, 0.0, 1.0);
    float arch = 4.0 * along * (1.0 - along);
    yarn.y -= arch * (p_slack * (1.0 - pull) + r * (grain - 0.5) * 0.3);
    float tip = lengthwise * (2.0 * pull - 1.0);
    float startX = lengthwise * (2.0 * done - 1.0);
    float thickness = r * (0.75 + 0.25 * arch) * (1.0 - done * done);
    float across = yarn.y / max(thickness, 0.0001);
    float ridge = sin(6.283185 * (along * p_twist + grain) + across * 2.5);
    float outside = max(0.0, max(startX - yarn.x, yarn.x - tip));
    float d = length(vec2(outside, yarn.y)) - thickness * (1.0 + 0.055 * ridge);
    float shine = smoothstep(-0.55, 0.91, ridge) * (1.0 - smoothstep(0.0, 0.87, abs(across - 0.23)));
    vec3 floss = mix(c1, c0, smoothstep(-0.58, 0.26, across) * (1.0 - 0.56 * smoothstep(0.58, 1.0, across)));
    floss = mix(floss, c2, shine * 0.72);
    float shadow = (1.0 - top) * (1.0 - smoothstep(0.9 * r, 2.0 * r, abs(yarn.x))) * smoothstep(0.6, 0.86, time);
    return vec4(floss * (1.0 - 0.46 * shadow), fillw(d, r) * step(0.001, pull) * step(done, 0.995));
  }`,
});
