import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url);
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = req('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
export async function start(opt = {}) {
  const b = await pw.chromium.launch(), c = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opt }), p = await c.newPage(), errs = [];
  p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 400))); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 400)));
  p.on('request', r => /^https?:/.test(r.url()) && errs.push('NÄT ' + r.url()));
  await p.addInitScript(() => { try { delete window.showSaveFilePicker; delete Window.prototype.showSaveFilePicker; } catch { } });
  await p.goto(opt.url || 'file://' + join(ROOT, 'dist/rodpenna.html')); await p.waitForFunction(() => window.pdfjsLib && typeof cur === 'function' && cur()?.st.mk.size > 0, null, { timeout: 30000 }); await p.waitForTimeout(900);
  return { b, c, p, errs };
}
