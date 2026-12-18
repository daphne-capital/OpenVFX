import { defineShape } from '../core/index.ts';

// Sample a twisting strip in its own rotating frame. The sign of the projected
// cross section selects the face; a little rolled thickness connects the folds.
export const floatingFabric = defineShape({
  name: 'floating-fabric',
  about: 'A free strip of silk with a reverse face, woven borders and cut fringe.',
  params: { span: 0.8, breadth: 0.15, bow: 0.15, phase: 0, twists: 1, trim: 0.18, fringe: 0.08, part: 0, floatY: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = p_phase + PLAY * 6.283185;
  float x = uv.x / p_span;
  float anchor = sign(x) * (min(abs(x), 0.93) + 0.07 * (1.0 - exp(-max(abs(x) - 0.93, 0.0) / 0.07)));
  float wave = 3.65 * anchor - phase;
  float bend = p_bow * (sin(wave) + 0.26 * sin(2.0 * wave + 0.8));
  float roll = anchor * p_twists * 3.141593 - phase * 0.8 + 0.35 * sin(wave);
  float face = cos(roll);
  float halfBand = p_breadth * (0.22 + 0.78 * abs(face));
  float dy = uv.y - bend - p_floatY;
  float across = dy / max(halfBand, 0.001);
  float edge = abs(dy) - halfBand;
  float endCut = (abs(x) - 1.0) * p_span + 0.025 * across * sign(x);
  float body = max(edge, endCut);
  float facing = smoothstep(-0.18, 0.18, face);
  float sheen = pow(max(0.0, cos(roll * 2.0 + 0.6 + across * 0.48)), 4.0);
  vec3 satin = mix(c1, c0, facing);
  satin = mix(satin, c2, 0.05 + 0.17 * sheen) * (0.66 + 0.28 * abs(face) + 0.16 * sheen);
  if (p_part < 0.5) return vec4(inked(satin, body * 2.3), fillw(body, 0.14));
  if (p_part < 1.5) {
    float piping = abs(abs(dy) - halfBand * (0.88 - 0.5 * p_trim)) - halfBand * 0.5 * p_trim;
    float cuff = abs(endCut + 0.065) - 0.018;
    float seam = max(min(piping, cuff), body + 0.006);
    return vec4(mix(c0, c1, 0.3 * sheen), fillw(seam, 0.04));
  }
  float count = PIXEL > 0.0 ? 1.6 : 3.5;
  float thread = across * count + 0.12 * sin(endCut * 24.0 + phase);
  float loose = p_fringe * (0.78 + 0.22 * sin(floor(thread + 0.5) * 4.0 + anchor));
  float strands = (abs(fract(thread + 0.5) - 0.5) - 0.35) * halfBand / count;
  strands = min(strands, endCut - 0.28 * p_fringe);
  float tassel = max(max(strands, edge), max(-endCut - 0.008, endCut - loose));
  return vec4(mix(c0, c1, facing), fillw(tassel, 0.025));
}`,
});
