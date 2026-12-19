import { defineShape } from '../core/define.ts';

// Three passes share the same paper fibres. In particular the fire is still a
// hollow, card-sized border when the host supplies the face of the card.
export const cardCinder = defineShape({
  name: 'discard-card-cinder',
  about: 'A diamond playing card, its scorched cut edge and the flames lapping off that edge.',
  params: { passId: 0, span: 0.44, depth: 0.14, heat: 0.045, tongue: 0.2, travel: 0.4, grain: 0, clock: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 side = vec2(p_span, 0.62);
    vec2 box = abs(uv) - side + 0.057;
    float paper = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.057;
    vec2 fibre = uv + vec2(p_grain, 7.0);
    float rough = 0.63 * vnoise(fibre * 9.0) + 0.37 * vnoise(fibre * 29.0);
    // Ignition splits at the foot, climbs the long sides and meets at the crown.
    float path = (uv.y + 0.62 + 0.36 * abs(uv.x) + 0.13 * uv.x) / 1.43;
    float lead = p_travel - path + 0.26 * (rough - 0.5);
    float catchUp = smoothstep(-0.1, 0.09, lead);
    float bite = p_depth * smoothstep(0.0, 0.85, lead) * (0.13 + 1.25 * rough);
    float burnIn = smoothstep(0.61, 0.99, U) * (0.45 + 0.22 * rough);
    float edge = paper + bite + burnIn * (p_passId < 0.5 ? 1.0 : smoothstep(0.055, 0.13, p_depth));
    float cool = smoothstep(0.58, 1.0, U);
    float die = smoothstep(0.0, 0.19, 1.0 - U - 0.19 * rough);
    float lit = catchUp * die;
    if (p_passId < 0.5) {
      // A sombre face with a double keyline and opposing corner pips.
      vec2 pip = abs(uv - sign(uv.y) * vec2(0.082 - p_span, 0.515));
      float corners = pip.x * 1.35 + pip.y - 0.051;
      float suit = dot(abs(uv), vec2(1.48, 1.0));
      float key = max(stroke(paper + 0.043, 0.013), stroke(paper + 0.145, 0.009));
      float printMark = max(fillw(corners, 0.04), fillw(suit - 0.167, 0.1));
      float trim = max(key, stroke(suit - 0.218, 0.018));
      // Alternating facets carry the palette even against a bright table.
      float facet = abs(uv.x) * 0.82 + abs(uv.y) * 0.62;
      float inlay = max(stroke(facet - 0.245, 0.074), stroke(paper + 0.095, 0.061));
      vec3 face = mix(c1, c2, inlay) * (0.84 + 0.15 * rough + 0.04 * uv.y);
      face = mix(face, c0, trim);
      face = mix(face, c2, printMark);
      face = mix(face, c1 * 0.22, stroke(suit - 0.098, 0.027));
      float soot = smoothstep(-0.13, -0.012, edge + 0.09 * (rough - 0.5)) * catchUp;
      face *= (1.0 - 0.88 * soot) * (1.0 - 0.8 * cool);
      return vec4(inked(face, edge), fillw(edge, 0.09));
    }
    // Sample along the nearest edge so a broad lick stays attached at its root.
    float lift = max(paper, 0.0) * smoothstep(0.0, 0.09, abs(uv.x) - side.x + 0.08);
    vec2 foot = clamp(uv - vec2(0.0, lift * 0.84), -side, side);
    vec2 draft = vec2(foot.x * 12.0 + foot.y * 8.0 + p_grain, uv.y * 3.0 - p_clock);
    draft.x += 0.95 * vnoise(draft * 0.66) + 0.9 * max(paper, 0.0);
    float tip = vnoise(draft) * 0.72 + vnoise(2.7 * draft) * 0.28;
    float hot = lit * (0.62 + 0.67 * tip);
    if (p_passId > 1.5) {
      float reach = p_tongue * (0.61 + 0.39 * smoothstep(-0.6, 0.6, uv.y));
      float lengthOut = reach * hot * smoothstep(0.29, 0.83, tip);
      float lick = max(edge - lengthOut, -edge - 0.008);
      float band = max(lick, (0.07 - hot) * 0.32);
      vec3 flame = mix(c1, c0, smoothstep(0.04, 0.82, tip));
      flame = mix(flame, c2, 1.0 - smoothstep(0.0, 0.068, edge));
      return vec4(inked(flame, band * 2.5), fillw(band, 0.087));
    }
    float radius = p_heat * hot;
    float seam = abs(edge + radius * 0.23);
    float rim = max(seam - radius, (0.04 - lit) * 0.48);
    vec3 coal = mix(c1, c0, 1.0 - smoothstep(0.29, 1.0, seam / max(radius, 0.001)));
    coal = mix(coal, c2, 1.0 - smoothstep(0.07, 0.45, seam / max(radius, 0.001)));
    float a = fillw(rim, 0.062);
    if (EDGE > 0.2) a = max(a, hot * 0.46 * halo(seam, 0.12));
    return vec4(coal, a);
  }`,
});
