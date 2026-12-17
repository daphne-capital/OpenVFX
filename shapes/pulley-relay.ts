import { defineShape } from '../core/index.ts';

// One local coordinate system per sheave. The same displacement is sampled by
// the belt at each axle, so both runs stay attached as a turn travels down it.
export const pulleyRelay = defineShape({
  name: 'pulley-relay',
  about: 'Grooved rims, keyed spokes, axle caps and the leading arc of a turning pulley train.',
  params: { count: 5, radius: 0.4, arms: 3, travel: 1, lag: 0.46, bend: 0, part: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float phase = PLAY * 6.2831853;
    float halfRow = (p_count - 1.0) * 0.5;
    float frame = halfRow + 0.72 + 0.9 * p_bend;
    vec2 q = uv * frame;
    q.x -= p_bend * (U - 0.5) * 1.7;
    float i = clamp(floor(q.x + halfRow + 0.5), 0.0, p_count - 1.0);
    q.x -= i - halfRow;
    q.y -= p_bend * sin(1.14 * i - U * 8.0 + phase);
    float local = clamp((U - 0.085 - i * p_lag / (p_count - 1.0)) / (0.83 - p_lag), 0.0, 1.0);
    float spin = local * local * (3.0 - 2.0 * local);
    float drive = sin(3.14159265 * local);
    float grow = smoothstep(0.0, 0.09, U);
    float r = p_radius * grow;
    float d = length(q);
    float a = atan(q.y, q.x + 0.00001) + 6.2831853 * p_travel * spin + phase + 0.38 * i;
    float edge = abs(d - 0.81 * r) - 0.172 * r;
    vec3 paint = mix(c1, c0, smoothstep(-0.8, 0.7, (q.y - 0.42*q.x) / p_radius));
    if (p_part > 3.5) {
      float along = clamp(q.x + i, 0.0, p_count - 1.0);
      float joint = min(floor(along), p_count - 2.0);
      float wave = phase - U * 8.0;
      float start = sin(1.14 * joint + wave);
      float slope = p_bend * (sin(1.14 * (joint + 1.0) + wave) - start);
      float offset = p_bend * (sin(1.14 * i + wave) - start) - slope * (along - joint);
      vec2 delta = vec2(q.x + i - along, q.y + offset);
      float stretch = abs(delta.x) > 0.0001 ? 1.0 : sqrt(1.0 + slope * slope);
      edge = abs(length(delta) / stretch - 1.015 * r) - 0.111 * r;
      float stripe = cos(12.56637 * (along - 3.0 * U * sign(delta.y) * p_travel));
      paint = mix(c0, c1, smoothstep(0.38, 0.56, stripe));
    } else if (p_part < 0.5) {
      paint = mix(paint, c2, 0.65 * drive + 0.3 * smoothstep(0.88 * r, 0.96 * r + 0.0001, d));
    } else if (p_part < 1.5) {
      float sector = 6.2831853 / p_arms;
      float angle = mod(a + sector * 0.5, sector) - sector * 0.5;
      edge = max(abs(sin(angle)) * d - 0.155 * r, d - 0.76 * r);
      paint = mix(c0, c1, smoothstep(0.16, 0.28, cos(a)));
      paint = mix(paint, c2, drive * 0.38);
    } else if (p_part < 2.5) {
      edge = d - 0.334 * r;
      paint = mix(c0, c1, smoothstep(0.18 * r, 0.22 * r + 0.0001, d));
      paint = mix(paint, c2, 0.65 * drive);
    } else {
      float lead = cos(a - 0.6);
      edge = max(abs(d - r * 1.085) - r * 0.145 * drive, (0.98 - 1.12 * drive - lead) * r);
      paint = mix(c0, c1, smoothstep(0.28, 0.93, lead));
      if (drive < 0.015) return vec4(0.0);
    }
    if (grow < 0.025) return vec4(0.0);
    float dist = edge / frame;
    return vec4(inked(paint, dist * frame / p_radius), fillw(dist, p_radius / frame * 0.26));
  }`,
});
