import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { zip } from './zip.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const lab = join(root, 'public/lab');
const dest = join(root, 'public/downloads');
const site = 'https://qqbiker123.github.io/ar-developer/';
const read = (file) => readFileSync(file, 'utf8');

// Each description explains the scope of the browser version included.
const notes = {
  lighter: [
    'Сжимайте фотографии на своём устройстве. Для анимированных файлов сохраняется первый кадр.',
    'Compress photos on your device. Animated files use the first frame.',
  ],
  quote: [
    'Создайте смету и сохраните её через печать в PDF до закрытия страницы. Ссылка на доску ведёт в интернет.',
    'Create an estimate and print to PDF before closing the page. The board link opens online.',
  ],
  plan: [
    'Распределяйте задачи по этапам. Для резервного копирования сохраните доску в JSON.',
    'Move tasks between stages. Export the board as JSON to keep a backup.',
  ],
  streampulse: [
    'Демонстрация мониторинга с тестовыми событиями. Все показатели моделируются в браузере.',
    'This monitoring demo uses simulated events and metrics in the browser.',
  ],
  smm: [
    'Курс по продвижению в социальных сетях. Регулярно сохраняйте резервную копию прогресса.',
    'A social media marketing course. Back up your progress regularly.',
  ],
  pixelsync: [
    'Рисуйте в двух окнах одного браузера. Для синхронизации используйте локальный сервер.',
    'Draw in two windows in the same browser. Use the local server for synchronisation.',
  ],
  flowcraft: [
    'Соедините шаги в схему, проверьте переходы и сохраните работу в JSON.',
    'Connect steps, check transitions and save your flow as JSON.',
  ],
  linkscope: [
    'Соберите ссылку с метками кампании. Статистика показана на тестовых переходах.',
    'Build a campaign URL. The example statistics use simulated clicks.',
  ],
  worldforge: [
    'Сгенерируйте карту, отредактируйте ландшафт и сохраните изображение в PNG.',
    'Generate a map, edit its terrain and export a PNG.',
  ],
  yasno: [
    'Практикум по логике. Задания и история занятий хранятся в браузере.',
    'Logic practice with exercises and a learning history stored in your browser.',
  ],
  mysql: [
    'Пять учебных заданий по SQL. Подключение к базе данных не требуется.',
    'Five SQL exercises. No database connection is required.',
  ],
  leaf: [
    'Веб-демо ридера с образцом текста и закладками. Приложение для macOS в этот архив не входит.',
    'A browser demo of the reader with sample text and bookmarks. The Mac app is separate.',
  ],
  math: [
    'Веб-демо урока о координатах и наклоне прямой. Приложение для macOS в этот архив не входит.',
    'A browser lesson on coordinates and slope. The Mac app is separate.',
  ],
  night: [
    'Симулятор подключения к Mac. Захват экрана, звука и приложение для macOS в этот архив не входят.',
    'A connection simulator. The archive excludes the Mac app and does not capture your screen or audio.',
  ],
};

function readme(id, title, source) {
  const [ru, en] = notes[id];
  const smm = id === 'smm';
  const notice = smm ? 'source/THIRD_PARTY_NOTICES.txt' : 'fonts/onest-OFL.txt';
  return `# ${title}

Алексей Русин · [Портфолио / Portfolio](${site}#projects) · [GitHub](https://github.com/qqbiker123/ar-developer)

## Русский

${ru}

1. Распакуйте весь ZIP в отдельную папку.
2. Откройте **index.html** в этой папке двойным щелчком. Основные функции работают без интернета.
3. Для надёжного сохранения данных и при ограничениях браузера используйте локальный сервер. В терминале из этой папки выполните команду ниже. Нужен Python 3.

    ~~~sh
    python3 -m http.server 8000 --bind 127.0.0.1
    ~~~

4. Откройте [127.0.0.1:8000](http://127.0.0.1:8000/). Остановить сервер можно клавишами Ctrl+C.

Данные браузера зависят от адреса и профиля. При смене способа запуска они могут быть недоступны. Ссылки на портфолио требуют подключения к интернету.

${smm ? 'Код курса на React и TypeScript находится в папке **source/**. Установка зависимостей, запуск и проверка описаны в [source/README.md](source/README.md).' : 'Код проекта находится в **' + source + '**. Для проверки изменений в модулях запустите локальный сервер. При двойном щелчке используется готовая сборка **offline.js**.'}

## English

${en}

1. Extract the entire ZIP into its own folder.
2. Double-click **index.html**. The Russian-language interface runs offline.
3. For persistent storage or if the browser blocks local files, run the Python 3 command above from this folder, then open [127.0.0.1:8000](http://127.0.0.1:8000/). Press Ctrl+C to stop.

Browser storage is tied to the address and profile. Switching launch methods can change which data you see. Links to the portfolio require internet access.

${smm ? 'The **source/** folder contains the React and TypeScript code. See [source/README.md](source/README.md) for setup, testing and build instructions.' : 'Start with **' + source + '**. Use the local server to test changes to modules. Double-clicking uses the prebuilt **offline.js**.'}
${id === 'yasno' ? '' : '\nЛицензии сторонних компонентов / Third-party notices — ' + notice + '\n'}`;
}

