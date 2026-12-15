// The go/no-go test for tools/opengames-check.mjs: every effect, in every theme, drawn by the engine host inside a
// proof game, against OpenVFX's own renderer drawing the same moment. Each function here runs in the game's page
// (page.evaluate), where the game's probe is window.__openvfxProof and the reference is window.OpenVfxRef.

/**
 * In the page: for each theme and effect, mount a fresh host, frame the camera on the effect, play it and capture
 * the engine's picture at the chosen ticks; compare each with the reference. Returns numbers and one sheet per theme.
 */
export async function matchInPage(job) {
  const P = window.__openvfxProof;
  const G = window.__GAME__;
  const R = window.OpenVfxRef;
  const out = { rows: [], sheets: {} };
  const ids = job.effects;
  const step = () => G.step(1 / 60);
  for (const theme of job.themes) {
    R.sheetBegin(ids.length, job.samples * 3, job.cellW, job.cellH,
      `${job.stage} / ${theme}: per moment, reference over the engine's own picture | engine | difference x8`);
    for (let row = 0; row < ids.length; row += 1) {
      const id = ids[row];
      const def = R.effects.find((e) => e.id === id);
      const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
      const stopAt = cyclic ? Math.max(def.duration * 2, 1.2) : null;
      const total = cyclic ? stopAt + def.release : def.duration;
      const ticks = [];
      for (let i = 0; i < job.samples; i += 1) {
        const tick = Math.round((0.012 + ((total - 0.02) * i) / Math.max(1, job.samples - 1)) * 60);
        if (!ticks.includes(tick)) ticks.push(tick);
      }
      P.mount({ theme, feel: job.feel, sound: false, lights: false });
      if (job.hostile && P.hostile) P.hostile(true);
      // Post off: in 3D a zero bloom makes the stage draw straight to the screen with no composer (2D reads its
      // scene target before the post chain anyway, and Canvas 2D has none).
      if (P.bloom) P.bloom(0);
      for (let k = 0; k < 3; k += 1) step();
      // The camera is framed on the effect, so its whole extent is on screen and well sampled.
      const at = P.frameEffect(def.extent * P.stats().unit);
      const play = { ...at, seed: 1, intensity: 1, rotation: 0, text: '+25', ...(stopAt === null ? {} : { hold: stopAt }) };
      P.play(id, play);
      const samples = [];
      const last = ticks[ticks.length - 1] ?? 0;
      let col = 0;
      for (let k = 0; k <= last; k += 1) {
        const want = ticks.includes(k);
        if (want) P.arm();
        step();
        if (!want) continue;
        const c = P.capture;
        const s = P.stats();
        if (!c) {
          samples.push({ tick: k, missing: true });
          continue;
        }
        const refJob = {
          effect: id, theme, unit: s.unit, seed: s.seed, density: s.density, reducedMotion: s.reduced, yDown: s.yDown,
          sceneImage: s.sceneImage, play, startTime: P.startTime, times: [...P.times], viewProj: c.viewProj,
          width: c.width, height: c.height, dpr: c.dpr, view: c.view, antialias: c.antialias === true,
          projection: c.projection, world: c.world, before: c.before,
        };
        const ref = R.reference(refJob);
        const d = R.compare(c.before, c.after, ref, c.width, c.height);
        const age = (P.times.length > 0 ? P.times[P.times.length - 1] : P.startTime) - P.startTime;
        // A 3D miss is drawn once more by OpenVFX's own three.js renderer outside the engine: if the engine matches
        // that, the miss is a difference between OpenVFX's two renderers, not in how the engine hosts them.
        const miss = d.mad > job.maxMad || d.over16 > job.maxOver16;
        const R3 = window.OpenVfxRefThree;
        const own = miss && c.projection && R3 ? R.compare(c.before, c.after, R3.referenceThree(refJob), c.width, c.height) : null;
        samples.push({ tick: k, age: +age.toFixed(4), ...d, ...(own ? { threeMad: own.mad, threeOver16: own.over16, threeMax: own.max } : {}) });
        if (col < job.samples) {
          R.sheetCell(row, col * 3, 'expected', c.before, c.after, ref, c.width, c.height);
          R.sheetCell(row, col * 3 + 1, 'engine', c.before, c.after, ref, c.width, c.height);
          R.sheetCell(row, col * 3 + 2, 'diff', c.before, c.after, ref, c.width, c.height);
          col += 1;
        }
      }
      const seen = samples.filter((x) => !x.missing && x.footprint > 0);
      const worst = (key) => seen.reduce((m, x) => (x[key] === undefined ? m : Math.max(m, x[key])), 0);
      const row0 = {
        stage: job.stage, theme, effect: id, samples,
        mad: worst('mad'), over16: worst('over16'), max: worst('max'), peak: worst('peak'),
        visible: seen.length, missing: samples.filter((x) => x.missing).length,
        ...(seen.some((x) => x.threeMad !== undefined)
          ? { threeMad: worst('threeMad'), threeOver16: worst('threeOver16'), threeMax: worst('threeMax') }
          : {}),
      };
      R.sheetLabel(row, `${id}\nMAD ${row0.mad.toFixed(2)}  >16 ${(row0.over16 * 100).toFixed(2)}%`);
      out.rows.push(row0);
    }
    out.sheets[theme] = R.sheetEnd();
  }
  return out;
}
