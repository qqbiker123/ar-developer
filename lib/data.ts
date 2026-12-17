export type Lang = 'ru' | 'en';
export type Group = 'web' | 'learn' | 'mac';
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
  action: Text;
  pictures: string[];
};
const overview = 'https://qqbiker123.github.io/portfolio/';
const demo = (id: string) => overview + 'demo/?project=' + id;
const launch = pair('Открыть демо', 'Try demo');
const read = pair('О проекте', 'Read case');
const images = (id: string) => [id + '.webp', id + '.jpg'];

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
    tech: ['JavaScript', 'DOM', 'localStorage'],
    url: demo('streampulse'),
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
    tech: ['React', 'JavaScript', 'CSS'],
    url: overview + 'smm/',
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
    tech: ['JavaScript', 'Canvas', 'BroadcastChannel'],
    url: demo('pixelsync'),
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
    action: launch,
    pictures: images('flowcraft'),
  },
  {
    id: 'linkscope',
    title: pair('LinkScope Pro', 'LinkScope Pro'),
    groups: ['web'],
    kind: pair('Аналитика ссылок', 'Link analytics'),
    purpose: pair(
      'Панель управления ссылками с журналом переходов. В демо можно увидеть, как меняется статистика после клика.',
      'A link manager with a click log. The demo shows how each visit changes the statistics.',
    ),
    contribution: pair(
      'Переработал навигацию и формы, адаптировал панель под телефон. В демо добавил регистрацию тестовых переходов.',
      'I redesigned navigation and forms, adapted the dashboard for mobile and added simulated visits to the demo.',
    ),
    tech: ['HTML', 'CSS', 'JavaScript'],
    url: demo('linkscope'),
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
    url: overview + 'yasno/',
    action: pair('Решать задачи', 'Try puzzles'),
    pictures: images('yasno'),
  },
  {
    id: 'mysql',
    title: pair('MySQL с нуля на Mac', 'MySQL for Mac'),
    groups: ['learn'],
    kind: pair('Практический курс', 'Hands-on course'),
    purpose: pair(
      'Курс по моделированию баз данных в MySQL Workbench. В примере нужно связать заказ с его позициями.',
      'A database modelling course for MySQL Workbench. The exercise links an order to its line items.',
    ),
    contribution: pair(
      'Подготовил SQL-примеры и сделал тренажёр, который проверяет выбор поля для связи таблиц.',
      'I prepared SQL examples and built an exercise to validate the key between two tables.',
    ),
    tech: ['MySQL Workbench', 'SQL', 'JavaScript'],
    url: demo('mysql'),
    action: pair('Открыть задание', 'Try exercise'),
    pictures: ['mysql.webp'],
  },
  {
    id: 'leaf',
    title: pair('Leaf Reader', 'Leaf Reader'),
    groups: ['mac'],
    kind: pair('Приложение для чтения', 'Reading app'),
    purpose: pair(
      'Читалка для Mac с личной библиотекой, закладками и сквозной нумерацией страниц.',
      'A Mac reader with a personal library, bookmarks and continuous page numbers.',
    ),
    contribution: pair(
      'Разработал интерфейс библиотеки и чтения, добавил закладки и навигацию по страницам.',
      'I built the library and reading views, bookmarks and page navigation.',
    ),
    tech: ['macOS', 'Swift', 'SwiftUI', 'AppKit', 'PDFKit', 'WebKit'],
    url: overview + 'assets/leaf.jpg',
    action: pair('Открыть снимок', 'View screenshot'),
    pictures: images('leaf'),
  },
  {
    id: 'math',
    title: pair('Курс по математике', 'Maths for Mac'),
    groups: ['mac', 'learn'],
    kind: pair('Учебное приложение', 'Learning app'),
    purpose: pair(
      'Школьная математика с пошаговыми объяснениями и самостоятельной практикой на Mac.',
      'School maths with guided solutions and independent practice on Mac.',
    ),
    contribution: pair(
      'Собрал пошаговые уроки и задания, добавил подсказки и возврат к последнему уроку.',
      'I built step-by-step lessons and exercises, hints and a resume feature.',
    ),
    tech: ['macOS', 'Swift', 'SwiftUI', 'Charts'],
    url: demo('math'),
    action: read,
    pictures: ['math.webp'],
  },
  {
    id: 'night',
    title: pair('NIGHTLINK', 'NIGHTLINK'),
    groups: ['mac'],
    kind: pair('Трансляция экрана', 'Screen streaming'),
    purpose: pair(
      'Передача экрана и системного звука с Mac на телефон в локальной сети.',
      'Stream a Mac screen and system audio to a phone over a local network.',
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
    action: read,
    pictures: ['night.webp'],
  },
];

export const role = 'Web, macOS & AI Developer';
export const home = (lang: Lang) => asset(lang === 'en' ? '/en/' : '/');
export const caseUrl = (lang: Lang) => home(lang) + 'dominica/';
export const projectPath = (lang: Lang, id: string) =>
  id === 'dominica' ? caseUrl(lang) : home(lang) + '?project=' + encodeURIComponent(id) + '#projects';
export const author = (lang: Lang) => (lang === 'en' ? 'Alexey Rusin' : 'Алексей Русин');
