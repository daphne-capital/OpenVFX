// A round brilliant-cut stone seen from above, whose facets light in turn as a light turns round it.
import { defineShape } from '../core/define.ts';

/**
 * A round brilliant: a table in the middle, a ring of star facets and a ring of kite facets out to the girdle. Each
 * facet is one flat tone, set by how near it lies to the direction of the light (`light`, radians): the facet the light
 * is on burns c2, the ones either side warm toward it, and the rest keep c0 and c1 in turn, so the cut reads. radius is
 * a share of the quad's half-size. Every animated term depends on `light` and `tilt`, so a loop that turns `light` by a
 * whole turn per period is seamless.
 */
export const brilliantStone = defineShape({
  name: 'brilliant-stone',
  about:
    'A round brilliant-cut stone from above: c0 and c1 the facets in turn, c2 the facet the light is on. facets is the ' +
    'number of kites (rounded, 6 to 16); tilt turns the cut and light the direction of the light, both in radians; ' +
    'shine is how hard the lit facets burn.',
  params: { radius: 0.8, facets: 8, tilt: 0, light: 0, shine: 1 },
  thin: '',
  glsl: `float gemLit(float centre, float light, float n) {
  float d = abs(mod(centre - light + 3.14159265, 6.2831853) - 3.14159265);
  float w = 0.45 * 6.2831853 / n;
  return exp(-(d * d) / (w * w));
}
vec4 shape(vec2 uv) {
  float n = floor(p_facets + 0.5);
  float len = length(uv);
  float r = len / max(p_radius, 0.01);
  float dOut = len - p_radius;
  float ang = atan(uv.y, uv.x) - p_tilt;
  float sec = 6.2831853 / n;
  // Kite facets (the outer ring) and star facets (the middle ring, half a step round from the kites).
  float kiteS = ang / sec;
  float starS = ang / sec + 0.5;
  float kiteI = floor(kiteS);
  float starI = floor(starS);
  float kiteC = (kiteI + 0.5) * sec + p_tilt;
  float starC = starI * sec + p_tilt;
  float inKite = step(0.66, r);
  float inTable = 1.0 - step(0.34, r);
  float lit = mix(gemLit(starC, p_light, n), gemLit(kiteC, p_light, n), inKite);
  // The table glints with the stone as a whole: a steady share of the light.
  lit = mix(lit, 0.45, inTable);
  float parity = mod(mix(starI, kiteI, inKite), 2.0);
  vec3 base = mix(c0, mix(c0, c1, 0.75), parity);
  base = mix(base, c1, 0.2 * inTable);
  float k = clamp((0.16 + lit) * p_shine, 0.0, 1.0);
  vec3 col = mix(base, c2, k * k * 0.95);
  // Thin lines in the deep colour on the facet ridges and the two rings.
  float lw = 0.03 + PIXEL * 0.5;
  float bK = min(fract(kiteS), 1.0 - fract(kiteS)) * sec * len;
  float bS = min(fract(starS), 1.0 - fract(starS)) * sec * len;
  float bd = mix(bS, bK, inKite) * (1.0 - inTable) + inTable * 1e3;
  float ringD = min(abs(r - 0.34), abs(r - 0.66)) * p_radius;
  float edgeLine = max(stroke(bd, lw), stroke(ringD, lw));
  col = mix(col, c1, edgeLine * 0.85);
  return vec4(inked(col, dOut), fill(dOut));
}`,
});
