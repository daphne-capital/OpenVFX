// Shapes for water.propeller-dew-spray: a rotating light-aircraft propeller with painted safety tips,
// a curved metallic spinner cone covered in gathering overnight dew beads, and a scalloped centrifugal dew crown ring.
import { defineShape } from '../core/define.ts';

const PROP_HELPERS = `
vec4 overProp(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const propBlades = defineShape({
  name: 'prop-blades',
  about:
    'Tapered light-aircraft propeller blades (2 to 4) emerging from the hub: c0 metallic blades, c1 bright safety tip stripes, c2 leading-edge dawn sheen.',
  params: {
    blades: 2,
    blur: 0,
    solid: 0,
  },
  thin: '',
  glsl: `${PROP_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeGuard = 1.0 - smoothstep(0.90, 0.99, max(abs(uv.x), abs(uv.y)));
  float n = clamp(floor(p_blades + 0.5), 2.0, 4.0);
  float sector = TURN / n;

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Fold into a single symmetric blade wedge centred along +x.
  float localAng = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 bp = vec2(cos(localAng), sin(localAng)) * r;

  // Tapered sleek airfoil blade silhouette from hub (x = 0.14) to rounded tip (x = 0.88).
  float span = clamp((bp.x - 0.14) / 0.74, 0.0, 1.0);
  float halfW = (0.072 + 0.068 * sin(span * 3.14159265)) * (1.0 - 0.24 * span);
  vec2 bq = vec2(abs(bp.x - 0.51) - 0.37, abs(bp.y) - halfW);
  float dBlade = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.022;

  // Subtle motion-smear sweep arc behind each blade as spinSpeed builds (soft themes only).
  float smearSector = smoothstep(-0.55 * clamp(p_blur, 0.0, 1.0), 0.0, localAng) * step(localAng, 0.02);
  float smearR = smoothstep(0.22, 0.35, r) * (1.0 - smoothstep(0.76, 0.88, r));
  float smearA = (1.0 - S) * smearSector * smearR * clamp(p_blur, 0.0, 1.0) * 0.24 * edgeGuard;

  float bladeA = fill(dBlade) * edgeGuard;
  // Bright safety tip stripes near the outer blade tip (x in 0.62..0.82).
  float tipStripe = step(0.62, bp.x) * step(bp.x, 0.82);
  // Leading-edge dawn catchlight along top half of each blade.
  float lead = smoothstep(-halfW * 0.3, halfW * 0.85, bp.y);

  vec3 bladeRgb = mix(c0, c2, lead * 0.35);
  bladeRgb = mix(bladeRgb, c1, tipStripe * 0.88);
  vec4 col = vec4(mix(c0, c1, tipStripe * 0.5), smearA);
  col = overProp(vec4(inked(bladeRgb, dBlade), clamp(bladeA * mix(0.95, 1.0, S), 0.0, 1.0)), col);
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const spinnerCone = defineShape({
  name: 'spinner-cone',
  about:
    'A curved light-aircraft nose spinner cone with overnight dew beads migrating centrifugally into a gleaming rim collar: c0 cone metal, c1 dawn glint and dew beads, c2 gathered water rim.',
  params: {
    gather: 0,
    beads: 1,
    angle: 0,
    solid: 0,
    phase: 0,
  },
  thin: '',
  glsl: `${PROP_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, max(abs(uv.x), abs(uv.y)));

  float R = 0.76;
  float r = length(uv);
  float dCone = r - R;
  float coneA = max(fill(dCone), (1.0 - S) * EDGE * 0.32 * halo(max(dCone, 0.0), 0.10)) * edgeGuard;

  // 3D curved dome shading with grey-dawn top-left reflection and brushed concentric lathe rings.
  vec2 s = uv / R;
  float r2 = min(dot(s, s), 1.0);
  float z = sqrt(1.0 - r2);
  float rimShade = 1.0 - z;
  float dawnReflect = smoothstep(0.25, 0.92, dot(normalize(vec3(s, z + 0.35)), normalize(vec3(-0.42, 0.58, 0.70))));
  float lathe = 0.5 + 0.5 * sin(r * 44.0);
  float noseCap = 1.0 - smoothstep(0.14, 0.22, r);

  // Rotating coordinates on the spinner face so overnight dew beads spin and slide outward toward the rim.
  vec2 rp = rot2(-p_angle) * uv;
  float rang = atan(rp.y, rp.x);
  float rr = length(rp);
  float g = clamp(p_gather, 0.0, 1.0);

  // Polar rings of overnight dew beads migrating radially outward toward the rim as gather -> 1.
  float sectors = 12.0;
  float secIdx = floor((rang + 3.14159265) / TURN * sectors);
  float secAng = (secIdx + 0.5) * (TURN / sectors) - 3.14159265;
  float h1 = hash21(vec2(secIdx, floor(p_phase * 53.0)));
  float h2 = hash21(vec2(secIdx + 17.0, floor(p_phase * 97.0)));
  float beadR0 = mix(0.26, 0.64, h1);
  float beadR = mix(beadR0, R * 0.94, g * g);
  float beadAng = secAng + (h2 - 0.5) * (0.28 * (1.0 - 0.6 * g));
  vec2 beadPos = vec2(cos(beadAng), sin(beadAng)) * beadR;
  float beadRad = max(0.054 + 0.026 * h2, 1.05 * px);
  float dBead = length(rp - beadPos) - beadRad;
  // Second inner ring of fine dew drops near the nose cap.
  float secIn = floor((rang + 3.14159265 + 0.45) / TURN * 7.0);
  float angIn = (secIn + 0.5) * (TURN / 7.0) - 3.14159265 - 0.45;
  float h3 = hash21(vec2(secIn + 31.0, floor(p_phase * 67.0)));
  vec2 beadInPos = vec2(cos(angIn), sin(angIn)) * mix(mix(0.18, 0.40, h3), R * 0.90, g * g);
  float dBeadIn = length(rp - beadInPos) - max(0.044 + 0.018 * h3, 0.95 * px);
  float dBeads = min(dBead, dBeadIn);
  float beadCov = max(fill(dBeads), (1.0 - S) * EDGE * 0.65 * halo(max(dBeads, 0.0), 0.045)) * clamp(p_beads, 0.0, 1.0) * fill(dCone);

  // Liquid dew collar forming around the spinner rim as beads gather before flinging off.
  float collarW = max(0.032 + 0.045 * g, 0.95 * px);
  float dCollar = abs(r - (R - collarW * 0.45)) - collarW * 0.5;
  float collarCov = max(fill(dCollar), (1.0 - S) * EDGE * 0.65 * halo(max(dCollar, 0.0), collarW * 2.0)) * clamp(p_beads, 0.0, 1.0) * smoothstep(0.12, 0.72, g) * edgeGuard;

  // Compose spinner metal (c0 = secondary) with dawn reflection (c1 = core) and subtle water sheen (c2 = primary).
  vec3 metal = mix(c0, c2, rimShade * 0.42 + lathe * 0.1 * (1.0 - S));
  metal = mix(metal, c1, clamp(dawnReflect * 0.62 + noseCap * 0.35, 0.0, 0.85));
  vec4 col = vec4(inked(metal, dCone), clamp(coneA * mix(0.95, 1.0, S), 0.0, 1.0));

  // Add glistening dew beads and gathered liquid rim collar.
  col = overProp(vec4(mix(c2, c1, 0.68), clamp(beadCov * mix(0.92, 1.0, S), 0.0, 1.0)), col);
  col = overProp(vec4(mix(c2, c1, 0.48), clamp(collarCov * mix(0.88, 1.0, S), 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const dewCrownRing = defineShape({
  name: 'dew-crown-ring',
  about:
    'A bright scalloped crown of liquid dew flying off the spinner rim: c0 water ring, c1 gleaming crown tips, c2 misty outer prism.',
  params: {
    radius: 0.45,
    width: 0.12,
    spikes: 12,
    spin: 0,
    solid: 0,
  },
  thin: 'width',
  glsl: `${PROP_HELPERS}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, mix(1e-4, 1.0 * px, S));
  float on = step(mix(0.002, max(0.036, 1.0 * px), S), p_width);
  float edgeGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  float r = length(uv);
  float ang = atan(uv.y, uv.x) - p_spin;
  float lobe = pow(0.5 + 0.5 * cos(ang * max(6.0, floor(p_spikes + 0.5))), 2.2);
  // Crown petals flare slightly outward around the liquid ring with fuller valleys for clean flat-theme breaks.
  float crownR = p_radius + lobe * (0.075 + 0.34 * w);
  float dCrown = abs(r - crownR) - w * (0.46 + 0.28 * lobe);

  float cov = max(fill(dCrown), (1.0 - S) * EDGE * 0.72 * halo(max(dCrown, 0.0), w * 1.9 + 0.025)) * on * edgeGuard;
  float tipHot = clamp(lobe * 0.85, 0.0, 1.0);
  vec3 rgb = mix(c0, c2, clamp((r - p_radius) / max(w * 1.5, 0.01), 0.0, 1.0) * 0.65);
  rgb = mix(rgb, c1, tipHot * 0.72);

  float inkD = dCrown * max(1.0, 0.14 / max(w, 1e-4));
  return vec4(S > 0.5 && w > 0.045 ? inked(rgb, inkD) : rgb, clamp(cov, 0.0, 1.0));
}`,
});
