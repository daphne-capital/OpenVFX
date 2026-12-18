import { defineShape } from '../core/define.ts';

/** A cast wheel with curved webs and a single painted balance weight. */
export const flywheel = defineShape({
  name: 'braking-flywheel',
  about: 'Swept cast spokes, recessed rim bolts and a bright index on the counterweight.',
  params: { spokes: 6, band: 0.19, web: 0.074 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float pitch = 6.2831853 / p_spokes;
  float bend = 0.26 * (r - 0.2);
  float phi = mod(a - bend + 0.5 * pitch, pitch) - 0.5 * pitch;
  float side = r * sin(phi);
  float inner = 0.92 - p_band;
  float shoulder = smoothstep(inner - 0.13, inner, r);
  float w = p_web * (1.24 - 0.65 * r + 0.56 * shoulder);
  float arm = max(abs(side) - w, r - inner - 0.02);
  float hoop = max(inner - r, r - 0.92);
  float d = min(min(hoop, arm), r - 0.236);
  vec3 web = mix(c1, c0, smoothstep(-0.48, -0.26, side / w));
  web = mix(web, c2, 0.68 * smoothstep(0.45, 0.74, side / w));
  float lane = (r - inner) / p_band;
  vec3 rim = mix(c1, c0, smoothstep(0.1, 0.17, lane));
  rim = mix(rim, c1, smoothstep(0.65, 0.71, lane));
  rim = mix(rim, c2, smoothstep(0.82, 0.88, lane));
  float mark = abs(a + 0.04) - 0.34 + 0.38 * (r - inner);
  rim = mix(rim, c2, fillw(max(mark, lane - 0.76), 0.1));
  float boltAngle = mod(a - 0.26 * (inner - 0.2) + 0.5 * pitch, pitch) - 0.5 * pitch;
  float bolt = length(vec2(r - inner - p_band * 0.41, boltAngle * r));
  rim = mix(rim, c1, fillw(bolt - p_band * 0.235, 0.06));
  rim = mix(rim, c2, fillw(bolt - p_band * 0.118, 0.03));
  vec3 col = mix(web, rim, smoothstep(inner - 0.008, inner + 0.008, r));
  col = mix(col, c1, fillw(r - 0.236, 0.2));
  col = mix(col, c2, fillw(r - 0.191, 0.2));
  return vec4(inked(col, d * 2.7), fillw(d, 0.14));
}`,
});

/** Local +x points out from the wheel; the pad curves around its edge. */
export const brakeShoe = defineShape({
  name: 'flywheel-brake-shoe',
  about: 'A chamfered brake shoe with a curved contact face and twin ribs.',
  params: { grip: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float y = abs(uv.y);
  float face = uv.x + 0.34 + 0.15 * y * y;
  float d = max(max(-face, uv.x - 0.48), max(y - p_grip, uv.x + y - p_grip - 0.21));
  vec3 col = mix(c0, c1, smoothstep(0.2, 0.24, face));
  col = mix(col, c2, fillw(max(abs(y - 0.46 * p_grip) - 0.078, 0.34 - face), 0.15));
  return vec4(inked(col, d), fillw(d, 0.4));
}`,
});
