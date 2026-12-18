import { defineShape } from '../core/index.ts';

export const stellarSurface = defineShape({
  name: 'stellar-surface',
  about: 'A granular photosphere, its ragged corona and twisting cool regions on a rotating sphere.',
  params: { layer: 0, phase: 0, seed: 0, count: 5, spread: 0.4, twist: 5, rays: 0.18, grain: 13 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.72;
    float r = length(q);
    float d = (r - 1.0) * 0.72;
    float a = p_phase;
    vec2 orbit = vec2(cos(a), sin(a));
    vec2 normal = q / max(0.001, r);
    vec2 shift = vec2(p_seed, 3.7);
    if (p_layer < 0.5) {
      float plume = fbm(normal * 6.0 + shift + orbit * 0.7);
      float jet = vnoise(normal * 28.0 + shift - orbit);
      float h = p_rays * (0.16 + plume * plume * 1.5 + jet * jet * 0.32);
      float edge = d - h;
      float hot = 1.0 - smoothstep(0.0, h, d);
      float cover = EDGE < 0.2 ? fillw(edge, 0.18) : hot * hot;
      return vec4(mix(c0, c1, hot * 0.8), cover * fillw(-d - 0.018, 0.1));
    }
    float z = sqrt(max(0.0, 1.0 - dot(q, q)));
    vec3 surface = vec3(q.x * orbit.x - z * orbit.y, q.y, q.x * orbit.y + z * orbit.x);
    // Keep granules round as the face turns through either projection's horizon.
    vec2 offset = shift + orbit * 0.4;
    float face = fbm(surface.xy * p_grain + offset);
    float side = fbm(surface.zy * p_grain - offset);
    float grain = mix(face, side, smoothstep(0.3, 0.82, abs(surface.x)));
    grain += 0.18 * (vnoise(surface.xz * p_grain * 1.7 + shift) - 0.5);
    if (p_layer < 1.5) {
      float heat = 0.55 * z + 0.95 * grain - 0.23;
      if (EDGE < 0.2) heat = floor(heat * 5.0) * 0.2;
      vec3 body = mix(c1, c0, smoothstep(0.03, 0.72, heat));
      body = mix(body, c2, smoothstep(0.65, 1.15, heat) * 0.75);
      return vec4(inked(body, d), fillw(d, 0.24));
    }
    float cloud = 0.0;
    for (int i = 0; i < 8; i++) {
      float f = float(i);
      if (f < p_count) {
        float longitude = f * 2.4 + p_seed;
        float latitude = 0.77 * sin(f * 3.8 + p_seed * 2.3);
        vec3 east = vec3(cos(longitude), 0.0, -sin(longitude));
        vec3 pole = vec3(sin(longitude), 0.0, cos(longitude));
        vec3 centre = cos(latitude) * pole + vec3(0.0, sin(latitude), 0.0);
        vec3 north = cross(centre, east);
        vec2 local = vec2(dot(surface, east), dot(surface, north)) / (p_spread * (0.87 + 0.13 * sin(f * 7.1 + a)));
        float dist = length(local);
        float turn = p_twist * exp(-dist * dist * 0.88) + a + f;
        vec2 arm = rot2(turn) * local;
        arm.y += 0.22 * sin(arm.x * 3.7 + f);
        float spotDistance = length(arm * vec2(0.77, 1.65)) + (grain - 0.5) * 0.48;
        cloud = max(cloud, (1.0 - smoothstep(0.14, 1.19, spotDistance)) * smoothstep(0.3, 0.65, dot(surface, centre)));
      }
    }
    float density = EDGE < 0.2 ? step(0.37, cloud) : smoothstep(0.03, 0.88, cloud);
    vec3 pigment = mix(c1, c0, smoothstep(0.08, 0.62, cloud));
    pigment = mix(pigment, c2, 0.34 * smoothstep(0.49, 0.81, grain));
    return vec4(pigment * (1.06 - 0.60 * cloud * cloud), density * fillw(d + 0.022, 0.1));
  }`,
});
