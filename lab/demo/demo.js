const entries = {
  streampulse: [
    'StreamPulse',
    'Смоделируйте сбой тестовой витрины. Проследите, как меняются время ответа и доступность.',
    'monitor',
    'startMonitor',
  ],
  flowcraft: [
    'FlowCraft',
    'Соберите процесс из шагов. Схема подскажет, где зациклился маршрут или потерялся переход.',
    'flow',
    'startFlow',
  ],
  linkscope: [
    'LinkScope Pro',
    'Соберите ссылку с метками кампании и проверьте статистику на тестовых переходах.',
    'links',
    'startLinks',
  ],
  pixelsync: [
    'PixelSync',
    'Рисуйте вместе в двух окнах одного браузера. Каждый штрих остаётся в истории.',
    'pixels',
    'startPixels',
  ],
  worldforge: [
    'WorldForge',
    'Создайте карту по ключу, измените ландшафт и сохраните свой мир в PNG.',
    'map',
    'startMap',
  ],
  mysql: [
    'MySQL с нуля на Mac',
    'Практикум по связям таблиц. Пройдите путь от первого ключа до запроса с JOIN.',
    'lessons',
    'startMysql',
  ],
  math: [
    'Курс по математике',
    'Попробуйте урок из браузерной демонстрации приложения для Mac.',
    'lessons',
    'showMath',
  ],
  night: [
    'NIGHTLINK',
    'Симулятор подключения к Mac. Настоящий экран и звук остаются на устройстве.',
    'lessons',
    'showNight',
  ],
  leaf: [
    'Leaf Reader',
    'Попробуйте режим чтения и закладки в браузерной версии для знакомства с приложением для Mac.',
    'lessons',
    'showLeaf',
  ],
  lighter: [
    'Легче',
    'Уменьшите вес фотографий. Обработка идёт в браузере, файлы остаются у вас.',
    'lighter',
    'startLighter',
  ],
  quote: [
    'Предложение',
    'Соберите смету и подготовьте предложение в PDF. Данные хранятся только до закрытия страницы.',
    'quote',
    'startQuote',
  ],
  plan: [
    'План работ',
    'Распределите задачи по этапам и назначьте сроки. Доска сохраняется в этом браузере.',
    'plan',
    'startPlan',
  ],
};
const demo = document.querySelector('#demo');
const feedback = document.querySelector('#feedback');
const project = new URLSearchParams(location.search).get('project') ?? 'streampulse';
function say(message) {
  feedback.textContent = message;
}
function store(id, initial, valid = () => true) {
  const key = `alex-rusin.portfolio.${id}.v1`;
  function read() {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return structuredClone(initial);
      const value = JSON.parse(raw);
      if (valid(value)) return value;
    } catch {}
    say('Не удалось прочитать данные браузера. Открыта начальная версия.');
    return structuredClone(initial);
  }
  function write(value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      say('Сохранение недоступно. Изменения видны только в этом окне.');
      return false;
    }
  }
  return { key, read, write };
}
function download(name, blob) {
  if (!blob) return say('Не удалось создать файл. Попробуйте ещё раз.');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = name;
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(label, fn, cls) {
  const b = el('button', label, cls);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
function saveJSON(name, data) {
  download(name + '.json', new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
}
const titleEl = document.querySelector('#title');
if (Object.hasOwn(entries, project)) {
  const [name, intro, file, start] = entries[project];
  document.title = `${name} — Алексей Русин`;
  titleEl.textContent = name;
  document.querySelector('#intro').textContent = intro;
  demo.dataset.project = project;
  import(`./${file}.js`)
    .then((module) => module[start](demo, { download, store, say, el, button, saveJSON }))
    .catch((error) => {
      console.error(error);
      demo.replaceChildren(
        el('p', 'Проект не загрузился. Проверьте подключение и повторите попытку.'),
        button('Повторить', () => location.reload()),
      );
    });
} else {
  titleEl.textContent = 'Проект не найден';
  say('Вернитесь в галерею по ссылке «Все проекты».');
}
