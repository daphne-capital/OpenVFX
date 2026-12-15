// Shapes for the hotel keycard unlock effect: a wall-mounted electronic card reader escutcheon with an
// indicator LED lamp and swipe slot, plus a rounded plastic keycard with magnetic stripe and edge glint.
import { defineShape } from '../core/define.ts';

/** Hotel door card reader plate: c0 brushed reader housing, c1 bezel trim & sensor emblem, c2 accepted LED & scan flash. */
export const keycardReader = defineShape({
  name: 'keycard-reader',
  about: 'A vertical hotel keycard reader plate with a recessed card slot, sensor emblem and an indicator LED that flashes on unlock.',
  params: {
    /** Reader half-width in uv units (leave >=0.24 margin for halos). */
    halfW: 0.44,
    /** Reader half-height in uv units. */
    halfH: 0.68,
    /** Accepted LED flash pulse 0 (idle) .. 1 (bright unlock flash). */
    accepted: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_halfW, p_halfH);
  float corner = 0.09;
  vec2 q = abs(uv) - (b - vec2(corner));
  float dPlate = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  // Inner metallic sensor panel inset.
  vec2 ib = b - vec2(0.08, 0.09);
  vec2 iq = abs(uv) - (ib - vec2(0.05));
  float dInset = length(max(iq, 0.0)) + min(max(iq.x, iq.y), 0.0) - 0.05;
  float dBezel = abs(dInset) - max(0.022, 0.7 * PIXEL);

  // Dark vertical swipe-slot channel along the right edge of the reader.
  vec2 slotP = abs(uv - vec2(b.x * 0.56, -0.02)) - vec2(0.065, b.y * 0.68);
  float dSlot = length(max(slotP, 0.0)) + min(max(slotP.x, slotP.y), 0.0);

  // Indicator status LED lamp near the top-left of the reader face.
  vec2 ledPos = vec2(-b.x * 0.14, b.y * 0.48);
  float dLed = length(uv - ledPos) - 0.095;

  // Concentric contactless RFID wave arcs on the lower-left sensor pad.
  vec2 rfidC = uv - vec2(-b.x * 0.16, -b.y * 0.14);
  float rfidR = length(rfidC);
  float dArc1 = max(abs(rfidR - 0.12) - max(0.018, 0.65 * PIXEL), -rfidC.x + 0.01);
  float dArc2 = max(abs(rfidR - 0.22) - max(0.018, 0.65 * PIXEL), -rfidC.x + 0.01);
  float dRfid = min(dArc1, dArc2);

  float acc = clamp(p_accepted, 0.0, 1.0);
  float lamp = 0.82 + 0.24 * smoothstep(-b.y, b.y, uv.y - uv.x * 0.45);

  // Colour painting: rich c0 brushed housing, c1 bezel & RFID sensor arcs, hot c2 LED flash & unlock wash.
  vec3 col = c0 * lamp;
  float onSlot = fillw(dSlot, 0.08);
  float onBezel = fillw(dBezel, 0.045);
  float onRfid = fillw(dRfid, 0.045);
  float onLed = fillw(dLed, 0.12);

  col = mix(col, c0 * 0.48, onSlot * 0.78);
  col = mix(col, c1, clamp(max(onBezel * 0.75, onRfid * (0.65 + 0.35 * acc)), 0.0, 1.0));
  // Accepted LED illuminates brightly and spills a warm reflection across the upper panel.
  float ledSpill = (1.0 - S) * acc * 0.42 * halo(max(dLed, 0.0), 0.34);
  col = mix(col, mix(c1, c2, 0.45 + 0.55 * acc), clamp(max(onLed, ledSpill), 0.0, 1.0));

  float bodyA = fill(dPlate);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * (0.28 + 0.35 * acc) * halo(max(dPlate, 0.0), 0.14);
  float edgeMask = 1.0 - smoothstep(0.88, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 outCol = mix(mix(c0, c1, 0.5), inked(col, dPlate), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});

/** Rounded plastic hotel keycard: c0 card face, c1 magnetic stripe & shadow, c2 sliding edge glint & arrow chip. */
export const keycard = defineShape({
  name: 'keycard',
  about: 'A rounded plastic hotel keycard with a magnetic stripe band, directional swipe chevron and bright edge glint.',
  params: {
    /** Card half-width in uv units. */
    halfW: 0.64,
    /** Card half-height in uv units. */
    halfH: 0.42,
    /** Position of the sliding specular glint across the card face (-1..1). */
    glint: 0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_halfW, p_halfH);
  float corner = 0.085;
  vec2 q = abs(uv) - (b - vec2(corner));
  float dCard = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  // Classic horizontal magnetic stripe along the lower third of the plastic card.
  float stripeY = -b.y * 0.38;
  float dStripe = abs(uv.y - stripeY) - b.y * 0.2;

  // Directional gold/core contact chip rectangle on the left side.
  vec2 chipP = abs(uv - vec2(-b.x * 0.42, b.y * 0.22)) - vec2(b.x * 0.16, b.y * 0.18);
  float dChip = length(max(chipP, 0.0)) + min(max(chipP.x, chipP.y), 0.0) - 0.02;

  // Crisp bright leading edge highlight along the card's top/right stroke rim.
  float dEdge = abs(dCard + 0.03) - max(0.025, 0.7 * PIXEL);

  // Sliding diagonal sheen across the glossy plastic card surface.
  float diag = uv.x * 0.75 + uv.y * 0.65 - p_glint * 0.85;
  float sheen = 1.0 - smoothstep(0.02, 0.22, abs(diag));

  float onStripe = fillw(dStripe, 0.08);
  float onChip = fillw(dChip, 0.06);
  float onEdge = fillw(dEdge, 0.045);

  // Colour painting: bright c0 plastic card body, bold c1 magnetic stripe, crisp c2 chip & specular edge glint.
  vec3 col = c0 * (0.9 + 0.16 * smoothstep(-b.y, b.y, uv.y));
  col = mix(col, c1 * 0.88, onStripe * 0.92);
  col = mix(col, c2, clamp(onChip * 0.85, 0.0, 1.0));
  col = mix(col, c2, clamp(sheen * (0.48 - 0.18 * S) + onEdge * 0.45, 0.0, 0.88));

  float bodyA = fill(dCard);
  float haloA = (1.0 - S) * smoothstep(0.15, 0.3, EDGE) * 0.36 * halo(max(dCard, 0.0), 0.14);
  float edgeMask = 1.0 - smoothstep(0.88, 0.995, max(abs(uv.x), abs(uv.y)));
  float a = max(bodyA, haloA * edgeMask);
  vec3 outCol = mix(c0, inked(col, dCard), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, clamp(a, 0.0, 1.0));
}`,
});
