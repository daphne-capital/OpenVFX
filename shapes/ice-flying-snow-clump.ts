import { defineShape } from '../core/define.ts';

// Rotate the packed lobes and their grains under a fixed light, not the light itself.
export const packedSnow = defineShape({
  name: 'flying-packed-snow',
  about: 'A knobbly handful of snow with a lit crust, compacted seams and loose grains.',
  params: { turn: 0, roughness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(cs*uv.x - sn*uv.y, sn*uv.x + cs*uv.y);
  vec2 grain = q + vec2(PLAY * 6.0, SEED * 4.0);
  float lumps = vnoise(grain * 4.5) - 0.5;
  float grit = vnoise(grain * 19.0) - 0.5;
  float d = length(q * vec2(0.99, 1.04)) - 0.723;
  d = min(d, length(q - vec2(0.46, 0.18)) - 0.32);
  d = min(d, length(q - vec2(-0.13, 0.46)) - 0.34);
  d = min(d, length(q + vec2(0.47, 0.17)) - 0.31);
  d = min(d, length(q - vec2(0.16,-0.46)) - 0.28);
  d = min(d, length(q - vec2(0.52,-0.32)) - 0.22);
  d += p_roughness * (0.14*lumps + 0.055*grit);
  float h = dot(uv, vec2(-0.44, 0.79)) - dot(uv,uv)*0.52;
  h += (0.38*lumps + 0.15*grit)*p_roughness;
  float softness = 0.03 + EDGE*0.17;
  vec3 snow = mix(c2, c1, smoothstep(-0.52-softness, -0.52+softness, h));
  snow = mix(snow, c0, smoothstep(-0.16-softness, -0.16+softness, h));
  float pits = smoothstep(0.25, 0.38, grit) * smoothstep(-0.02, 0.15, -d);
  snow = mix(snow, mix(c0,c1,step(-0.16,h)), pits*0.86);
  return vec4(inked(snow,d), fillw(d,0.36));
}`,
});
