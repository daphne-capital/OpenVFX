// A curved ground scar cut by a sweeping beam, drawn as two shapes that share one arc distance:
// `scarChar` is the dark scorched trench with glowing rim fissures (drawn with glow 0 so the char darkens),
// and `scarMolten` is the white-hot molten core on top that cools from core through primary and accent, narrowing
// into the dark trench as each point along the arc ages.
import { defineShape } from '../core/define.ts';

const SCAR_PARAMS = {
  hw: 2.5,
  hh: 1.2,
  cy: -2.0,
  reach: 2.6,
  halfA: 0.75,
  width: 0.3,
  head: 1,
  age: 0.8,
  sweepDur: 0.8,
  scarTime: 1.5,
  maxEnd: 2.5,
  halo: 0.5,
};

const SCAR_GLSL = `
struct ScarArc {
  float dist;
  float sPos;
  float cool;
  float rough;
  float taper;
};
ScarArc scarArc(vec2 uv) {
  ScarArc r;
  vec2 q = vec2(uv.x * p_hw, uv.y * p_hh + p_cy);
  float ang = atan(q.x, -q.y);
  float span = max(2.0 * p_halfA, 0.001);
  float sRaw = (ang + p_halfA) / span;
  float sClamp = clamp(sRaw, 0.0, max(p_head, 0.0));
  float aClamp = -p_halfA + sClamp * span;
  vec2 pt = vec2(sin(aClamp), -cos(aClamp)) * p_reach;
  r.dist = length(q - pt);
  r.sPos = sClamp;
  float tCut = sClamp * p_sweepDur;
  float localAge = max(0.0, p_age - tCut);
  float life = max(0.12, min(p_scarTime, p_maxEnd - tCut));
  r.cool = clamp(localAge / life, 0.0, 1.0);
  float k1 = fract(PLAY * 13.7) * 9.0;
  float k2 = fract(PLAY * 29.3) * 9.0;
  float n1 = vnoise(vec2(sClamp * 15.0, k1));
  float n2 = vnoise(vec2(sClamp * 32.0 + 4.1, k2));
  r.rough = 0.76 + 0.32 * n1 + 0.14 * n2;
  r.taper = 0.55 + 0.45 * smoothstep(0.0, 0.07, sClamp);
  return r;
}`;

export const scarChar = defineShape({
  name: 'scar-char',
  about:
    'The cooled dark trench burned along a ground arc behind a sweeping beam: c0 dark bed, c1 secondary rim, c2 accent fissures. ' +
    'Each point shrinks shut at the end of its scar time so flat themes show no translucent ghost.',
  params: { ...SCAR_PARAMS },
  glsl: `${SCAR_GLSL}
vec4 shape(vec2 uv) {
  ScarArc r = scarArc(uv);
  float stay = 1.0 - smoothstep(0.66, 0.98, r.cool);
  float halfW = p_width * 0.62 * r.rough * r.taper * stay;
  float scale = max(p_hh, 0.4);
  float pxUnit = max(PIXEL * scale, 0.001);
  float alive = step(0.002, p_head) * step(r.cool, 0.985) * (EDGE > 0.2 ? 1.0 : step(0.65 * pxUnit, halfW));
  float dUv = (r.dist - halfW) / scale;
  float bodyA = fillw(dUv, 0.35) * alive;
  float rimBand = smoothstep(halfW * 0.42, halfW * 0.94, r.dist);
  float heatLeft = 1.0 - smoothstep(0.18, 0.84, r.cool);
  float k3 = fract(PLAY * 7.1) * 5.0;
  float fissure = smoothstep(0.42, 0.72, vnoise(vec2(r.sPos * 20.0, (r.dist / max(halfW, 0.01)) * 2.6 + k3)));
  vec3 col = mix(c0, c1, rimBand * (0.78 + 0.20 * heatLeft));
  col = mix(col, c2, fissure * heatLeft * 0.78);
  float softFade = EDGE > 0.2 ? (1.0 - smoothstep(0.74, 0.98, r.cool)) : 1.0;
  float inkD = dUv * max(1.0, 0.09 / max(halfW / scale, 0.005));
  return vec4(inked(col, inkD), bodyA * softFade);
}`,
});

export const scarMolten = defineShape({
  name: 'scar-molten',
  about:
    'The incandescent molten vein inside a sweeping beam ground scar: c0 white-hot core, c1 primary magma, c2 cooling accent edge. ' +
    'Cools and narrows to nothing ahead of scarChar so the dark scar remains after the glow fades.',
  params: { ...SCAR_PARAMS },
  glsl: `${SCAR_GLSL}
vec4 shape(vec2 uv) {
  ScarArc r = scarArc(uv);
  float heat = 1.0 - smoothstep(0.0, 0.74, r.cool);
  float moltenW = p_width * 0.44 * r.rough * r.taper * pow(max(heat, 0.0), 0.65);
  float coreW = moltenW * 0.48 * (1.0 - smoothstep(0.0, 0.44, r.cool));
  float scale = max(p_hh, 0.4);
  float pxUnit = max(PIXEL * scale, 0.001);
  float alive = step(0.002, p_head) * step(r.cool, 0.74) * (EDGE > 0.2 ? 1.0 : step(0.65 * pxUnit, moltenW));
  float mBody = fillw((r.dist - moltenW) / scale, 0.3) * alive;
  float mCore = fillw((r.dist - coreW) / scale, 0.25) * alive;
  float glowR = p_halo * (0.45 + 0.55 * heat);
  float haloA = EDGE * 0.64 * heat * halo(max(r.dist - moltenW, 0.0), max(glowR, 0.05)) * step(0.002, p_head);
  float shimmer = 0.86 + 0.14 * sin(r.sPos * 30.0 - p_age * 14.0);
  vec3 veinCol = mix(c2, c1, smoothstep(0.14, 0.64, heat) * shimmer);
  vec3 hotCol = mix(veinCol, c0, clamp(mCore / max(mBody, 0.001), 0.0, 1.0));
  float a = EDGE > 0.2 ? max(mBody, haloA) : mBody;
  vec3 rgb = EDGE > 0.2 ? mix(veinCol, hotCol, clamp(mBody / max(a, 0.001), 0.0, 1.0)) : hotCol;
  return vec4(rgb, a);
}`,
});
