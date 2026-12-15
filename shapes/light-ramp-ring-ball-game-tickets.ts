// Shapes for light.ramp-ring-ball-game-tickets: lacquered maple arcade ramp, scoring ring gallery and glossy ball.
// Pure WGSL-portable GLSL ES 3.00: no loops over 8 steps, no textures, no NaN/Inf, colours purely from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * A polished pale maple wooden arcade ramp viewed from an oblique side-elevation angle, with warm plank seams,
 * twin brass guard rails, an upturned launch lip, cabinet apron and a sliding varnish highlight band ahead of the ball.
 * c0: pale maple wood deck (primary), c1: brass guard rails, plank seams & wooden apron (secondary), c2: sliding lacquer varnish sheen (accent).
 */
export const mapleRamp = defineShape({
  name: 'maple-ramp',
  about:
    'A lacquered maple arcade ramp with plank lines, brass side rails, upturned launch lip and a gliding hall-light sheen. ' +
    'c0 is the pale maple deck, c1 the brass rails and cabinet apron, c2 the lacquer highlight sliding ahead of the ball.',
  params: {
    /** Half-length of the ramp deck in local uv units. */
    halfLen: 0.88,
    /** Half-thickness / lane breadth in local uv units. */
    halfH: 0.27,
    /** Whole sweep cycles per loop period (rounded to integer for seamless looping). */
    cycles: 1,
    /** Brightness and width of the sliding lacquer varnish band (0.25..1.85). */
    sheen: 1,
    /** 1 while actively running the loop, 0 during opening handoff (starts highlight at bottom). */
    active: 1,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float rmBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Convert quad uv to isotropic aspect-correct coordinates so bevels and lip curves stay crisp.
  vec2 p = vec2(uv.x, uv.y / max(ASPECT, 0.2));
  float hl = p_halfLen;
  float hh = p_halfH;

  // Upturned wooden launch-lip curve at the upper right end of the maple lane.
  float tAlong = clamp((p.x + hl) / max(2.0 * hl, 0.1), 0.0, 1.0);
  float lipLift = 0.11 * pow(smoothstep(0.66, 1.0, tAlong), 2.0);
  vec2 lp = vec2(p.x, p.y - lipLift);

  // Main polished maple ramp deck.
  float dDeck = rmBox(lp, vec2(hl, hh), hh * 0.22);
  // Sculpted arcade cabinet side apron underneath the deck (deeper toward the upper end).
  float apronDrop = hh * (0.55 + 0.42 * tAlong);
  float dUnder = rmBox(lp - vec2(0.0, -apronDrop * 0.55), vec2(hl * 0.97, hh * 0.85), hh * 0.18);
  float d = min(dDeck, dUnder);

  float body = fillw(d, 0.35);
  float sheenGlow = (1.0 - S) * EDGE * 0.26 * halo(max(dDeck, 0.0), 0.075 * clamp(p_sheen, 0.3, 1.8));
  float a = max(body, sheenGlow);
  if (a < 0.005) return vec4(c0, 0.0);

  float onDeck = fillw(dDeck, 0.32);

  // Warm maple wood planks & fine woodgrain running lengthwise down the alley.
  float plankPos = (lp.y / max(hh, 0.05)) * 2.0 + 2.0;
  float plankSeam = 1.0 - smoothstep(0.0, max(0.09, 1.35 * px / max(hh, 0.05)), abs(fract(plankPos) - 0.5) * 2.0);
  float grain = vnoise(vec2(lp.x * 14.0, lp.y * 46.0));

  // Twin brass guard rails framing the maple deck edges.
  float railW = max(hh * 0.21, 1.45 * px);
  float dRailTop = abs(lp.y - (hh - railW * 0.46)) - railW * 0.5;
  float dRailBot = abs(lp.y + (hh - railW * 0.46)) - railW * 0.5;
  float railMask = max(fillw(dRailTop, 0.2), fillw(dRailBot, 0.2)) * onDeck;

  // Highlight band slides up the lacquer ahead of the climbing ball, then dims smoothly once passed.
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float run = p_active > 0.5 ? fract(U * cyc) : 0.0;
  float ballT = clamp(run / 0.72, 0.0, 1.15);
  float leadT = ballT + 0.15;
  float sheenAmt = clamp(p_sheen, 0.25, 1.85);
  float bandW = 0.16 + 0.12 * sheenAmt;

  // Soft lacquer highlight band peaked ahead of the ball; dims behind ballT and fades as the ball clears the lip.
  float aheadDist = (tAlong - leadT) / max(bandW, 0.06);
  float aheadEnv = exp(-aheadDist * aheadDist * 1.35);
  float dimBehind = smoothstep(ballT - 0.12, ballT + 0.06, tAlong);
  float clearFade = 1.0 - smoothstep(0.7, 0.94, run);
  // Subtle ambient hall-light varnish stripe along the maple deck centreline.
  float centerBand = 1.0 - smoothstep(0.0, hh * 0.58, abs(lp.y));
  float lacquer = (0.22 * centerBand + 1.0 * aheadEnv * (0.22 + 0.78 * dimBehind) * clearFade) * clamp(sheenAmt * 0.82, 0.24, 1.0);
  float lacquerClean = mix(clamp(lacquer, 0.0, 1.0), step(0.3, lacquer) * 0.95, S);

  // Shiver glint running along the brass rails right beside the rolling ball.
  float railPulse = (1.0 - smoothstep(0.0, 0.24, abs(tAlong - ballT))) * clearFade * railMask;

  // Maple wood deck (c0) with plank seams (c1) and sliding hall-light varnish sheen (c2).
  vec3 deckCol = mix(c0, c1, clamp(0.08 + 0.16 * grain + 0.3 * plankSeam, 0.0, 0.62));
  deckCol = mix(deckCol, c2, clamp(lacquerClean * 0.9, 0.0, 0.95));
  vec3 railCol = mix(c1, c2, clamp(0.28 + 0.68 * railPulse, 0.0, 0.96));
  deckCol = mix(deckCol, railCol, clamp(railMask * 0.95, 0.0, 0.98));

  // Recessed side apron in deeper c1 with subtle vertical arcade cabinet stripe.
  float cabinetStripe = 0.5 + 0.5 * sin(tAlong * 18.8495);
  vec3 underCol = mix(c1 * 0.78, c1, 0.35 + 0.35 * cabinetStripe);
  vec3 col = mix(underCol, deckCol, clamp(onDeck, 0.0, 1.0));

  float inkD = d * max(1.0, 0.11 / max(hh, 0.08));
  return vec4(inked(col, inkD), a);
}
`,
});

/**
 * Arcade target ring gallery perched above the ramp lip: three bold nested scoring rings on a dark-rimmed target board
 * whose lamps flare brightly as the ball clears the ramp lip.
 * c0: lit scoring ring lamps (accent), c1: wooden target backboard & ring grooves (secondary), c2: bullseye flash highlight (core).
 */
export const targetRings = defineShape({
  name: 'target-rings',
  about:
    'Three bold concentric arcade scoring rings mounted on a target gallery board at the top of the ramp. ' +
    'c0 is the lit scoring ring lamps, c1 the recessed wooden target board, c2 the bright bullseye flash.',
  params: {
    /** Outer backboard radius in uv units. */
    radius: 0.88,
    /** Lamp brightness and ring width scale (0.3..1.8). */
    glowAmt: 1,
    /** Whole chase cycles per loop period (rounded to integer for seamless looping). */
    cycles: 1,
    /** 1 while running the loop, 0 during opening handoff. */
    active: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Gentle perspective oval so the ring gallery faces the approaching maple ramp.
  vec2 q = vec2(uv.x * 1.16, uv.y);
  float r = length(q);
  float R = p_radius;
  float d = r - R;

  float body = fillw(d, 0.4);
  float glowA = (1.0 - S) * EDGE * 0.45 * halo(max(d, 0.0), 0.12 * clamp(p_glowAmt, 0.3, 1.8));
  float a = max(body, glowA);
  if (a < 0.005) return vec4(c1, 0.0);

  float cyc = max(1.0, floor(p_cycles + 0.5));
  float run = p_active > 0.5 ? fract(U * cyc) : 0.0;
  // Target gallery flares brightly as the ball launches off the ramp lip and scores (run 0.58..0.94).
  float scoreFlash = smoothstep(0.54, 0.74, run) * (1.0 - smoothstep(0.78, 0.98, run));

  // Three bold concentric arcade scoring rings spaced generously so they read even at 96px thumbnail scale.
  float rw = max((0.085 + 0.024 * clamp(p_glowAmt, 0.3, 1.8)), 1.4 * px);
  float r1 = fillw(abs(r - R * 0.84) - rw * 0.5, 0.25);
  float r2 = fillw(abs(r - R * 0.52) - rw * 0.5, 0.25);
  float bull = fillw(r - R * 0.22, 0.28);

  // Chasing marquee lamp glow sweeps smoothly around the outer scoring ring.
  float ang = atan(q.y, q.x);
  float chase = 0.58 + 0.42 * cos(ang * 4.0 - U * 6.2831853 * cyc);

  // Dark recessed target backing in c1 so the concentric rings pop with unmistakable contrast on dark & light.
  float recess = 0.65 + 0.25 * (1.0 - clamp(r / max(R, 0.1), 0.0, 1.0));
  vec3 col = c1 * recess;

  float ringMask = clamp(r1 + r2, 0.0, 1.0);
  float lampBoost = clamp((0.72 + 0.28 * chase + 0.45 * scoreFlash) * clamp(p_glowAmt * 0.8, 0.42, 1.25), 0.0, 1.0);
  vec3 lampCol = mix(c0, c2, clamp(0.16 + 0.62 * scoreFlash * clamp(p_glowAmt * 0.72, 0.35, 1.0), 0.0, 0.92));
  col = mix(col, lampCol, clamp(ringMask * lampBoost, 0.0, 0.98));

  // Bright bullseye core ring flares in c2 on score.
  vec3 bullCol = mix(c0, c2, clamp(0.45 + 0.55 * scoreFlash, 0.0, 0.98));
  col = mix(col, bullCol, clamp(bull, 0.0, 0.98));

  return vec4(inked(col, d), a);
}
`,
});

