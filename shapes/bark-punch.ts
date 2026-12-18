import { defineShape } from '../core/define.ts';

// The shell and the exposed cut share a silhouette. A little elastic recovery
// after contact leaves a scalloped bite in the wood rather than a round hole.
export const bruisedBark = defineShape({
  name: 'bruised-bark',
  about: 'A furrowed strip of trunk with a crushed edge and torn inner fibres.',
  params: { depth: 0, span: 0.34, grain: 7, phase: 0, cut: 0, trim: 0, grooves: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float x = uv.x;
    float seed = p_phase;
    float ripple = vnoise(vec2(y * 6.0, seed)) - 0.5;
    float tooth = vnoise(vec2(y * 32.0, seed + 3.0)) - 0.5;
    float rise = abs(y / p_span);
    float bevel = 1.0 - smoothstep(0.48, 1.15, rise + tooth * 0.18);
    float push = p_depth * bevel * (1.0 - 0.12 * rise + 0.12 * tooth);
    float side = -0.095 + 0.083 * ripple + 0.036 * tooth;
    float lip = side + push;
    float dent = x - lip;
    float h = abs(y) + 0.075 * (vnoise(vec2(x * 13.0, seed)) - 0.5);
    float crop = h - 0.91 + p_trim;
    if (p_cut > 0.5) {
      float reach = p_depth * (1.0 - smoothstep(0.62, 1.34, rise));
      float rib = fract(y * 18.0 + seed + x * 1.7);
      float jag = 1.0 - abs(rib * 2.0 - 1.0);
      float rim = reach * (0.48 + 0.52 * jag * jag + 0.21 * tooth);
      float seam = max(-dent - 0.045 * reach, dent - rim);
      float crack = abs(y - 0.048 - 0.23 * dent - 0.038 * sin(28.0 * dent)) - 0.017 + 0.027 * dent;
      float fork = abs(y + 0.11 + 0.42 * dent + 0.027 * sin(36.0 * dent)) - 0.018 + 0.034 * dent;
      float split = max(min(crack, fork), max(-dent, dent - p_depth * 1.34));
      float d = max(max(min(seam, split), crop), abs(y) - p_span * 1.3);
      vec3 torn = mix(c0, c1, smoothstep(0.18, 0.25, dent / max(reach, 0.01)));
      torn *= 0.69 + 0.31 * jag;
      torn = mix(torn, c2 * 0.27, max(fillw(split, 0.035), smoothstep(0.66, 0.91, dent / max(rim, 0.008))));
      return vec4(inked(torn, d * 2.8), fillw(d, 0.1));
    }
    float farSide = 0.81 + ripple * 0.09 + 0.02 * tooth;
    float d = max(max(-dent, x - farSide), crop);
    // A knot parts the grain above the blow. Furrows bunch at the broken edge.
    vec2 knot = (uv - vec2(0.46, 0.49)) * vec2(1.0, 0.65);
    float eye = length(knot);
    float bowed = x - push * (1.0 - smoothstep(0.08, 0.83, x)) * 0.84;
    bowed -= 0.105 * (1.0 - smoothstep(0.04, 0.23, eye)) * sign(knot.x);
    float track = bowed * p_grain + seed + 0.31 * ripple;
    track += 0.68 * (vnoise(vec2(bowed * 7.0 + seed, y * 3.5)) - 0.5);
    float f = fract(track);
    float flake = vnoise(vec2(floor(track) * 2.0, y * 5.0 + seed));
    if (p_grooves > 0.5) {
      float channel = (abs(fract(track + 0.56) - 0.5) - 0.105 - 0.12 * flake) / p_grain;
      float edge = max(max(d + 0.027, channel), 0.1 - eye);
      vec3 shade = c0 * (0.46 + 0.37 * flake) * (1.0 - 0.48 * smoothstep(0.4, 0.83, x));
      return vec4(inked(shade, edge * 8.0), fillw(edge, 0.035));
    }
    float ridge = smoothstep(0.08, 0.22, f) * (1.0 - smoothstep(0.46, 1.0, f));
    vec3 bark = mix(c1 * 0.36, c0 * 0.78, ridge * (0.57 + 0.42 * flake));
    float glint = (1.0 - smoothstep(0.028, 0.11, abs(f - 0.22))) * smoothstep(0.29, 0.63, flake);
    bark = mix(bark, c2, glint * 0.8);
    bark = mix(bark, mix(c1 * 0.23, c0, smoothstep(0.025, 0.063, eye)), 1.0 - smoothstep(0.075, 0.095, eye));
    bark *= (1.0 - 0.56 * smoothstep(0.47, 0.83, x)) * (1.0 - 0.35 * bevel * smoothstep(0.0, 0.22, p_depth));
    return vec4(inked(bark, d), fillw(d, 0.17));
  }`,
});

export const wrappedFist = defineShape({
  name: 'wrapped-fist',
  about: 'A cuffed fist in profile, with curled fingers and a folded thumb.',
  params: { clench: 0 },
  glsl: `float padded(vec2 q, vec2 b, float radius) {
    vec2 a = abs(q) - b + radius;
    return length(max(a, vec2(0.0))) + min(max(a.x, a.y), 0.0) - radius;
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0 + 0.09 * p_clench, 1.0 - 0.08 * p_clench);
    float cuff = padded(q + vec2(0.64, 0.01), vec2(0.26, 0.43), 0.07);
    float palm = padded(q - vec2(0.09, 0.045), vec2(0.59, 0.525), 0.23);
    float fingers = 1.0;
    for (int i = 0; i < 4; i++) {
      float j = float(i);
      vec2 knuckle = q - vec2(0.54 - 0.065 * abs(j - 1.0) - 0.02 * j, 0.42 - j * 0.27);
      fingers = min(fingers, padded(knuckle, vec2(0.30, 0.147), 0.117));
    }
    vec2 thumbUV = q - vec2(0.06, -0.24);
    thumbUV.y -= 0.25 * thumbUV.x;
    float thumb = padded(thumbUV, vec2(0.42, 0.215), 0.17);
    float d = min(min(cuff, palm), min(fingers, thumb));
    vec3 cloth = mix(c1, c2, 1.0 - smoothstep(0.025, 0.049, abs(q.x + 0.74)));
    vec3 hand = mix(c1, c0, smoothstep(-0.41, 0.15, q.y));
    hand = mix(hand, c2, 0.7 * smoothstep(0.36, 0.57, q.y));
    hand = mix(hand, c1 * 0.38, fillw(fingers - 0.027, 0.13));
    hand = mix(hand, mix(c0, c2, smoothstep(0.60, 0.84, q.x)), fillw(fingers + 0.014, 0.09));
    hand = mix(hand, c1 * 0.3, fillw(thumb - 0.035, 0.1));
    hand = mix(hand, mix(c0, c2, smoothstep(0.01, 0.19, thumbUV.y)), fillw(thumb, 0.1));
    vec3 rgb = mix(hand, cloth, fillw(cuff, 0.19));
    return vec4(inked(rgb, d), fillw(d, 0.18));
  }`,
});
