import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { findBrowser, openPage } from './lib/browser.mjs';
import { bundle } from './lib/bundle.mjs';

let skip = false;
try { findBrowser(); } catch { skip = 'No headless browser installed'; }

test('gallery filters all cards but only observes nearby canvases for playback', { skip }, async () => {
  const script = await bundle('site/app.ts', { only: ['effects/explosion/blast.ts', 'effects/impact/hit-spark.ts'] });
  const style = readFileSync(new URL('../site/page.html', import.meta.url), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0];
  const html = `${style}<input id="q"><div id="wall">
    <article class="card" data-effect="explosion.blast" style="height:3000px"><canvas id="first"></canvas></article>
    <article class="card" data-effect="impact.hit-spark"><canvas id="last"></canvas></article></div>`;
  const { page, close, problems } = await openPage({ html, software: true });
  try {
    await page.evaluate(() => {
      const observe = IntersectionObserver.prototype.observe;
      IntersectionObserver.prototype.observe = function (target) {
        if (target instanceof HTMLCanvasElement) target.dataset.watched = 'yes';
        observe.call(this, target);
      };
    });
    await page.addScriptTag({ content: script });
    await page.waitForSelector('#first[data-watched]');
    assert.equal(await page.getAttribute('#last', 'data-watched'), null);
    await page.fill('#q', 'impact.hit-spark');
    await page.waitForSelector('#last[data-watched]');
    assert.equal(await page.isVisible('#first'), false);
    assert.deepEqual(problems, []);
  } finally { await close(); }
});
