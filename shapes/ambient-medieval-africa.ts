// Shapes for a desert caravan seen along a road that narrows toward a distant town. Every shape works in effect units
// (`uv * SIZE`), so the layers that share a road (the road, the dust, the camels) share one quad and one picture.
//
// The caravan marches one slot along the road per layer period and loops seamlessly: camel `i` at time U is where camel
// `i + 1` was at U = 0, and everything that moves (the legs, the sway of a load) is a whole number of cycles per
// period or a function of the slot position `i + U`, never of the camel's number alone.
import { defineShape } from '../core/define.ts';

/** Shared GLSL: the road's perspective, one camel, and the slot a camel stands in. */
const COMMON = `
const vec2 VANISH = vec2(2.9, 0.95);  // where the road meets the horizon, in the quad's own units
const vec2 NEARPT = vec2(-3.8, -1.0); // where the road stands at the nearest depth
float cvSeg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float cvBox(vec2 p, vec2 h) {
  vec2 q = abs(p) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float cvMin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float cvLeg(vec2 p, float hx, float ph) {
  vec2 hip = vec2(hx, 0.95);
  vec2 foot = vec2(hx + 0.2 * sin(ph), 0.05 + 0.13 * max(cos(ph), 0.0));
  vec2 knee = 0.5 * (hip + foot) + vec2(0.06, 0.0);
  return min(cvSeg(p, hip, knee, 0.09), cvSeg(p, knee, foot, 0.07));
}
// One camel facing +x, standing on y = 0, a little under two units long. x: its body and legs, y: the load, z: the cloth.
vec3 cvCamel(vec2 p, float ph, float sw) {
  p.y -= 0.035 * sin(2.0 * ph);
  float d = cvMin(cvSeg(p, vec2(-0.4, 1.1), vec2(0.4, 1.1), 0.34), length(p - vec2(-0.08, 1.52)) - 0.2, 0.12);
  d = cvMin(d, cvSeg(p, vec2(0.5, 1.2), vec2(0.86, 1.85), 0.14), 0.1);
  d = cvMin(d, cvSeg(p, vec2(0.86, 1.88), vec2(1.15, 1.74), 0.115), 0.06);
  d = min(d, cvSeg(p, vec2(-0.66, 1.2), vec2(-0.74, 0.76), 0.045));
  d = min(d, cvLeg(p, 0.4, ph));
  d = min(d, cvLeg(p, 0.27, ph + 3.14159));
  d = min(d, cvLeg(p, -0.27, ph + 1.5708));
  d = min(d, cvLeg(p, -0.4, ph + 4.7124));
  vec2 q = rot2(sw) * (p - vec2(-0.08, 1.64));
  float load = cvBox(q - vec2(0.0, 0.2), vec2(0.34, 0.16)) - 0.05;
  float cloth = cvBox(q - vec2(0.0, -0.12), vec2(0.42, 0.075)) - 0.025;
  return vec3(d, load, cloth);
}
float cvBend() { return (PLAY - 0.5) * 0.55; }
// Slot x of the caravan (0 at the near end, n at the town): how big a camel there is, as a share of the nearest one.
float cvScale(float x, float n) { return 1.0 / (1.0 + p_depth * x / n); }
vec2 cvGround(float s) {
  vec2 p = VANISH + (NEARPT - VANISH) * s;
  p.y += cvBend() * 4.0 * s * (1.0 - s);
  return p;
}
// How much of a camel is there: it grows out of the near end and shrinks into the town gate.
float cvPresence(float x, float n) {
  return smoothstep(0.0, 0.5, x) * (1.0 - smoothstep(n - 0.7, n - 0.05, x));
}
float cvGait(float x) {
  return 6.2831853 * (floor(p_stride + 0.5) * U + PLAY) + 2.2 * sin(1.3 * x + 0.6);
}
float cvCount() { return clamp(floor(p_count + 0.5), 1.0, 8.0); }
`;

/** What the camels and their dust share. */
const CARAVAN_PARAMS = {
  /** Camels in the line, rounded to a whole number up to 8. */
  count: 5,
  /** How far the line reaches into the distance: the nearest camel against the one at the town, as one over (1 + depth). */
  depth: 3.5,
  /** Strides every camel makes in one period, rounded to a whole number so the loop joins. */
  stride: 4,
  /** How far the loads sway; 0 holds them still. */
  sway: 1,
  /** Size of the nearest camel in units of its own length of about 1.8. */
  size: 1.6,
  /** Motion pace: 1 normal march, 0 calm still caravan for reduced motion. */
  pace: 1,
  /** How much of the caravan is left, 1 whole and 0 gone: the closing walks it into the distance. */
  vis: 1,
};