/**
 * A glossy wooden/lacquered arcade ball rolling up the maple ramp with a rotating specular catchlight
 * and grounded lower rim shade.
 * c0: bright hall-light specular catchlight (core), c1: lacquered ball body (primary), c2: shaded lower hemisphere (secondary).
 */
export const arcadeBall = defineShape({
  name: 'arcade-ball',
  about:
    'A glossy lacquered arcade ball with a turning specular catchlight and shaded base. ' +
    'c0 is the bright specular glint, c1 the main ball body, c2 the shaded lower rim.',
  params: {
    /** Ball radius in uv units. */
    radius: 0.78,
    /** Whole roll cycles per loop period (rounded to integer for seamless looping). */
    cycles: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float r = length(uv);
  float d = r - R;

  float body = fillw(d, 0.35);
  float glowA = (1.0 - S) * EDGE * 0.32 * halo(max(d, 0.0), 0.12);
  float a = max(body, glowA);
  if (a < 0.005) return vec4(c1, 0.0);

  vec2 q = uv / max(R, 0.1);
  // 3D spherical hall lighting: upper-left highlight, lower-right deep shade toward c2.
  float shade = clamp(0.5 - 0.5 * dot(q, vec2(-0.55, 0.83)), 0.0, 1.0);
  vec3 col = mix(c1, c2, smoothstep(0.16, 0.9, shade) * 0.8);

  // Rolling equatorial lacquer stripe turning smoothly as the ball climbs the maple ramp.
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float spinAng = -U * 6.2831853 * 2.0 * cyc;
  vec2 rq = rot2(spinAng) * q;
  float stripe = 1.0 - smoothstep(0.08, 0.24, abs(rq.y));
  col = mix(col, c2, stripe * 0.3 * (1.0 - S * 0.3));

  // Crisp lacquered specular catchlight dot in c0 (core).
  float dSpec = length(q - vec2(-0.34, 0.38)) - 0.24;
  float spec = fillw(dSpec, 0.35);
  col = mix(col, c0, clamp(spec * 0.94, 0.0, 0.98));

  return vec4(inked(col, d), a);
}
`,
});