// Do not recursively include build folders, local settings or dependencies.
function includeCourseSource(files) {
  const dir = join(root, 'projects/smm');
  const required = [
    'package.json',
    'pnpm-lock.yaml',
    'tsconfig.json',
    'vite.config.ts',
    'index.html',
    'README.md',
    'THIRD_PARTY_NOTICES.txt',
    'public/favicon.svg',
    'src/App.tsx',
    'src/AcademySearch.tsx',
    'src/core.ts',
    'src/main.tsx',
    'src/styles.css',
    'src/types.ts',
    'src/data/curriculum.ts',
    'src/data/practice.ts',
    'tests/core.test.ts',
  ];
  for (const path of ['LICENSE', 'LICENSE.txt']) {
    if (existsSync(join(dir, path))) required.push(path);
  }
  for (const path of required) {
    const file = join(dir, path);
    assert(lstatSync(file).isFile(), 'Invalid SMM source: ' + path);
    files['source/' + path] = readFileSync(file);
  }
}

// Keep only the selected entry in the shared demo launcher so that even an
// address with no query string loads exactly one module, including in file://.
function launcher(id) {
  const source = read(join(lab, 'demo/demo.js'));
  const entry = source.match(new RegExp('^  ' + id + ': \\[[^\\]]+\\],', 'm'));
  assert(entry, 'No launcher for ' + id);
  const [title, , module] = [...entry[0].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.match(module, /^[a-z-]+$/);
  const main = source
    .replace(/^const entries = \{[\s\S]+?^\};/m, 'const entries = {\n' + entry[0] + '\n};')
    .replace(/^const project = .*;$/m, "const project = '" + id + "';")
    .replace('const [name, intro, file, start]', 'const [name, intro, , start]')
    .replace('import(`./${file}.js`)', "import('./" + module + ".js')");
  assert(main.includes("import('./" + module + ".js')"), 'Unexpected launcher format');
  return { title, main, source: module + '.js' };
}

async function packageDemo(id) {
  const files = {};
  const course = id === 'smm' || id === 'yasno';
  const base = join(lab, course ? id : 'demo');
  const app = course
    ? { title: id === 'smm' ? 'SMM Academy' : 'Ясно', source: 'app.js' }
    : launcher(id);

  let html = read(join(base, 'index.html'));
  const entry = html.match(/<script type="module"[^>]+src="\.\/([^"]+\.js)"/)?.[1];
  assert(entry, 'No script entry for ' + id);
  html = html
    .replace(/^\s*<(?:script [^>]+><\/script>|link rel="modulepreload"[^>]*>)/gm, '')
    .replaceAll(' crossorigin', '')
    .replaceAll('../../#', site + '#')
    .replace(
      '</body>',
      `  <script>
      // Local files use the bundled version. Over HTTP, load editable modules.
      if (location.protocol === 'file:') {
        const bundle = document.createElement('script');
        bundle.src = './offline.js';
        document.body.append(bundle);
      } else {
        import('./${entry}');
      }
    </script>
  </body>`,
    );

  if (!course) {
    const css =
      {
        flowcraft: 'flow',
        linkscope: 'links',
        pixelsync: 'editors',
        worldforge: 'editors',
      }[id] ?? 'projects';
    html = html.replace(/^.*<link rel="stylesheet" href="\.\/(\w+)\.css".*$/gm, (link, name) =>
      name === 'demo' || name === css ? link : '',
    );
    for (const font of ['fonts/onest.woff2', 'fonts/onest-OFL.txt']) {
      files[font] = readFileSync(join(root, 'public', font));
    }
  }
  if (id === 'linkscope')
    files['assets/linkscope.jpg'] = readFileSync(join(lab, 'assets/linkscope.jpg'));
  if (id === 'smm') includeCourseSource(files);
  for (const [, path] of html.matchAll(/<link [^>]*href="\.\/([\w./-]+\.(?:css|svg))"/g)) {
    files[path] = read(join(base, path)).replaceAll('../../fonts/', './fonts/');
  }
  assert(html.includes('offline.js') && !html.includes('../return.js'));
  files['index.html'] = html.replace(/\n{2,}/g, '\n');
  files['README.md'] = readme(id, app.title, app.source);

  // The bundler's dependency graph doubles as the list of source modules to
  // include. Never copy unrelated applications or external package contents.
  const bundle = await build({
    absWorkingDir: base,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    charset: 'utf8',
    target: 'es2022',
    minify: true,
    plugins: [
      {
        name: 'standalone',
        setup(ctx) {
          ctx.onLoad({ filter: /\.js$/ }, ({ path }) => {
            const key = relative(base, path).split(sep).join('/');
            assert.match(key, /^(?:[\w-]+\/)*[\w-]+\.js$/);
            assert(lstatSync(path).isFile());
            let code = key === 'demo.js' ? app.main : read(path);
            code = code
              .replace('href="?project=plan"', `href="${site}lab/demo/?project=plan"`)
              .replace('../assets/linkscope.jpg', './assets/linkscope.jpg')
              .replace(
                'href="../" data-portfolio-back',
                `href="${site}#projects" data-portfolio-back`,
              )
              .replace('href:"../"', `href:"${site}#projects"`)
              .replace(
                'location.origin+location.pathname',
                'location.protocol==="file:"?"index.html (из той же папки)":location.origin+location.pathname',
              );
            files[key] = code;
            return { contents: code, resolveDir: dirname(path) };
          });
        },
      },
    ],
  });
  files['offline.js'] = bundle.outputFiles[0].contents;
  if (id !== 'smm') assert(files[app.source], 'Missing source ' + app.source);
  writeFileSync(join(dest, id + '.zip'), zip(files));
  return { title: app.title, files };
}