/** A line of loaded camels walking along the road toward the town. c0 the camel, c1 the load, c2 the cloth under it. */
export const caravanCamels = defineShape({
  name: 'caravan-camels',
  about:
    'A line of up to eight loaded camels in perspective, walking toward a town on the horizon of the quad: c0 the camel, ' +
    'c1 the load, c2 the cloth beneath it. Loops seamlessly when stride is a whole number.',
  params: CARAVAN_PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float n = cvCount();
  vec3 col = c0;
  float a = 0.0;
  float life = smoothstep(0.02, 0.85, p_vis);
  float walk = mix(0.35, U, p_pace);
  for (int k = 0; k < 8; k++) {
    float i = n - 1.0 - float(k);
    float on = step(0.0, i);
    float x = max(i, 0.0) + walk;
    float s = cvScale(x, n);
    float sc = p_size * s * cvPresence(x, n) * life * on;
    vec2 gp = mix(VANISH, cvGround(s), mix(0.25, 1.0, p_vis));
    float big = max(sc, 0.0001);
    vec2 lp = (w - gp) / big;
    float ph = mix(2.2 * sin(1.3 * x + 0.6) + 0.25 * sin(6.2831853 * U), cvGait(x), p_pace);
    vec3 c = cvCamel(lp, ph, 0.16 * p_sway * sin(ph + 0.9));
    float away = 10.0 * step(sc, 0.008);
    float dSil = min(c.x, min(c.y, c.z)) * big + away;
    float detail = 0.7 * sc / SIZE.y;
    float covSil = fillw(dSil / SIZE.y, detail);
    float covLoad = fillw((c.y * big + away) / SIZE.y, detail);
    float covCloth = fillw((c.z * big + away) / SIZE.y, detail);
    vec3 body = mix(mix(c0, c2, covCloth), c1, covLoad);
    vec3 shown = inked(body, dSil / (SIZE.y * clamp(sc * 1.4, 0.16, 1.0)));
    col = mix(col, shown, covSil);
    a = a + covSil * (1.0 - a);
  }
  return vec4(col, a);
}`,
});

/** The dust each camel leaves behind it: puffs along the road behind its feet, smaller and fainter the older. */
export const caravanDust = defineShape({
  name: 'caravan-dust',
  about:
    'The dust trail behind each camel of caravanCamels (give both the same count, depth, stride and size): four puffs ' +
    'along the road behind its feet, c0 the fresh dust and c1 the old. Flat styles shrink the old puffs, soft ones fade them.',
  params: {
    ...CARAVAN_PARAMS,
    /** Size of the puffs. */
    dust: 1,
    /** How far the dust blows sideways as it ages, in units for the nearest camel; negative blows it ahead. */
    drift: 1,
    /** How high the dust climbs as it ages. */
    lift: 1,
  },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float n = cvCount();
  float soft = smoothstep(0.1, 0.5, EDGE);
  float life = smoothstep(0.02, 0.85, p_vis);
  float walk = mix(0.35, U, p_pace);
  vec3 col = c0;
  float a = 0.0;
  for (int k = 0; k < 8; k++) {
    float i = n - 1.0 - float(k);
    float on = step(0.0, i);
    float x = max(i, 0.0) + walk;
    float here = cvPresence(x, n) * life * on;
    for (int j = 0; j < 4; j++) {
      float age = float(3 - j);
      float xj = x - 0.2 * (age + 1.0);
      float s = cvScale(max(xj, -0.3), n);
      vec2 gp = mix(VANISH, cvGround(s), mix(0.25, 1.0, p_vis));
      float wob = sin(6.2831853 * U * mix(1.0, 2.0, p_pace) + 1.7 * xj + 2.3 * age + 6.2831853 * PLAY);
      gp.x += (p_drift * 0.2 * (age + 1.0) + 0.05 * wob) * s;
      gp.y += (0.07 + 0.11 * age) * s * p_lift + 0.025 * s * wob;
      float shrink = mix(1.0 - 0.22 * age, 1.0 + 0.08 * age, soft);
      float r = p_dust * p_size * s * (0.19 + 0.045 * age) * shrink * here * cvPresence(xj, n);
      float away = 10.0 * step(r, 0.006);
      float cov = fillw((length(w - gp) - r + away) / SIZE.y, 1.5 * r / SIZE.y) * mix(1.0, 0.85 - 0.2 * age, soft);
      vec3 puff = mix(c0, c1, age / 3.0);
      col = mix(col, puff, cov);
      a = a + cov * (1.0 - a);
    }
  }
  return vec4(col, a);
}`,
});

