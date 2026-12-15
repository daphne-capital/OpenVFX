// Shapes for jump.stomp: a horizontally squashed cartoony starburst, a quick flat bounce ring, and a snappy upward
// rebound crescent. All three are WGSL-safe, paint strictly from c0/c1/c2, stay clear of the quad edge, and render
// crisply opaque with zero checkerboards or ghosts in flat/pixel themes (p_solid > 0.5).
import { defineShape } from '../core/define.ts';

/**
 * A bold cartoony starburst for a flat platformer stomp pop. Squash it horizontally with the layer's [width, height]
 * size. Paint with color 'primary' (main body), color2 'core' (hot inner star), color3 'secondary' (outer trim collar).
 */
export const stompBurst = defineShape({
  name: 'stomp-burst',
  about:
    'A cartoony starburst with a bright c1 inner star, c0 main spikes and a bold c2 outer collar trim. Squash via ' +
    'non-uniform layer size for a flat bouncy pop under the feet.',
  params: {
    /** Maximum spike reach in uv units; keep <= 0.82 so glow never clips the quad edge. */
    radius: 0.78,
    /** Number of spikes around the burst; rounded to a whole number. */
    spikes: 9,
    /** Spike sharpness: higher makes narrower pointed tips. */
    sharp: 1.55,
    /** Inner valley radius as a share of outer spike length. */
    inner: 0.44,
    /** Per-spike length variation, 0..0.5. */
    jitter: 0.24,
    /** 1 for opaque flat/pixel themes, 0 for luminous soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float opaque = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float n = max(4.0, floor(p_spikes + 0.5));
  float turn = atan(uv.y, uv.x + 1e-6) / 6.2831853 + PLAY;
  float cell = floor(turn * n);
  float s = abs(fract(turn * n) - 0.5) * 2.0;
  float len = 1.0 - p_jitter * hash21(vec2(mod(cell + 64.0, 64.0), floor(PLAY * 91.0)));
  float edge = mix(p_inner, len, pow(1.0 - s, p_sharp)) * p_radius;
  float d = r - edge;

  // Three crisp concentric zones inside the burst: hot c1 core, c0 main body, bold c2 outer spike collar.
  // Fill the inner core disc directly so atan() derivatives at uv = (0,0) never create a centre speck.
  float rel = r / max(edge, 0.001);
  float bodyA = max(fillw(d, 0.22), fill(r - p_inner * p_radius * 0.72));
  float glowA = (1.0 - opaque) * EDGE * 0.65 * halo(max(d, 0.0), 0.14);
  float edgeMask = 1.0 - smoothstep(0.90, 0.99, r);
  float vis = mix(1.0, step(0.7 * px, p_radius), opaque);
  float cov = clamp(max(bodyA, glowA), 0.0, 1.0) * edgeMask * vis;

  float coreMix = 1.0 - smoothstep(mix(0.32, 0.42, opaque), mix(0.56, 0.46, opaque), rel);
  float collarMix = smoothstep(mix(0.60, 0.68, opaque), mix(0.78, 0.72, opaque), rel);
  vec3 col = mix(c0, c2, collarMix);
  col = mix(col, c1, coreMix);
  col = mix(c2, col, clamp(bodyA / max(cov, 0.001), 0.0, 1.0));
  return vec4(inked(col, d), cov);
}`,
});

/**
 * A two-tone bounce shockwave ring that expands and thins cleanly away in every theme. Squash horizontally via layer
 * size for a flat bounce ellipse. Paint with color 'primary' (inner rim), color2 'core' (hot crest), color3 'secondary'
 * (outer rim).
 */
export const stompRing = defineShape({
  name: 'stomp-ring',
  about:
    'A two-tone impact ring: c0 inner half, c1 bright highlight crest and c2 outer band. Thins cleanly to nothing ' +
    'in flat and pixel themes without ghosts or checkerboards.',
  params: {
    /** Ring radius in uv units. */
    radius: 0.72,
    /** Ring band thickness in uv units; thins to 0 to vanish cleanly. */
    width: 0.14,
    /** 1 for opaque flat/pixel themes, 0 for glowing soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float opaque = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Give the compressed axis enough coverage for one solid row.
  float w = max(0.5 * p_width, opaque * min(min(0.22, 0.7 * px), p_width * 3.2));
  float dr = r - min(p_radius, 0.947 - w);
  float d = abs(dr) - w;

  // Flat/pixel themes stay 100% opaque while thick enough to read unbroken, then vanish cleanly.
  float hardOn = step(0.008, p_width);
  float softA = max(fillw(d, 0.2), EDGE * 0.62 * halo(max(d, 0.0), w * 2.2 + 0.03));
  float flatA = stroke(dr, w) * hardOn;
  float edgeMask = 1.0 - smoothstep(0.92, 0.99, r);
  float cov = clamp(mix(softA, flatA, opaque), 0.0, 1.0) * edgeMask * step(0.002, w);

  float outerSide = smoothstep(-w * 0.25, w * 0.35, dr);
  float hot = (1.0 - opaque) * EDGE * 0.5 * (1.0 - clamp(abs(dr) / max(w, 0.001), 0.0, 1.0));
  vec3 col = mix(c0, c2, outerSide);
  col = mix(col, c1, hot);
  float inkD = d * max(1.0, 0.12 / max(w, 0.001));
  return vec4(inked(col, inkD), cov);
}`,
});

/**
 * A crisp curved cartoon rebound crescent that arches upward off a stomp bounce, giving unmistakable vertical spring
 * energy. Paint with color 'accent' (arc body), color2 'core' (bright crown), color3 'primary' (tapered tips).
 */
export const stompArc = defineShape({
  name: 'stomp-arc',
  about:
    'An upward-arching cartoon rebound crescent with tapered tips: c0 main arc, c1 bright centre crown and c2 tips. ' +
    'Animate radius and width for a snappy springy pop.',
  params: {
    /** Arc radius in uv units. */
    radius: 0.62,
    /** Peak arc thickness at top centre, in uv units. */
    width: 0.13,
    /** Half angular span around straight up (+y), in radians. */
    span: 1.05,
    /** 1 for opaque flat/pixel themes, 0 for luminous soft themes. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float opaque = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  // Angle measured from straight up (+y).
  float ang = abs(atan(uv.x, uv.y + 1e-6));
  float t = clamp(ang / max(p_span, 0.05), 0.0, 1.0);
  // Taper smoothly to pointed comic crescent tips at t = 1.
  float band = max(0.5 * p_width, opaque * min(0.7 * px, p_width * 3.2));
  float w = min(0.21, band) * (1.0 - t * t);
  float dr = r - p_radius;
  float dRadial = abs(dr) - w;
  float dAng = (ang - p_span) * max(r, 0.05);
  float d = max(dRadial, dAng);

  float hardOn = step(0.008, p_width) * step(ang, p_span);
  float softA = max(fillw(d, 0.18), EDGE * 0.58 * halo(max(d, 0.0), p_width * 1.4 + 0.025)) * (1.0 - smoothstep(p_span, p_span + 0.12, ang));
  float flatA = fillw(d, 0.1) * hardOn;
  float edgeMask = 1.0 - smoothstep(0.92, 0.99, r);
  float cov = clamp(mix(softA, flatA, opaque), 0.0, 1.0) * edgeMask * step(0.003, p_width);

  vec3 col = mix(c0, c2, t * 0.65);
  col = mix(col, c1, (1.0 - t) * (1.0 - clamp(abs(dr) / max(w, 0.001), 0.0, 1.0)) * 0.55);
  float inkD = d * max(1.0, 0.11 / max(p_width * 0.5, 0.001));
  return vec4(inked(col, inkD), cov);
}`,
});
