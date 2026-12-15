// Floor aura shapes for radiating pulse rings: a standing area-of-effect boundary disc and a traveling wave ring.
import { defineShape } from '../core/define.ts';

/**
 * Standing floor disc marking an aura's reach: outer boundary ring (c0), surge highlight and foot ring (c1),
 * and radial perimeter ticks (c2). In soft themes a faint floor pool fills the radius; in flat themes (solidMode > 0.5)
 * everything draws crisp and opaque with no translucent ghosting or pixel dither.
 */
export const pulseField = defineShape({
  name: 'pulse-field',
  about: 'A floor area-of-effect boundary disc with radial perimeter ticks and a subtle wave-arrival surge.',
  params: {
    radius: 0.82,
    width: 0.055,
    fill: 0.18,
    ticks: 8,
    tickLen: 0.15,
    tickW: 0.04,
    surge: 0,
    solidMode: 0,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float hw = p_width * 0.5;
  float rDiff = r - p_radius;
  float dRim = abs(rDiff) - hw;

  float tickCount = max(p_ticks, 1.0);
  float cell = 6.2831853 / tickCount;
  float ang = atan(uv.y, uv.x);
  float idx = floor(ang / cell + 0.5);
  float ca = idx * cell;
  float cs = cos(ca);
  float sn = sin(ca);
  float lx = uv.x * cs + uv.y * sn;
  float ly = -uv.x * sn + uv.y * cs;
  float tLen = p_tickLen * (1.0 + 0.22 * p_surge);
  float tHalf = tLen * 0.5;
  float tMid = p_radius - tHalf * 0.45;
  float tHalfW = max(p_tickW * 0.5 * (1.0 + 0.2 * p_surge), 0.75 * PIXEL);
  vec2 q = vec2(abs(lx - tMid) - tHalf, abs(ly) - tHalfW);
  float dTick = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float hasTicks = step(0.5, p_ticks) * step(0.012, tLen) * step(0.008, p_tickW);

  if (p_solidMode > 0.5) {
    float rimOn = step(0.012, p_width) * step(0.05, p_radius);
    float rimA = stroke(rDiff, max(hw, 0.75 * PIXEL)) * rimOn;
    float tickA = fillw(dTick, max(tLen, 0.05)) * hasTicks * step(0.05, p_radius);
    float footR = p_radius * 0.21;
    float footW = max(hw * 0.7, 0.75 * PIXEL);
    float footA = stroke(r - footR, footW) * rimOn * step(0.05, footR);

    float cov = max(max(rimA, tickA), footA);
    float inkRim = dRim * max(1.0, 0.12 / max(hw, 1e-4));
    vec3 rimCol = inked(mix(c0, c1, clamp(p_surge * 0.65, 0.0, 1.0)), inkRim);
    vec3 col = rimCol;
    col = mix(col, c1, clamp(footA * (1.0 - rimA), 0.0, 1.0));
    col = mix(col, c2, clamp(tickA, 0.0, 1.0));
    return vec4(col, cov);
  }

  float rimA = fill(dRim) * step(0.001, hw) * step(0.02, p_radius);
  float tickA = fillw(dTick, max(tLen, 0.04)) * hasTicks * step(0.02, p_radius);
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float haloRim = EDGE * p_bloom * 0.48 * halo(max(dRim, 0.0), p_width * 1.45 + 0.035) * edgeFade * step(0.001, hw);
  float haloTick = EDGE * p_bloom * 0.42 * halo(max(dTick, 0.0), p_tickW * 1.5 + 0.02) * hasTicks * edgeFade;
  float riseR = smoothstep(0.0, max(p_radius, 0.001), r);
  float pool = p_fill * fill(r - p_radius) * (0.22 + 0.78 * riseR * riseR) * (1.0 + 0.35 * p_surge) * step(0.02, p_radius);
  float solidA = max(rimA, tickA);
  float cov = max(max(solidA, pool), max(haloRim, haloTick));

  float hot = EDGE * (1.0 - clamp(abs(rDiff) / max(hw, 0.001), 0.0, 1.0));
  vec3 rimCol = inked(mix(c0, c1, clamp(hot * 0.6 + p_surge * 0.45, 0.0, 1.0)), dRim);
  vec3 col = mix(c0, c1, clamp(p_surge * 0.35, 0.0, 1.0));
  col = mix(col, rimCol, clamp(rimA / max(cov, 1e-4), 0.0, 1.0));
  col = mix(col, c2, clamp(max(tickA, haloTick * 0.9) / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});

/**
 * Traveling outgoing pulse ring: bright leading wavefront (c0 with hot c2 centre) followed by an inner directional
 * wake band (c1) that conveys outward motion. In flat themes (solidMode > 0.5) both bands stay crisp and opaque and
 * vanish cleanly once thinned below threshold.
 */
export const pulseWave = defineShape({
  name: 'pulse-wave',
  about: 'An expanding floor pulse ring with a bright leading edge and a trailing directional wake.',
  params: {
    radius: 0.5,
    width: 0.085,
    wake: 0.18,
    bloom: 1,
    solidMode: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float hw = p_width * 0.5;
  float rLead = r - p_radius;
  float dLead = abs(rLead) - hw;

  if (p_solidMode > 0.5) {
    float leadOn = step(0.012, p_width) * step(0.03, p_radius);
    float leadA = stroke(rLead, max(hw, 0.75 * PIXEL)) * leadOn;
    float w2 = hw * 0.54;
    float rWake = p_radius - hw * 1.75 - p_wake * 0.34;
    float wakeOn = step(0.01, p_width * 0.54) * step(0.05, rWake) * step(0.008, p_wake);
    float wakeA = stroke(r - rWake, max(w2, 0.75 * PIXEL)) * wakeOn;

    float cov = max(leadA, wakeA);
    float inkD = dLead * max(1.0, 0.12 / max(hw, 1e-4));
    vec3 leadCol = inked(mix(c2, c0, step(0.0, rLead)), inkD);
    vec3 col = mix(c1, leadCol, clamp(leadA, 0.0, 1.0));
    return vec4(col, cov);
  }

  float leadOn = step(0.001, hw) * step(0.01, p_radius);
  float leadA = fill(dLead) * leadOn;
  float edgeFade = 1.0 - smoothstep(0.9, 1.0, r);
  float haloA = EDGE * p_bloom * 0.65 * halo(max(dLead, 0.0), p_width * 1.8 + 0.03) * edgeFade * leadOn;
  float behind = p_radius - r;
  float wakeZone = step(0.0, behind) * smoothstep(max(p_wake, 0.001), 0.0, behind) * smoothstep(0.0, max(p_radius * 0.32, 0.02), r);
  float wakeA = 0.62 * wakeZone * wakeZone * step(0.005, p_wake) * leadOn;
  float cov = max(max(leadA, haloA), wakeA);

  float hot = EDGE * (1.0 - clamp(abs(rLead) / max(hw, 0.001), 0.0, 1.0));
  vec3 leadCol = inked(mix(c0, c2, hot * 0.72), dLead);
  vec3 col = mix(c1, c0, clamp(haloA / max(haloA + wakeA, 1e-4), 0.0, 1.0));
  col = mix(col, leadCol, clamp(leadA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});
