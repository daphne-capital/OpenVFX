import { join } from 'node:path';
import { FIELD_PATH_NAMES } from '../../core/field-paths.ts';
import { ROOT } from './effects.mjs';

const routed = new WeakSet();
/** The preview and portable stages have no web server. Only named release pairs can be requested. */
export async function previewPaths(page, names) {
  if (!names) names = await page.evaluate(() => window.__stage.pathNames());
  if (!names.length) return;
  const origin = await servePaths(page);
  await page.evaluate(([names, url]) => (window.__stage ?? window.__bake).loadPaths(names, url), [names, origin]);
}

export async function servePaths(page) {
  const origin = 'https://paths.invalid';
  if (!routed.has(page)) {
    await page.route(`${origin}/**`, route => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!FIELD_PATH_NAMES.includes(/^([a-z]+)\.(bin|json)$/.exec(file)?.[1])) return route.abort();
      return route.fulfill({ path: join(ROOT, 'paths', file), headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    routed.add(page);
  }
  return origin;
}
