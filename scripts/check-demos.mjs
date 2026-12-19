import { readFileSync, statSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../out/', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const ensure = (file) => assert(statSync(join(root, file)).size > 0, 'Empty ' + file);
const entries = read('lab/demo/demo.js');
const all = new Set();

for (const locale of ['', 'en/']) {
  const page = read(locale + 'index.html');
  const links = [...page.matchAll(/href="([^"]*\/lab\/[^"]*)"/g)].map(
    ([, href]) => new URL(href.replaceAll('&amp;', '&'), 'https://local.invalid'),
  );
  const ids = new Set();
  for (const link of links) {
    const path = link.pathname.slice(link.pathname.indexOf('lab/'));
    ensure(path + 'index.html');
    assert.equal(link.searchParams.get('from'), locale ? 'en' : null);
    const id = link.searchParams.get('project') || path.split('/')[1];
    if (path === 'lab/demo/') {
      assert.match(id, /^[a-z]+$/);
      assert.match(entries, new RegExp('^  ' + id + ':', 'm'));
    }
    ensure('work/' + id + '.webp');
    ensure('work/' + id + '-demo.jpg');
    ids.add(id);
  }
  assert.equal(links.length, ids.size, 'Duplicate demo link');
  if (locale) assert.deepEqual(ids, all, 'Language mismatch');
  else for (const id of ids) all.add(id);
}
for (const id of ['lighter', 'quote', 'plan']) {
  assert(all.has(id));
  ensure('work/' + id + '-mobile.jpg');
}
for (const app of ['demo', 'smm', 'yasno']) {
  const file = 'lab/' + app + '/index.html';
  for (const [, ref] of read(file).matchAll(/(?:src|href)="(\.\.?\/[^"#?]+)/g)) {
    if (!ref.endsWith('/')) ensure(join(dirname(file), ref));
  }
}
ensure('lab/assets/linkscope.jpg');
console.log(
  'Verified local demo links in RU and EN, screenshots and assets for',
  all.size,
  'projects.',
);
