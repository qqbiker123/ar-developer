import { readFileSync, statSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../out/', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const ensure = (file) => assert(statSync(join(root, file)).size > 0, 'Empty ' + file);
const entries = read('lab/demo/demo.js');
const all = new Set();
const images = new Map([
  ['leaf', 'leaf-reader.dmg'],
  ['math', 'math-course.dmg'],
]);
const checksums = read('mac/SHA256SUMS.txt').trim().split('\n');
assert.equal(checksums.length, images.size);
for (const name of images.values()) {
  const dmg = readFileSync(join(root, 'mac', name));
  assert.equal(dmg.subarray(-512, -508).toString(), 'koly', name);
  const digest = createHash('sha256').update(dmg).digest('hex');
  assert(checksums.includes(digest + '  ' + name), 'Invalid checksum for ' + name);
}

for (const locale of ['', 'en/']) {
  const page = read(locale + 'index.html');
  const links = [...page.matchAll(/href="(\/[^"]*?lab\/[^"]*)"/g)].map(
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
  assert.equal(ids.size, 14);
  const files = [...page.matchAll(/href="([^"]*\/downloads\/([a-z-]+)\.zip)"/g)];
  const collection = files.findIndex(([, , id]) => id === 'web-projects');
  assert.notEqual(collection, -1);
  files.splice(collection, 1);
  ensure('downloads/web-projects.zip');
  const github = [
    ...page.matchAll(
      /href="https:\/\/github.com\/qqbiker123\/ar-developer\/(?:tree|blob)\/main\/([^"#]+)(?:#[^"]+)?"/g,
    ),
  ];
  const apps = [...page.matchAll(/href="[^"]*\/mac\/([a-z-]+\.dmg)"/g)].map(([, name]) => name);
  assert.deepEqual(apps, [...images.values()]);
  assert.equal(files.length + apps.length, ids.size);
  assert.equal(github.length, ids.size);
  assert.deepEqual(new Set([...files.map(([, , id]) => id), ...images.keys()]), ids);
  for (const [, path] of github) assert(statSync(path).size > 0 || statSync(path).isDirectory());
  for (const id of [...ids, 'math-macos', 'leaf-macos']) {
    const file = 'downloads/' + id + '.zip';
    const zip = readFileSync(join(root, file));
    assert.equal(zip.readUInt32LE(0), 0x04034b50, file);
    assert(zip.includes('README.md'), file);
    assert(zip.includes(id.endsWith('-macos') ? '.swift' : 'index.html'), file);
  }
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
