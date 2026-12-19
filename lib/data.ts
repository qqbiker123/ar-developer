export type Lang = 'ru' | 'en';
export type Group = 'web' | 'learn' | 'mac' | 'tools';
type Text = Record<Lang, string>;
const pair = (ru: string, en: string): Text => ({ ru, en });
export const asset = (path: string) => (process.env.NEXT_PUBLIC_BASE_PATH || '') + path;
export const sourceUrl = 'https://github.com/qqbiker123/ar-developer';
export const contacts = {
  Telegram: 'https://t.me/yourmomismycardi0',
  VK: 'https://vk.ru/xxxgod7',
  MAX: 'https://max.ru/u/f9LHodD0cOI-TpPeQAcjIq-MwcA8jpeM5eQM-uVgnmIxDhAj8MUqMpoR2_w',
  GitHub: 'https://github.com/qqbiker123',
};
export type Project = {
  id: string;
  title: Text;
  groups: Group[];
  kind: Text;
  purpose: Text;
  contribution: Text;
  tech: string[];
  url: string;
  webSource?: string;
  macApp?: { file: string; version: string };
  action: Text;
  pictures: string[];
};
// The Next development server needs explicit filenames for public subdirectories.
const lab = (name: string) =>
  asset('/lab/' + name + '/' + (process.env.NODE_ENV === 'development' ? 'index.html' : ''));
const demo = (id: string) => lab('demo') + '?project=' + id;
const launch = pair('Открыть демо', 'Try demo');
const images = (id: string) => [id + '.webp', id + '-demo.jpg', id + '.jpg'];

