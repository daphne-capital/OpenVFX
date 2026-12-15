// Floor shadow doorway shapes for stealth teleports: an undulating pool of darkness and its faint spectral rim.
// Both shapes share the same organic edge wave so the rim hugs the pool cleanly across every theme.
import { defineShape } from '../core/define.ts';

const POOL_EDGE_GLSL = `
float poolEdge(float ang) {
  return p_radius + p_ripple * (
    0.6 * sin(ang * 3.0 + p_phase + U * 4.0 * p_turn)
    + 0.4 * cos(ang * 5.0 - p_phase * 1.7 - U * 5.0 * p_turn)
  );
}`;

export const shadowPool = defineShape({
  name: 'teleport-shadow-step-shadow-pool',
  about:
    'An undulating floor pool of darkness: deep c0 abyssal core with dark churning c1 shadow bands and subtle c2 rim wisps. ' +
    'Draw on space ground with glow 0 and shrink its size to close cleanly on flat themes.',
  params: {
    /** Mean radius inside the quad half-size; kept well inside 1 so edge undulations never clip. */
    radius: 0.68,
    /** Organic wave amplitude around the pool edge, in uv units. */
    ripple: 0.06,
    /** Strength of the internal spiral ripples. */
    swirl: 2.4,
    /** Per-play angle offset in radians. */
    phase: 0,
    /** +1 pulls inward (sinking), -1 swells outward (emerging). */
    turn: 1,
    /** 0 keeps the well obsidian-dark (default shadow); 1 raises colour weight when the game recolours the pool. */
    tint: 0,
  },
  glsl: `${POOL_EDGE_GLSL}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float edge = poolEdge(ang);
  float d = r - edge;
  float rn = clamp(r / max(edge, 0.01), 0.0, 1.0);
  float wave = 0.5 + 0.5 * sin(ang * 3.0 + p_swirl * log(max(rn, 0.04)) * p_turn - U * 6.2831853 * p_turn + p_phase);
  float n = fbm(rot2(U * 2.4 * p_turn + p_phase) * uv * 3.2 + 2.3);
  // Abyssal dark pit in the centre, rising into churning shadow ripples and subtle coloured rim-side wisps.
  float coreMul = mix(0.22, 0.28, p_tint);
  float bodyMul = mix(0.56, 0.84, p_tint);
  vec3 well = c0 * coreMul;
  vec3 churn = mix(c0 * bodyMul, c1 * (0.44 + 0.34 * n), smoothstep(0.24, 0.92, rn) * (0.48 + 0.32 * p_tint));
  vec3 col = mix(well, churn, smoothstep(0.2, 0.9, rn));
  float band = fill((0.66 - wave) * 0.35) * smoothstep(0.34, 0.88, rn);
  col = mix(col, c1 * mix(0.62, 0.88, p_tint), band * 0.42);
  col = mix(col, c2 * mix(0.72, 0.96, p_tint), smoothstep(0.64, 0.98, rn) * (0.38 + 0.62 * wave) * mix(0.46, 0.66, p_tint));
  return vec4(inked(col, d), fill(d));
}`,
});

export const shadowRim = defineShape({
  name: 'shadow-rim',
  about:
    'A faint undulating rim hugging shadowPool: c0 and c1 weave around the pool edge with a restrained halo on soft themes ' +
    'and a clean pixel-safe solid stroke on flat themes.',
  params: {
    radius: 0.68,
    ripple: 0.06,
    width: 0.07,
    phase: 0,
    turn: 1,
    bloom: 0.35,
  },
  glsl: `${POOL_EDGE_GLSL}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float edge = poolEdge(ang);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = p_width * 0.5;
  float dr = r - edge;
  float dBand = abs(dr) - hw;
  float inkD = dBand * max(1.0, 0.12 / max(hw, 0.0001));
  float solidA = stroke(dr, max(hw, 0.75 * PIXEL)) * step(0.75 * px, hw);
  float softA = max(fill(dBand), EDGE * p_bloom * 0.42 * halo(max(dBand, 0.0), p_width * 1.3 + 0.03) * (1.0 - smoothstep(0.84, 0.98, r)));
  float cov = mix(solidA, softA, step(0.2, EDGE));
  float blendW = 0.5 + 0.5 * sin(ang * 2.0 + p_phase - U * 5.0 * p_turn);
  vec3 col = mix(c0, c1, blendW);
  return vec4(inked(col, inkD), cov);
}`,
});
