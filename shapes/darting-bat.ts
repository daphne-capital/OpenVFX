import { defineShape } from '../core/index.ts';

// Mirror one membrane about the spine. A bent wrist leads the flexible tips
// through the stroke; each trailing scallop stretches between two fingers.
export const dartingBat = defineShape({
  name: 'darting-bat',
  about: 'A banking bat with pricked ears and three scallops in each beating wing.',
  params: { phase: 0, beats: 5, stroke: 1, rim: 0.06, shade: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float beat = p_phase + T * p_beats * 6.283185 + PLAY * 6.283185;
  float lift = sin(beat) * p_stroke;
  float tip = sin(beat - 0.85) * p_stroke;
  float x = abs(uv.x) / (1.0 - 0.19 * abs(tip));
  float h = uv.y - 0.034 * lift;
  float wrist = min(x / 0.44, 1.0);
  float finger = clamp((x - 0.44) / 0.48, 0.0, 1.0);
  float bend = 0.22 * wrist * lift + 0.32 * finger * tip;
  float top = 0.044 + 0.29 * wrist - 0.055 * sin(wrist * 3.141593)
            - 0.25 * finger * finger + bend;
  float a = clamp((x - 0.06) / 0.26, 0.0, 1.0);
  float b = clamp((x - 0.32) / 0.30, 0.0, 1.0);
  float c = clamp((x - 0.62) / 0.30, 0.0, 1.0);
  float bottom = -0.27 + 0.085 * a + 0.075 * b + 0.194 * c + bend
               + 0.39 * a * (1.0 - a) + 0.50 * b * (1.0 - b) + 0.37 * c * (1.0 - c);
  float wing = max(max(h - top, bottom - h), x - 0.92);
  float body = length(vec2(x, (h + 0.035) * 0.56)) - 0.119;
  float ear = max(abs(x - 0.078 - 0.23 * (h - 0.12)) - 0.32 * (0.282 - h), 0.054 - h);
  float tail = max(x - 0.52 * (h + 0.36), h + 0.095);
  float d = min(min(wing, body), min(ear, tail));
  float edge = 1.0 - smoothstep(0.0, p_rim, -d - 0.026);
  float crest = smoothstep(-0.17, 0.24, h - bend);
  vec3 pigment = mix(c0, c1, 0.46 * crest);
  vec3 col = mix(pigment * p_shade, mix(c1, c2, crest), edge * 0.92);
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});
