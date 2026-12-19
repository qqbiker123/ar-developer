import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zip } from './zip.mjs';

// Include only source files and the resources used by each project. A local
// build or its test fixtures must never become part of the public download.
const manifests = {
  leaf: [
    'LICENSE', 'Resources/Info.plist', 'Resources/Reader.js', 'Resources/Welcome.epub',
    'Resources/en.lproj/InfoPlist.strings', 'Resources/ru.lproj/InfoPlist.strings',
    'Scripts/build.sh', 'Scripts/ensure-test-build.sh', 'Scripts/make-icon.swift',
    'Scripts/make-fixtures.py', 'Scripts/make-test-pdf.swift',
    'Tests/run-tests.sh', 'Tests/run-renderer-tests.sh',
  ],
  math: [
    'Package.swift', 'build.sh', 'test.sh', 'Scripts/create-icon.swift',
    'Sources/LearningCore/Resources/lessons.json',
    'Tests/LearningCoreTests/LearningCoreTests.swift', 'Tests/LearningCoreTests/main.swift',
  ],
};
mkdirSync('public/downloads', { recursive: true });
for (const [id, resources] of Object.entries(manifests)) {
  const root = join('projects', id);
  const swift = readdirSync(join(root, 'Sources'), { recursive: true })
    .filter((name) => name.endsWith('.swift'))
    .map((name) => 'Sources/' + name.replaceAll('\\', '/'));
  if (!swift.length) throw new Error('Missing Swift source for ' + id);
  const files = Object.fromEntries(
    ['README.md', ...resources, ...swift].map((path) => [path, readFileSync(join(root, path))]),
  );
  writeFileSync('public/downloads/' + id + '-macos.zip', zip(files));
}
