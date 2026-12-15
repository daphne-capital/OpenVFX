// Heraldic heater-shield badge shape for status.shield-icon: bright rim, bevelled face, diagonal shine and centre crack split.
import { defineShape } from '../core/define.ts';

/**
 * A crisp heraldic shield badge centred in its quad (`uv` in -1..1).
 * - `rim`: bright metallic border framing the shield.
 * - `emblem`: 0 smooth bevelled face, 1 vertical heraldic ridge, 2 bold centre cross.
 * - `shinePos` / `shineAmp`: diagonal gleam sweeping across the face every 2 s.
 * - `side`: 0 whole badge, -1 left cracked half, +1 right cracked half (along a jagged centre seam so the two halves
 *   can physically split and tumble apart on stop).
 */
export const shieldBadge = defineShape({
  name: 'shield-badge',
  about: 'A heraldic shield badge with a bright rim, optional emblem, sweeping diagonal shine and jagged centre split.',
  params: {
    scale: 0.84,
    open: 0,
    rim: 0.11,
    emblem: 1,
    shinePos: -1.6,
    shineAmp: 1,
    side: 0,
    crack: 0,
    flash: 0,
    bloom: 1,
    flat: 0,
    crackSeed: 0,
  },
  glsl: `float sdShield(vec2 p) {
  vec2 a = vec2(abs(p.x), p.y);
  // Straight upper sides tangent-continuous into sweeping circular ogive cheeks meeting at a crisp bottom point.
  vec2 q = vec2(a.x + 0.46, min(a.y - 0.22, 0.0));
  float dSide = length(q) - 1.04;
  // Gently arched heraldic crown along the top edge.
  float dTop = (a.y - (0.64 - 0.18 * a.x * a.x)) * 0.94;
  float k = 0.055;
  float h = max(k - abs(dSide - dTop), 0.0) / k;
  return max(dSide, dTop) + h * h * k * 0.25;
}

float crackX(float y, float seed) {
  float s = y * 4.2 + 0.35 + seed * 1.4;
  float tri = abs(fract(s * 0.5) * 2.0 - 1.0) - 0.5;
  return tri * 0.12;
}

vec4 shape(vec2 uv) {
  // One spring at the start of the whole badge. Cracked halves skip the opening.
  float t = p_open > 0.0 ? clamp(T / max(0.001, p_open), 0.0, 1.0) - 1.0 : 0.0;
  float scale = p_scale * (1.0 + 0.8 * t * t * (2.70158 * t + 1.70158));
  vec2 p = uv / max(scale, 0.1);
  float dFull = sdShield(p);
  float cx = crackX(p.y, p_crackSeed);
  float d = dFull;
  float onSeam = 0.0;

  if (p_side < -0.5) {
    float dCut = p.x - cx;
    d = max(dFull, dCut);
    onSeam = 1.0 - smoothstep(0.0, 0.06, abs(dCut));
  } else if (p_side > 0.5) {
    float dCut = cx - p.x;
    d = max(dFull, dCut);
    onSeam = 1.0 - smoothstep(0.0, 0.06, abs(dCut));
  }

  float dUv = d * scale;
  // Crisp metallic badge edge even in soft neon themes, framed by the soft outer halo.
  float body = fillw(dUv, 0.42);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = p_flat > 0.5 ? 0.0 : EDGE * 0.48 * p_bloom * halo(max(dUv, 0.0), 0.16) * edgeFade;
  float cov = max(body, haloA);
  if (cov <= 0.001) return vec4(0.0);

  // Bright metallic rim along the outer border (not on the fresh inner crack cut).
  float rimW = max(p_rim, 0.03);
  float isRim = smoothstep(-rimW - 0.03, -rimW + 0.015, dFull);
  // Classic heraldic two-tone bevel across the recessed face (left half vivid c0, right/lower half rich secondary c1).
  float bevel = smoothstep(-0.06, 0.06, p.x);
  float vertShade = smoothstep(-0.65, 0.55, p.y);
  vec3 faceCol = mix(c1, c0, 0.16 + 0.26 * vertShade + 0.48 * (1.0 - bevel));

  // Optional embossed emblem inside the face: 1 = vertical ridge, 2 = heraldic cross.
  float innerMask = 1.0 - smoothstep(-rimW - 0.04, -rimW, dFull);
  float emb = 0.0;
  if (p_emblem > 0.5 && p_emblem < 1.5) {
    float ridge = 1.0 - smoothstep(0.015, 0.065, abs(p.x));
    emb = ridge * innerMask * 0.55;
  } else if (p_emblem >= 1.5) {
    float barV = max(abs(p.x) - 0.075, abs(p.y + 0.02) - 0.40);
    float barH = max(abs(p.y - 0.12) - 0.075, abs(p.x) - 0.32);
    float dCross = min(barV, barH);
    emb = (1.0 - smoothstep(-0.02, 0.02, dCross)) * innerMask * 0.85;
  }

  // Sweeping diagonal shine band across the face every 2 s.
  float diag = (p.x * 0.78 - p.y * 0.62) - p_shinePos;
  float bandW = 0.14 + 0.06 * clamp(p_shineAmp, 0.0, 2.0);
  float shine = (1.0 - smoothstep(0.0, bandW, abs(diag))) * clamp(p_shineAmp, 0.0, 2.0) * 0.85;
  // Secondary thin specular streak trailing slightly behind the main shine.
  float shine2 = (1.0 - smoothstep(0.0, bandW * 0.45, abs(diag + bandW * 1.45))) * clamp(p_shineAmp, 0.0, 2.0) * 0.45;

  // Rim gets bright c0->c2 sheen; face gets emblem + diagonal shine.
  vec3 rimCol = mix(c0, c2, 0.58 + 0.3 * vertShade);
  vec3 col = mix(faceCol, rimCol, isRim);
  col = mix(col, c2, clamp(emb * 0.62, 0.0, 0.75));
  col = mix(col, c2, clamp(shine + shine2, 0.0, 0.92));

  // Glowing jagged crack down the centre on stop.
  float crackLine = (1.0 - smoothstep(0.01, 0.045 + 0.03 * p_crack, abs(p.x - cx))) * p_crack;
  col = mix(col, c2, clamp(crackLine + onSeam * p_crack * 0.75 + p_flash * 0.85, 0.0, 1.0));

  if (p_flat > 0.5) {
    return vec4(inked(col, dUv), body);
  }
  vec3 outRgb = mix(c0, col, clamp(body / max(cov, 0.001), 0.0, 1.0));
  return vec4(outRgb, cov);
}`,
});