/** The road: a band that narrows to nothing at the town on the horizon, with a rut down each side. */
export const caravanRoad = defineShape({
  name: 'caravan-road',
  about:
    'A dusty road in perspective, wide at the near end and narrowing to the vanishing point of caravanCamels (give it the ' +
    'same quad): c0 the surface, c1 the two ruts. width is its half-width at the near end in units.',
  params: { ...CARAVAN_PARAMS, width: 0.32 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float t = (w.x - VANISH.x) / (NEARPT.x - VANISH.x);
  float tc = clamp(t, 0.0, 1.0);
  float mid = VANISH.y + (NEARPT.y - VANISH.y) * t + cvBend() * 4.0 * tc * (1.0 - tc);
  float vis = smoothstep(0.08, 0.85, p_vis);
  float reach = p_width * t * vis * (1.0 - smoothstep(0.85 * vis, 1.05 * vis + 0.04, t));
  float dy = abs(w.y - mid) - reach;
  float on = step(0.0, t) * step(0.1, p_vis);
  float d = (dy + 10.0 * (1.0 - on)) / SIZE.y;
  float rut = abs(abs(w.y - mid) - 0.52 * reach) - 0.05 * reach;
  float cov = fillw(d, 0.4);
  float ruts = fillw(rut / SIZE.y, 0.12) * step(0.0, -d);
  return vec4(inked(mix(c0, c1, ruts), d * 0.5), cov);
}`,
});

/** Heat shimmer: wavering horizontal streaks of hot air, gathered into a band. */
export const heatBand = defineShape({
  name: 'heat-band',
  about:
    'A band of heat shimmer: up to eight short horizontal streaks that waver and breathe, gathered round the middle of ' +
    'the quad, with a faint mirage glow under them in soft styles. c0 the streaks, c1 the glow.',
  params: {
    /** Streaks in the band, rounded to a whole number up to 8. */
    lines: 6,
    /** How far each streak wavers up and down, in units. */
    waver: 0.06,
    /** Waves along each streak, rounded to a whole number. */
    waves: 3,
    /** How fast the waves run: whole waves per layer period, so the loop joins. */
    run: 2,
    /** Thickness of a streak, in units. */
    thick: 0.035,
    /** Height of the whole band, in units. */
    height: 0.45,
    /** How strong the mirage glow is. */
    mirage: 1,
    /** How much of the band is left, 1 whole and 0 gone: the closing thins the streaks away. */
    vis: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float n = clamp(floor(p_lines + 0.5), 1.0, 8.0);
  float waves = max(1.0, floor(p_waves + 0.5));
  float run = floor(p_run + 0.5);
  float visLen = smoothstep(0.12, 0.85, p_vis);
  float d = 10.0;
  for (int j = 0; j < 8; j++) {
    float fj = float(j);
    float on = step(fj + 0.5, n);
    float row = (fj + 0.5) / n - 0.5;
    float h = hash21(vec2(fj, 3.1 + fract(PLAY * 7.3)));
    float cx = (h - 0.5) * 1.6 * SIZE.x * 0.7;
    float len = SIZE.x * (0.3 + 0.35 * hash21(vec2(fj, 7.7 + fract(PLAY * 5.1)))) * visLen;
    float y = row * 2.0 * p_height + p_waver * sin(waves * 0.9 * (w.x - cx) + 6.2831853 * run * U + fj * 2.1)
      + 0.4 * p_waver * sin(waves * 2.1 * w.x - 6.2831853 * run * U + fj * 0.7);
    float taper = clamp(1.0 - abs(w.x - cx) / max(len, 0.001), 0.0, 1.0);
    float th = max(p_thick * (0.55 + 0.45 * p_vis), PIXEL * SIZE.y * 0.55) * (0.45 + 0.55 * sin(1.5708 * taper));
    float dd = abs(w.y - y) - th * smoothstep(0.0, 0.35, taper);
    d = min(d, dd + 10.0 * (1.0 - on) + 10.0 * step(p_vis, 0.14));
  }
  float line = fillw(d / SIZE.y, p_thick / SIZE.y);
  float glowA = p_vis * EDGE * 0.32 * p_mirage * halo(abs(w.y) / (p_height * 1.4 + 0.2), 1.0) * (1.0 - smoothstep(0.7, 1.0, abs(uv.x)));
  return vec4(mix(c1, c0, 0.35 + 0.65 * line), max(line, glowA));
}`,
});

