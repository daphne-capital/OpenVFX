// The installed Node module and the optional offline preview share this ranking and play code.
// Keep this function self-contained. tools/quick.mjs embeds it in both files.
export function createLookup(readBundle, targets) {
  const aimed = new Set(targets.split(' '));
  const clean = s => s.normalize('NFKC').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
    .normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
  const cycles = e => ['loop', 'sustained', 'reactive'].includes(e.timing);
  const release = e => cycles(e) ? (e.release ?? 0.3) : 0;
  const label = e => `${e.id}  ${e.timing} ${+e.duration.toFixed(3)}s`;
  const colors = new Map(Object.entries({
    red:'#ff3030', orange:'#ff8800', yellow:'#ffff00', gold:'#ffd700', green:'#22dd55',
    cyan:'#00ffff', blue:'#0080ff', violet:'#8800ff', purple:'#9800ff', pink:'#ff66c4',
    white:'#ffffff', black:'#000000', silver:'#c0c0c0', teal:'#00b3b3', magenta:'#ff00ff',
    golden:'#ffd700', lime:'#bfff00', amber:'#ffbf00', turquoise:'#40e0d0', aqua:'#00ffff',
  }));
  // An adjective can request a look even when it isn't a keyword for the underlying effect.
  const styleAlias = new Map([['cartoon','toon'], ['pixelated','pixel']]);
  const styleId = w => styleAlias.get(w) ?? w;
  const colorNames = new Map();
  for (const [word, hex] of colors) if (!colorNames.has(hex)) colorNames.set(hex, word);
  const plainWord = w => styleAlias.get(w) ?? colorNames.get(colors.get(w)) ?? w;
  const alias = new Map(Object.entries({
    electric:'lightning', electrical:'lightning', electricity:'lightning', fiery:'fire', flaming:'fire',
    icy:'ice', frost:'ice', frozen:'ice', toxic:'poison', magical:'arcane',
  }));
  const optional = new Set(['a','an','the','and','of','for','with','on','vfx','effects','effect','activated','boost']);
  let catalog;

  function load() {
    if (catalog) return catalog;
    const v = readBundle();
    // Copy into this realm so callers can use ordinary arrays and do not get live definitions.
    const rows = Array.from(v.EFFECTS, e => {
      const names = [e.title, e.id, e.id.split('.')[1], e.category].map(clean);
      const keys = [...(e.events ?? []), ...Object.values(e.find ?? {}).flat()].map(clean);
      const parts = Array.from(v.describeEffect(e, v.neon).parts);
      const details = [...Object.keys(e.params ?? {}), ...Object.keys(e.variants ?? {}), ...parts];
      const index = list => new Set(list.flatMap(s => s.split(' ')));
      return { e, names, keys, parts, title: index(names), tags: index(keys), more: index(details.map(clean)), prose: index([clean(e.use)]) };
    });
    const ids = list => new Set(list.map(e => e.id));
    return catalog = { v, rows, themes: ids(v.THEMES), elements: ids(v.ELEMENTS) };
  }

  function info({ e, parts }) {
    const params = Object.entries(e.params ?? {}).map(([name, p]) => `${name}=${p.default} [${p.min},${p.max}]`);
    const variants = Object.keys(e.variants ?? {});
    const span = cycles(e) ? ' period, attack ' + (e.attack ?? 0.2) + 's, release ' + release(e) + 's' : '';
    return [label(e) + span + ', extent ' + e.extent + ' units', e.use,
      'parts  ' + parts.join(' '), params.length && 'params  ' + params.join('  '),
      variants.length && 'variants  ' + variants.join(' ')].filter(Boolean).join('\n');
  }

  function score(row, phrase, terms, topic, lib) {
    const { names, keys, title, tags, more, prose } = row;
    if (names.slice(0, 3).includes(phrase)) return 500 - names.indexOf(phrase) * 10;
    if (keys.includes(phrase)) return names[3] === phrase ? 455 : 450;
    // A colour or a theme changes the play. Prefer a direct match for what is being coloured.
    let points = names.slice(0, 3).includes(topic) ? 100 - names.indexOf(topic) * 10 : keys.includes(topic) ? 70 : 0;
    for (const token of terms) {
      const word = token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token;
      const matches = set => set.has(word) || set.has(token);
      if (matches(title)) points += 12;
      else if (matches(tags)) points += 8;
      else if (matches(more)) points += 4;
      else if (matches(prose)) points++;
      else if (row.e.elemental && lib.elements.has(alias.get(token) ?? token)) continue;
      else return 0;
    }
    return points;
  }

  // Keep the actual play and the pasted call together. Never execute query text.
  function call(e, words, { themes, elements, v }) {
    const values = ['x', 'y'], options = {};
    const put = (name, value, literal = JSON.stringify(value)) => {
      options[name] = value;
      values.push(name + ': ' + literal);
    };
    const target = aimed.has(e.id);
    if (target) values.push('target: [x + 120, y]');
    if (e.needs?.includes('text')) put('text', '+10', "'+10'");
    if (cycles(e)) put('hold', e.duration);
    const palette = [...new Set(words.map(w => colors.get(w)).filter(Boolean))].slice(0, 4);
    const style = words.map(styleId).find(w => themes.has(w));
    const element = words.map(w => alias.get(w) ?? w).find(w => elements.has(w));
    // An adjective picks a variant as its plain word does: 'golden' the 'gold' one, 'pixelated' the 'pixel' one.
    const said = [words, words.map(plainWord)].map(list => ' ' + list.join(' ') + ' ');
    const variant = Object.keys(e.variants ?? {}).find(name => said.some(s => s.includes(' ' + clean(name) + ' ')));
    if (palette.length) put('colors', palette);
    if (style) put('theme', v[style], 'OpenVFX.' + style);
    if (e.elemental && element) put('element', v[element], 'OpenVFX.' + element);
    if (variant) put('variant', variant);
    return {
      code: `fx.play('${e.id}', { ${values.join(', ')} });`, target,
      play: (fx, x, y) => fx.play(e.id, target ? { x, y, target: [x + 120, y], ...options } : { x, y, ...options }),
    };
  }

  function matches(query, limit) {
    if (typeof query !== 'string' || query.length > 200) throw new RangeError('Search accepts up to 200 characters.');
    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Use a positive integer limit.');
    const phrase = clean(query);
    if (!phrase && query !== '*') return [];
    const lib = load();
    const words = [...new Set(phrase.split(' '))];
    const subject = words.filter(w => !optional.has(w) && !colors.has(w) && !lib.themes.has(styleId(w)));
    const terms = subject.length ? subject : words;
    const topic = terms.join(' ');
    const scores = [];
    for (const row of lib.rows) {
      const exact = row.e.id === query.trim().toLowerCase();
      const points = exact ? Infinity : query === '*' ? 1 : score(row, phrase, terms, topic, lib);
      if (points) scores.push({ row, points });
    }
    return scores.sort((a, b) => b.points - a.points || a.row.e.id.localeCompare(b.row.e.id, 'en')).slice(0, limit)
      .map(({ row }) => ({ e: row.e, parts: row.parts, ...call(row.e, row.names.includes(phrase) ? [] : words, lib) }));
  }

  /** The top matches and their play calls. Pass '*' to list the installed effects. */
  function search(query, { limit = 3 } = {}) {
    return matches(query, limit).map(({ e, parts, code }) => ({
      id: e.id, title: e.title, timing: e.timing, duration: e.duration, code,
      attack: cycles(e) ? (e.attack ?? 0.2) : 0, release: release(e), extent: e.extent, parts: [...parts],
    }));
  }

  return { search, matches, info, label, cycles, release };
}