const groups = {
  'Для работы': {
    lighter: 'Сжать и сравнить фотографии',
    quote: 'Рассчитать смету и сохранить PDF',
    plan: 'Распределить задачи по этапам',
    flowcraft: 'Связать шаги в схему',
  },
  'Графика и аналитика': {
    pixelsync: 'Рисовать пикселями в двух окнах',
    worldforge: 'Создать карту и скачать PNG',
    linkscope: 'Добавить метки к ссылке',
    streampulse: 'Проследить за учебным сбоем',
  },
  Обучение: {
    smm: 'Освоить продвижение в соцсетях',
    yasno: 'Потренировать логику',
    mysql: 'Решить пять заданий по SQL',
  },
  'Веб-демо приложений для Mac': {
    leaf: 'Читать фрагмент с закладками',
    math: 'Разобрать наклон прямой',
    night: 'Попробовать симулятор подключения',
  },
};

function collection(apps) {
  const files = {};
  const links = Object.values(groups).flatMap(Object.keys);
  assert.deepEqual([...links].sort(), Object.keys(apps).sort(), 'Check menu and project IDs');
  for (const asset of ['fonts/onest.woff2', 'fonts/onest-OFL.txt', 'mark.svg', 'knot.webp']) {
    files['assets/' + asset.replace('fonts/', '')] = readFileSync(join(root, 'public', asset));
  }
  for (const [id, app] of Object.entries(apps)) {
    files[`assets/${id}.webp`] = readFileSync(join(root, 'public/work', id + '.webp'));
    for (const [path, original] of Object.entries(app.files)) {
      // Navigation in the collection stays local in both offline.js and editable modules.
      let content = original;
      if (path === 'index.html' || path.endsWith('.js')) {
        content = Buffer.from(original)
          .toString('utf8')
          .replaceAll(site + '#projects', '../index.html#' + id)
          .replaceAll(site + 'lab/demo/?project=plan', '../plan/index.html');
      }
      if (path === 'README.md') {
        content = original
          .replace(
            'Ссылка на доску ведёт в интернет.',
            'Ссылка на доску открывает соседний проект.',
          )
          .replace('The board link opens online.', 'The board link opens a local project.')
          .replace('из этой папки выполните', 'из корня всей коллекции выполните')
          .replace('above from this folder', 'above from the root of the collection');
      }
      files[id + '/' + path] = content;
    }
  }

  const sections = Object.entries(groups).map(([title, projects]) => {
    const rows = Object.entries(projects).map(
      ([id, description]) => `<li>
          <a id="${id}" href="./${id}/index.html">
            <img src="./assets/${id}.webp" width="96" height="60" alt="" />
            <span><strong>${apps[id].title}</strong><small>${description}</small></span>
          </a>
        </li>`,
    );
    return `<section>
        <h2>${title}</h2>
        <ul role="list">
          ${rows.join('\n          ')}
        </ul>
      </section>`;
  });
  files['index.html'] = read(join(root, 'scripts/offline-index.html'))
    .replace('<!-- COUNT -->', String(links.length))
    .replace('<!-- GROUPS -->', sections.join('\n      '));
  files['README.md'] = `# Веб-проекты Алексея Русина

Распакуйте архив целиком. Дважды нажмите **index.html** в корне папки и выберите проект. Ссылка «Все проекты» возвращает к списку. В каждой папке проекта есть отдельный README.md с инструкцией и описанием кода.

## English

Extract the entire archive. Double-click **index.html** in the top-level folder and choose a project. Use “Все проекты” to return to the menu. The interfaces are in Russian. Every project contains a bilingual README.md with setup and source information.
`;
  writeFileSync(join(dest, 'web-projects.zip'), zip(files));
}

mkdirSync(dest, { recursive: true });
const apps = {};
for (const id of Object.keys(notes)) apps[id] = await packageDemo(id);
collection(apps);
console.log('Packaged', Object.keys(notes).length, 'browser projects and the offline collection.');