export const projects: Project[] = [
  {
    id: 'dominica',
    title: pair('Доминика', 'Dominica'),
    groups: ['web'],
    kind: pair('Сайт магазина', 'Retail website'),
    purpose: pair(
      'Магазин женской одежды в Адлере. На сайте можно подобрать образ и собрать вещи для примерки.',
      'A womenswear store in Adler. Visitors can browse outfits and pick pieces to try on in store.',
    ),
    contribution: pair(
      'Разработал витрину с фотографиями образов, избранное и подбор вещей для примерки. Адаптировал страницы для телефона.',
      'I built the lookbook, favourites and fitting selection, including the mobile layout.',
    ),
    tech: ['HTML', 'CSS', 'JavaScript', 'AVIF'],
    url: 'https://dominicaadler.ru/',
    action: pair('Открыть сайт', 'Visit site'),
    pictures: ['dominica.jpg', 'dominica-mobile.jpg'],
  },
  {
    id: 'lighter',
    title: pair('Легче', 'Lighter'),
    groups: ['web', 'tools'],
    kind: pair('Сжатие фотографий', 'Image optimiser'),
    purpose: pair(
      'Подготовьте до 12 изображений для сайта или каталога. Сравните качество до и после сжатия и скачайте файлы одним архивом.',
      'Prepare up to 12 images for a website or catalogue. Compare image quality before and after compression and download a single archive.',
    ),
    contribution: pair(
      'Добавил обработку в браузере, ползунок сравнения, выбор формата и сборку ZIP. Фотографии остаются на устройстве.',
      'I implemented browser-based processing, a comparison slider, format selection and ZIP export. Photos stay on the device.',
    ),
    tech: ['JavaScript', 'Canvas', 'WebP', 'Blob', 'ZIP'],
    url: demo('lighter'),
    webSource: 'blob/main/public/lab/demo/lighter.js',
    action: pair('Сжать фото', 'Optimise photos'),
    pictures: ['lighter.webp', 'lighter-demo.jpg', 'lighter-mobile.jpg'],
  },
  {
    id: 'quote',
    title: pair('Предложение', 'Proposal'),
    groups: ['web', 'tools'],
    kind: pair('Смета для клиента', 'Project estimate'),
    purpose: pair(
      'Перечислите работы, задайте цены и скидку. Предложение можно распечатать или сохранить в PDF.',
      'List the work, set rates and apply a discount. Print a proposal or save it as a PDF.',
    ),
    contribution: pair(
      'Сделал расчёт и предпросмотр, вёрстку для печати на A4 и перенос названий работ в планировщик через JSON.',
      'I implemented live totals, A4 print styles and JSON export of task names for the project board.',
    ),
    tech: ['JavaScript', 'HTML', 'CSS', 'Intl.NumberFormat', 'JSON'],
    url: demo('quote'),
    webSource: 'blob/main/public/lab/demo/quote.js',
    action: pair('Составить смету', 'Create estimate'),
    pictures: ['quote.webp', 'quote-demo.jpg', 'quote-mobile.jpg'],
  },
  {
    id: 'plan',
    title: pair('План работ', 'Project board'),
    groups: ['web', 'tools'],
    kind: pair('Доска задач', 'Task planner'),
    purpose: pair(
      'Разложите задачи по этапам, задайте сроки и перенесите доску на другое устройство через файл.',
      'Organise tasks by stage, set deadlines and move a board between devices using a file.',
    ),
    contribution: pair(
      'Сделал перетаскивание и доступный с клавиатуры выбор этапа, отметки просроченных задач, отмену и обмен через JSON.',
      'I built drag and drop, keyboard-accessible stage controls, overdue indicators, undo and JSON import and export.',
    ),
    tech: ['JavaScript', 'Drag and Drop', 'localStorage', 'JSON'],
    url: demo('plan'),
    webSource: 'blob/main/public/lab/demo/plan.js',
    action: pair('Открыть доску', 'Open board'),
    pictures: ['plan.webp', 'plan-demo.jpg', 'plan-mobile.jpg'],
  },
  {
    id: 'streampulse',
    title: pair('StreamPulse', 'StreamPulse'),
    groups: ['web'],
    kind: pair('Мониторинг сервисов', 'Service monitoring'),
    purpose: pair(
      'Панель для проверки доступности сервисов и времени ответа. В демо можно воспроизвести сбой и восстановление.',
      'A dashboard for uptime and response times. Simulate an outage and bring the service back online.',
    ),
    contribution: pair(
      'Сделал панель состояния и журнал инцидентов. В браузерной версии добавил переключение сценариев и сохранение истории проверок.',
      'I built the status panel and incident log. In the browser demo I added scenario controls and saved check history.',
    ),
    tech: ['JavaScript', 'DOM', 'localStorage', 'JSON'],
    url: demo('streampulse'),
    webSource: 'blob/main/public/lab/demo/monitor.js',
    action: launch,
    pictures: images('streampulse'),
  },
  {
    id: 'smm',
    title: pair('SMM Academy', 'SMM Academy'),
    groups: ['learn', 'web'],
    kind: pair('Образовательная платформа', 'Learning platform'),
    purpose: pair(
      '60 уроков по продвижению в социальных сетях с практическими заданиями и тренажёром рабочих ситуаций.',
      '60 social media marketing lessons with assignments and a workplace simulator.',
    ),
    contribution: pair(
      'Собрал уроки в последовательный курс, связал задания с тренажёром и реализовал сохранение прогресса в браузере.',
      'I organised the curriculum, connected the exercises to a simulator and implemented local progress tracking.',
    ),
    tech: ['React', 'TypeScript', 'JavaScript', 'CSS'],
    url: lab('smm'),
    webSource: 'tree/main/projects/smm',
    action: pair('Открыть курс', 'Open course'),
    pictures: images('smm'),
  },
  {
    id: 'pixelsync',
    title: pair('PixelSync', 'PixelSync'),
    groups: ['web'],
    kind: pair('Совместный редактор', 'Shared pixel editor'),
    purpose: pair(
      'Пиксельный холст с историей изменений. В демо рисунок синхронизируется между окнами одного браузера.',
      'A shared pixel canvas with edit history. The demo syncs drawings across windows in the same browser.',
    ),
    contribution: pair(
      'Реализовал рисование по клеткам, обмен изменениями между окнами и экспорт готовой картинки в PNG.',
      'I built the drawing grid, cross-window synchronisation and PNG export.',
    ),
    tech: ['JavaScript', 'Canvas', 'BroadcastChannel', 'IndexedDB'],
    url: demo('pixelsync'),
    webSource: 'blob/main/public/lab/demo/pixels.js',
    action: launch,
    pictures: images('pixelsync'),
  },
  {
    id: 'flowcraft',
    title: pair('FlowCraft', 'FlowCraft'),
    groups: ['web'],
    kind: pair('Редактор схем', 'Flowchart editor'),
    purpose: pair(
      'Редактор для схемы обработки заявок. Можно изменить этапы и найти ошибки в переходах.',
      'A request flow editor for changing steps and finding errors in transitions.',
    ),
    contribution: pair(
      'Сделал редактирование блоков, проверку связей и выгрузку описания процесса в JSON.',
      'I implemented block editing, link validation and JSON export.',
    ),
    tech: ['JavaScript', 'JSON', 'localStorage'],
    url: demo('flowcraft'),
    webSource: 'blob/main/public/lab/demo/flow.js',
    action: launch,
    pictures: images('flowcraft'),
  },
  {
    id: 'linkscope',
    title: pair('LinkScope Pro', 'LinkScope Pro'),
    groups: ['web'],
    kind: pair('Аналитика ссылок', 'Link analytics'),
    purpose: pair(
      'Конструктор ссылок с UTM-метками. В демо можно проверить статистику на тестовых переходах.',
      'Build campaign URLs with UTM tags and explore the click log with simulated visits.',
    ),
    contribution: pair(
      'Переработал навигацию и формы, адаптировал панель под телефон. В демо добавил регистрацию тестовых переходов.',
      'I redesigned navigation and forms, adapted the dashboard for mobile and added simulated visits to the demo.',
    ),
    tech: ['HTML', 'CSS', 'JavaScript'],
    url: demo('linkscope'),
    webSource: 'blob/main/public/lab/demo/links.js',
    action: launch,
    pictures: images('linkscope'),
  },
  {
    id: 'worldforge',
    title: pair('WorldForge', 'WorldForge'),
    groups: ['web'],
    kind: pair('Генератор карт', 'Map generator'),
    purpose: pair(
      'Редактор ландшафтов, который создаёт карту мира по заданному числу. Одинаковое число даёт одинаковую карту.',
      'A landscape editor that generates a world from a number. The same seed reproduces the same map.',
    ),
    contribution: pair(
      'Реализовал генерацию карты, ручное изменение биомов и экспорт результата.',
      'I implemented map generation, manual biome editing and export.',
    ),
    tech: ['JavaScript', 'Canvas', 'PNG'],
    url: demo('worldforge'),
    webSource: 'blob/main/public/lab/demo/map.js',
    action: launch,
    pictures: images('worldforge'),
  },
  {
    id: 'yasno',
    title: pair('Ясно', 'Yasno'),
    groups: ['learn'],
    kind: pair('Тренажёр логики', 'Logic trainer'),
    purpose: pair(
      '72 задачи с подсказками и подбором сложности. К упражнениям можно вернуться с того же устройства.',
      '72 puzzles with hints and adaptive difficulty. Progress stays on the device.',
    ),
    contribution: pair(
      'Собрал упражнения, реализовал проверку ответов, подбор следующего задания и сохранение результатов.',
      'I built the exercises, answer checking, task recommendations and progress storage.',
    ),
    tech: ['JavaScript', 'ES Modules', 'CSS'],
    url: lab('yasno'),
    webSource: 'tree/main/public/lab/yasno',
    action: pair('Решать задачи', 'Try puzzles'),
    pictures: images('yasno'),
  },
  {
    id: 'mysql',
    title: pair('MySQL с нуля на Mac', 'MySQL for Mac'),
    groups: ['learn'],
    kind: pair('Практический курс', 'Hands-on course'),
    purpose: pair(
      'Курс по моделированию баз данных в MySQL Workbench. Пять заданий по ключам, связям и запросам JOIN.',
      'A database modelling course for MySQL Workbench. Five exercises cover keys, relationships and JOIN queries.',
    ),
    contribution: pair(
      'Подготовил SQL-примеры и сделал тренажёр, который проверяет выбор поля для связи таблиц.',
      'I prepared SQL examples and built an exercise to validate the key between two tables.',
    ),
    tech: ['MySQL Workbench', 'SQL', 'JavaScript'],
    url: demo('mysql'),
    webSource: 'blob/main/public/lab/demo/lessons.js#L121',
    action: pair('Открыть задание', 'Try exercise'),
    pictures: ['mysql.webp', 'mysql-demo.jpg'],
  },
  {
    id: 'leaf',
    title: pair('Leaf Reader', 'Leaf Reader'),
    groups: ['mac'],
    kind: pair('Приложение для чтения', 'Reading app'),
    purpose: pair(
      'Читалка для Mac с личной библиотекой, закладками и сквозной нумерацией страниц. В браузере можно попробовать чтение на коротком тексте.',
      'A Mac reader with a personal library, bookmarks and continuous page numbers. Try a short reading sample in the browser.',
    ),
    contribution: pair(
      'Разработал интерфейс библиотеки и чтения, добавил закладки и навигацию по страницам.',
      'I built the library and reading views, bookmarks and page navigation.',
    ),
    tech: ['macOS', 'Swift', 'SwiftUI', 'AppKit', 'PDFKit', 'WebKit'],
    url: demo('leaf'),
    webSource: 'blob/main/public/lab/demo/lessons.js#L196',
    macApp: { file: 'leaf-reader.dmg', version: '1.0.2' },
    action: pair('Попробовать чтение', 'Try reading'),
    pictures: images('leaf'),
  },
  {
    id: 'math',
    title: pair('Курс по математике', 'Maths for Mac'),
    groups: ['mac', 'learn'],
    kind: pair('Учебное приложение', 'Learning app'),
    purpose: pair(
      'Школьная математика с пошаговыми объяснениями для Mac. Попробуйте урок о графике прямой в браузере.',
      'School maths with guided solutions and independent practice on Mac. Try a lesson on straight lines in your browser.',
    ),
    contribution: pair(
      'Собрал пошаговые уроки и задания, добавил подсказки и возврат к последнему уроку.',
      'I built step-by-step lessons and exercises, hints and a resume feature.',
    ),
    tech: ['macOS', 'Swift', 'SwiftUI', 'Charts'],
    url: demo('math'),
    webSource: 'blob/main/public/lab/demo/lessons.js#L167',
    macApp: { file: 'math-course.dmg', version: '1.0' },
    action: pair('Пройти урок', 'Try a lesson'),
    pictures: ['math.webp', 'math-demo.jpg'],
  },
  {
    id: 'night',
    title: pair('NIGHTLINK', 'NIGHTLINK'),
    groups: ['mac'],
    kind: pair('Трансляция экрана', 'Screen streaming'),
    purpose: pair(
      'Передача экрана и звука с Mac на телефон в локальной сети. В браузере показан симулятор подключения.',
      'Stream a Mac screen and system audio to a phone over a local network. The browser demo simulates pairing.',
    ),
    contribution: pair(
      'Реализовал выбор экрана, подключение через QR-код и подтверждение просмотра на Mac.',
      'I implemented screen selection, QR pairing and a confirmation step on the Mac.',
    ),
    tech: [
      'macOS',
      'Swift',
      'SwiftUI',
      'ScreenCaptureKit',
      'AVFoundation',
      'Network',
      'VideoToolbox',
    ],
    url: demo('night'),
    webSource: 'blob/main/public/lab/demo/lessons.js#L265',
    action: pair('Попробовать симулятор', 'Simulate pairing'),
    pictures: ['night.webp', 'night-demo.jpg'],
  },
];

export const role = 'Web, macOS & AI Developer';
export const home = (lang: Lang) => asset(lang === 'en' ? '/en/' : '/');
export const caseUrl = (lang: Lang) => home(lang) + 'dominica/';
export const projectPath = (lang: Lang, id: string) =>
  id === 'dominica'
    ? caseUrl(lang)
    : home(lang) + '?project=' + encodeURIComponent(id) + '#projects';
export const author = (lang: Lang) => (lang === 'en' ? 'Alexey Rusin' : 'Алексей Русин');
