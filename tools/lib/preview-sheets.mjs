import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Serve only the local sheet pair(s) requested by the stage's loadThemeSheets. No disk paths in the page. */
export async function previewSheets(page, directory, theme) {
  const origin = 'https://sheets.invalid';
  await page.route(`${origin}/**`, (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (!/^[a-z][a-z0-9-]*\.(json|png)$/.test(name)) return route.abort();
    const path = resolve(directory, name);
    const headers = { 'Access-Control-Allow-Origin': '*' };
    return route.fulfill(existsSync(path) ? { path, headers } : { status: 404, headers });
  });
  const names = await page.evaluate(([t, url]) => window.__stage.loadSheets(t, url), [theme, origin]);
  if (!names.length) throw new Error('--sheets needs a theme that names sheets');
  console.log(`Baked particles: ${names.join(', ')}`);
}
