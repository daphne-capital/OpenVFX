// Shapes for water.water-jet: the pressurized nozzle burst and perspective-foreshortened landing ripples.
import { defineShape } from '../core/define.ts';

/**
 * Pressurized liquid nozzle flare at the jet mouth: a compact forward teardrop with a bright core, primary body
 * and accent spray collar. Stays inside |uv| <= 0.78 so edges never clip the quad.
 */
export const waterNozzle = defineShape({
  name: 'water-nozzle',
  about: 'A pressurized water burst at a nozzle mouth pointing along +x: c0 main body, c1 hot core, c2 spray collar.',
  params: { pulse: 0.5, scale: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float s = max(p_scale, 0.001);
  vec2 q = uv / s;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float breath = 1.0 + 0.08 * sin(p_pulse * 6.2831853);
  // Forward pressurized teardrop from x = -0.18 to +0.66, tapering cleanly into the stream neck
  vec2 qb = vec2((q.x - 0.18) / (0.46 * breath), q.y / (0.31 * breath));
  float pinch = mix(0.76, 1.24, clamp((q.x + 0.24) / 0.90, 0.0, 1.0));
  qb.y *= pinch;
  float dBody = (length(qb) - 0.84) * 0.34 * s;
  // Compact forward-swept spray ears right at the nozzle lip
  vec2 qe = vec2((q.x - 0.02) / 0.22, (abs(q.y) - 0.21) / 0.23);
  float dEar = (length(qe) - 0.74) * 0.20 * s;
  float k = 0.10 * s;
  float h = clamp(0.5 + 0.5 * (dEar - dBody) / max(k, 1e-4), 0.0, 1.0);
  float d = mix(dEar, dBody, h) - k * h * (1.0 - h);
  // Tight inner hot core along the nozzle mouth
  vec2 qc = vec2((q.x - 0.08) / (0.28 * breath), q.y / 0.13);
  float dCore = (length(qc) - 0.66) * 0.18 * s;
  float aBody = fill(d);
  float aCore = fillw(dCore, 0.24);
  float rimMix = smoothstep(-0.16 * s, -0.02 * s, d);
  vec3 col = mix(c0, c2, rimMix * 0.65);
  col = mix(col, c1, aCore * 0.82);
  float softGlow = EDGE * 0.42 * halo(max(d, 0.0), 0.15 * s);
  float a = max(aBody, softGlow);
  if (EDGE < 0.2) {
    float cut = step(px * 0.55, -d + px * 0.5);
    return vec4(inked(col, d), aBody * cut);
  }
  return vec4(inked(col, d), a);
}`,
});

/**
 * Perspective-foreshortened concentric water ripples and splash pool where the jet lands.
 * Quad is stretched horizontally ([R, R * 0.44]) so radial uv distance draws clean floor ellipses.
 * Stays inside |uv| <= 0.84; in flat themes rings stay solid and thin cleanly to zero with zero dither.
 */
export const waterRipples = defineShape({
  name: 'water-ripples',
  about: 'Spreading concentric floor ripples and central foam pool: c0 pool/inner ring, c1 outer ring, c2 foam/accent.',
  params: { phase: 0, strength: 1, pool: 0.3, waves: 2 },
  thin: 'strength',
  glsl: `vec4 shape(vec2 uv) {
  float st = clamp(p_strength, 0.0, 1.5);
  if (st <= 0.004) return vec4(0.0);
  // Use the horizontal pixel step (quad is wider than tall) so perspective-foreshortened ellipses never vanish in toon/pixel.
  float px = max(PIXEL, abs(dFdx(uv.x)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Subtle organic wave wobble so ripples feel like agitated water
  float wob = 0.016 * sin(ang * 4.0 + p_phase * 6.2831853) + 0.009 * cos(ang * 7.0 - p_phase * 12.56637);
  float rw = r + wob;

  // Central churning splash pool; closes cleanly before thin-out so flat themes leave zero 1-pixel dot
  float poolGate = smoothstep(0.16, 0.42, st);
  float poolR = p_pool * poolGate * (1.0 + 0.08 * sin(p_phase * 12.56637));
  float dPool = rw - poolR;
  float minPool = max(PIXEL * 1.15, px * 1.4);
  float aPool = poolR > minPool ? fillw(dPool, max(poolR * 1.4, 0.16)) : 0.0;
  float poolCore = fillw(rw - poolR * 0.5, max(poolR, 0.12));
  vec3 colPool = mix(c2, c0, poolCore * 0.72);

  // Two staggered expanding rings, keeping comfortably inside |uv| <= 0.84
  float t0 = fract(p_phase);
  float t1 = fract(p_phase + 0.5);
  float r0 = mix(0.20, 0.76, 1.0 - (1.0 - t0) * (1.0 - t0));
  float r1 = mix(0.20, 0.76, 1.0 - (1.0 - t1) * (1.0 - t1));
  float env0 = smoothstep(0.0, 0.12, t0) * (1.0 - smoothstep(0.58, 0.95, t0));
  float env1 = smoothstep(0.0, 0.12, t1) * (1.0 - smoothstep(0.58, 0.95, t1));
  float wBase = EDGE < 0.2 ? 0.135 : 0.095;
  float hw0 = 0.5 * wBase * env0 * st;
  float hw1 = 0.5 * wBase * env1 * st;

  float dr0 = rw - r0;
  float dr1 = rw - r1;
  float a0 = 0.0;
  float a1 = 0.0;
  if (EDGE < 0.2) {
    // Solid bands in flat/pixel themes; disappear cleanly once thinner than ~1 pixel so zero dither or checker appears
    float minW = max(PIXEL * 0.75, px * 0.65);
    a0 = stroke(dr0, max(hw0, minW)) * step(minW * 0.85, hw0);
    a1 = stroke(dr1, max(hw1, minW)) * step(minW * 0.85, hw1);
  } else {
    float d0 = abs(dr0) - hw0;
    float d1 = abs(dr1) - hw1;
    a0 = max(fillw(d0, 0.12), EDGE * 0.45 * halo(max(d0, 0.0), hw0 * 1.8 + 0.02)) * env0;
    a1 = max(fillw(d1, 0.12), EDGE * 0.45 * halo(max(d1, 0.0), hw1 * 1.8 + 0.02)) * env1;
  }

  vec3 col0 = mix(c2, c1, smoothstep(0.22, 0.68, t0));
  vec3 col1 = mix(c0, c1, smoothstep(0.22, 0.68, t1));

  float aRings = max(a0, a1);
  vec3 colRings = a0 >= a1 ? col0 : col1;
  float aOut = max(aRings, aPool);
  vec3 colOut = mix(colRings, colPool, aPool);

  if (EDGE < 0.2) {
    // Scale ink distance on thin rings so toon ink stays a crisp hairline and never hides the water colour
    float dRing = min(abs(dr0) - hw0, abs(dr1) - hw1);
    float dMin = aPool > 0.5 ? dPool : dRing;
    float inkScale = aPool > 0.5 ? 1.2 : max(1.6, 0.18 / max(max(hw0, hw1), 0.025));
    return vec4(inked(colOut, dMin * inkScale), aOut);
  }
  return vec4(colOut, clamp(aOut, 0.0, 1.0));
}`,
});
