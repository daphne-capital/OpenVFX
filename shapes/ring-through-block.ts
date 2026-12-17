import { defineShape } from '../core/define.ts';

// The three faces are the projection of a box extruded along (0.32, 0.26).
export const phaseBlock = defineShape({
  name: 'phase-block',
  about: 'Bevelled solid with an inset seal and a broken echo of the hoop inside it.',
  params: { breadth: 0.52, height: 0.53, travel: 0, radius: 0.94, tilt: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 h = vec2(p_breadth, p_height);
    vec2 q = uv + vec2(0.16, 0.13);
    vec2 side = vec2(0.32, 0.26);
    vec2 n = normalize(vec2(-side.y, side.x));
    vec2 box = abs(uv) - h - side * 0.5;
    float d = max(max(box.x, box.y), abs(dot(uv, n)) - dot(h, abs(n)));
    float top = q.y - h.y;
    float right = q.x - h.x;
    float seam = dot(q - h, n);
    vec2 f = q / h;
    float rim = max(abs(f.x), abs(f.y));
    vec3 face = c0 * (0.53 + 0.19 * f.y - 0.08 * f.x);
    face = mix(face, c1, 0.40 * stroke(rim - 0.83, 0.042));
    float seal = abs(f.x) + abs(f.y);
    float clearSeal = smoothstep(0.03, 0.35, abs(abs(p_travel) - p_radius * p_tilt));
    face = mix(face, c1, clearSeal * 0.68 * stroke(seal - 0.41, 0.085));
    face = mix(face, c2, clearSeal * fillw(seal - 0.16, 0.1));
    vec3 wall = mix(c0 * 0.29, mix(c0, c1, 0.67), smoothstep(-0.012, 0.012, seam));
    float edge = max(right, top);
    vec3 rgb = mix(face, wall, smoothstep(-0.008, 0.008, edge));
    float bevel = min(abs(edge), max(abs(seam), -edge));
    rgb = mix(rgb, c2, 0.76 * stroke(bevel, 0.023));
    vec2 v = vec2((uv.x - p_travel) / p_tilt, uv.y);
    float arc = length(v) - p_radius;
    float segments = sin(atan(v.y, v.x + 0.0001) * 17.0);
    float echo = stroke(arc, 0.095) * smoothstep(-0.45, -0.12, segments);
    rgb = mix(rgb, c2, echo);
    rgb = mix(rgb, c2, fillw(abs(arc) + abs(d) - 0.14, 0.08));
    return vec4(inked(rgb, d * 1.7), fillw(d, 0.22));
  }`,
});

export const phaseHoop = defineShape({
  name: 'phase-hoop',
  about: 'Polished hoop with a travelling highlight and separable front and back arcs.',
  params: { tilt: 0.8, band: 0.13, roll: 0, half: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_tilt, uv.y);
    float r = length(q);
    float s = (r - 0.81) / p_band;
    float d = (abs(s) - 0.5) * p_band;
    vec2 dir = q / max(r, 0.001);
    float gleam = dot(dir, vec2(cos(p_roll), sin(p_roll)));
    float strip = 1.0 - smoothstep(0.06, 0.43, abs(s - 0.16 * dir.y));
    vec3 rgb = mix(c1 * 0.62, c0, strip);
    rgb = mix(rgb, c2, strip * (0.23 + 0.77 * smoothstep(0.68, 0.97, abs(gleam))));
    float visible = step(0.0, uv.y * p_half);
    float a = max(fillw(d, p_band), EDGE * 0.34 * halo(max(d, 0.0), p_band * 0.57));
    return vec4(inked(rgb, d * max(1.0, 0.24 / p_band)), a * visible);
  }`,
});

export const phaseGlint = defineShape({
  name: 'phase-glint',
  about: 'A four-pointed reflection with a bright centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = sqrt(abs(uv));
    float d = p.x + p.y - 0.94;
    return vec4(mix(c0, c1, fillw(d + 0.23, 0.1)), max(fillw(d, 0.21), EDGE * 0.4 * halo(length(uv), 0.63)));
  }`,
});