/** A distant trading town on the horizon: a wall, mud-brick towers with beams, domes and a lit gate. */
export const townSkyline = defineShape({
  name: 'town-skyline',
  about:
    'A small walled town seen from far off, standing on the bottom edge of the quad: a crenellated wall, two tapering ' +
    'mud-brick towers with beam ends, domed roofs and a lit gate. c0 the wall, c1 the towers and domes, c2 the gate and ' +
    'the lights. Use a quad twice as wide as it is tall.',
  params: {
    /** Height of the towers against the wall. */
    towers: 1,
    /** Domes on the roofs, rounded to a whole number up to 4. */
    domes: 3,
    /** How bright the gate and the windows are, 0 to 1. */
    lights: 1,
    /** How much of the town is left, 1 whole and 0 gone: the closing sinks it into the horizon. */
    vis: 1,
  },
  glsl: `float tbox(vec2 p, vec2 h) {
  vec2 e = abs(p) - h;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.88) * SIZE.y / SIZE.x / max(p_vis, 0.001));
  // Low houses of different heights in a row, with a crenellated wall in front.
  float pv = fract(PLAY * 9.7);
  float cell = floor((q.x + 1.0) / 0.2);
  float cx = (cell + 0.5) * 0.2 - 1.0;
  float hh = 0.14 + 0.14 * hash21(vec2(cell, 5.0 + pv));
  float houses = tbox(q - vec2(cx, hh * 0.5), vec2(0.09, hh * 0.5)) + 10.0 * step(0.86, abs(cx));
  float teeth = step(0.5, fract(q.x * 7.5));
  float wall = tbox(q - vec2(0.0, 0.07), vec2(0.92, 0.07 + 0.035 * teeth));
  // Two towers, narrower toward the top, with a row of beam ends down one side.
  float ta = (0.58 + 0.12 * (PLAY - 0.5)) * p_towers;
  float tb = (0.46 - 0.1 * (PLAY - 0.5)) * p_towers;
  vec2 pa = q - vec2(-0.42, 0.0);
  vec2 pb = q - vec2(0.5, 0.0);
  float wa = mix(0.09, 0.055, clamp(pa.y / ta, 0.0, 1.0));
  float wb = mix(0.082, 0.05, clamp(pb.y / tb, 0.0, 1.0));
  float towerA = max(abs(pa.x) - wa, max(pa.y - ta, -pa.y));
  float towerB = max(abs(pb.x) - wb, max(pb.y - tb, -pb.y));
  float beamsA = tbox(vec2(abs(pa.x) - wa, mod(pa.y, 0.1) - 0.05), vec2(0.035, 0.015)) + 10.0 * step(ta * 0.9, pa.y);
  float beamsB = tbox(vec2(abs(pb.x) - wb, mod(pb.y, 0.1) - 0.05), vec2(0.035, 0.015)) + 10.0 * step(tb * 0.9, pb.y);
  float towers = min(min(towerA, beamsA), min(towerB, beamsB));
  // Domes sitting on the houses.
  float nd = clamp(floor(p_domes + 0.5), 0.0, 4.0);
  float domes = 10.0;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float dx = -0.08 + 0.28 * fk - 0.14 * floor(fk * 0.5) + 0.05 * (hash21(vec2(fk, 3.0 + pv)) - 0.5);
    float dh = 0.16 + 0.06 * hash21(vec2(fk, 9.0 + pv));
    float dr = 0.095 + 0.025 * hash21(vec2(fk, 2.0 + pv));
    float dd = length(q - vec2(dx, dh + dr * 0.55)) - dr;
    domes = min(domes, dd + 10.0 * step(nd, fk));
  }
  float spireA = tbox(pa - vec2(0.0, ta + 0.06), vec2(0.014, 0.06));
  // The gate.
  vec2 g = q - vec2(0.0, 0.0);
  float gate = max(abs(g.x) - 0.075, g.y - 0.105);
  gate = min(gate, length(g - vec2(0.0, 0.085)) - 0.075);
  float body = min(min(houses, wall), min(towers, spireA));
  float outline = min(body, domes);
  float covTower = fillw(min(towers, spireA), 0.1);
  float covAccent = max(fillw(domes, 0.1), fillw(gate, 0.06) * p_lights);
  vec3 col = mix(c0, c1, covTower);
  col = mix(col, c2, covAccent);
  return vec4(inked(col, outline), fillw(outline, 0.1) * step(0.05, p_vis));
}`,
});
