import { defineShape } from '../core/define.ts';

/** Project the stone courses onto the front of a cylinder, with a separate annulus of capstones. */
export const wellCurb = defineShape({
  name: 'well-curb',
  about: 'A low well of staggered stone blocks around a recessed shaft.',
  params: { depth: 0.36, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 2.1);
    float r = length(q);
    float d = length(vec2(uv.x, (uv.y + clamp(-uv.y, 0.0, p_depth)) * 2.1)) - 0.9;
    float a = atan(q.y, q.x + 0.00001);
    float sectors = 14.0 / 6.2831853;
    float stone = (a + 3.14159265) * sectors + p_phase;
    float ledge = sqrt(max(0.0, 0.81 - uv.x * uv.x)) / 2.1;
    float course = (-uv.y - ledge) / p_depth;
    float front = step(0.9, r);
    float row = floor(clamp(course * 3.0, 0.0, 2.99));
    float side = acos(clamp(-uv.x / 0.9, -1.0, 1.0)) * sectors + p_phase + 0.5 * mod(row, 2.0);
    float tile = mix(stone, side, front);
    float joint = abs(fract(tile + 0.018 * sin(uv.y * 70.0)) - 0.5);
    float grain = vnoise(uv * 23.0);
    float tone = 0.65 + 0.26 * hash21(vec2(floor(tile), row)) + 0.09 * grain;
    float seam = smoothstep(0.43, 0.49, joint);
    float bed = fract(course * 3.0);
    seam = max(seam, front * smoothstep(0.39, 0.49, abs(bed - 0.5)));
    vec3 rock = mix(c1, c0, 0.43 - 0.23 * uv.x);
    vec3 face = rock * (0.58 - 0.13 * row + 0.11 * (1.0 - bed));
    vec3 cap = mix(rock, c2, 0.26 + 0.13 * uv.y);
    cap += 0.22 * c2 * smoothstep(0.86, 0.9, r);
    vec3 masonry = mix(cap, face, front) * tone * (1.0 - 0.79 * seam);
    vec3 hollow = c1 * (0.055 + 0.22 * smoothstep(0.39, 0.68, r) * (0.5 + uv.y));
    vec3 col = mix(hollow, masonry, smoothstep(0.673, 0.687, r));
    return vec4(inked(col, d * 1.8), fillw(d, 0.14));
  }`,
});

/** Fog spreads from below the lip. Shear neighbouring bands in opposite directions. */
export const wellFog = defineShape({
  name: 'well-fog',
  about: 'Folded banks of mist spreading up the inside of an elliptical opening.',
  params: { level: 1, drift: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y * 2.1);
    vec2 st = q * vec2(3.2, 5.6);
    st.x += p_phase + sin(st.y + p_drift) * 0.65;
    float roll = fbm(st + vec2(p_drift, 0.0));
    float fold = fbm(st * 1.45 + vec2(-p_drift, roll * 2.4));
    float cloud = 0.64 * roll + 0.36 * fold;
    float crest = q.y + 0.86 - p_level * 1.72 + (cloud - 0.5) * 0.6;
    float d = max(length(q) - 0.673, crest);
    float ridge = 1.0 - smoothstep(0.0, 0.11, abs(crest));
    float light = smoothstep(0.23, 0.71, cloud);
    vec3 mist = mix(c0 * 0.28, c1 * 0.86, light * light);
    float billows = smoothstep(0.39, 0.68, fold + 0.06 * sin(st.y + roll * 4.0));
    mist = mix(mist, c2, 0.42 * ridge + 0.48 * billows);
    mist *= 1.0 - 0.54 * smoothstep(0.45, 0.69, length(q));
    return vec4(mist, fillw(d, 0.19));
  }`,
});
