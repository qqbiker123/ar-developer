# SMM Academy

Курс на русском языке с 60 уроками, поиском, практикумом и личным портфолио. Учебные материалы входят в проект. Прогресс хранится в IndexedDB браузера. Для переноса на другой адрес, порт или устройство экспортируйте копию в настройках.

[Открыть в браузере](https://qqbiker123.github.io/ar-developer/lab/smm/)

## Запуск исходников

Понадобятся Node.js и pnpm. Проверено с Node.js 24 и pnpm 11. Выполните в каталоге, где лежит этот README.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Первая команда устанавливает версии из `pnpm-lock.yaml` без запуска установочных скриптов. Вторая открывает сервер разработки по адресу [127.0.0.1:5173](http://127.0.0.1:5173/). Для остановки нажмите Ctrl+C.

## Проверка и статический сайт

```sh
pnpm test
pnpm build
pnpm preview
```

Тесты проверяют задания, сохранение, импорт и экспорт. Сборка проверяет TypeScript и создаёт папку `dist/`. Предпросмотр использует тот же порт, поэтому сначала остановите сервер разработки. Для размещения отдельно от сайта портфолио достаточно раздать файлы из `dist/` по HTTP. Сохраните вместе с ними `THIRD_PARTY_NOTICES.txt`.

Для встраивания в `ar-developer` вместо `pnpm build` выполните `pnpm run build:portfolio`. Эта сборка подключает общий файл `../return.js` для возврата в галерею на выбранном языке. В репозитории её содержимое соответствует каталогу `public/lab/smm/`, а общий файл уже лежит в `public/lab/return.js`. Имена файлов в `assets/` генерирует Vite, поэтому обновляйте их одновременно с `index.html`.

## Код

- `src/App.tsx` содержит экраны курса и навигацию.
- `src/AcademySearch.tsx` ищет по номеру урока, тексту, заметкам и справочнику. Сочетания клавиш ⌘K и Ctrl+K открывают поиск.
- `src/core.ts` проверяет ответы и управляет данными. Тесты находятся в `tests/core.test.ts`.
- `src/data/` содержит учебные материалы и практические упражнения.

## English

SMM Academy is a Russian-language course with 60 lessons. With Node.js 24 and pnpm 11, run the commands above from this directory. Use `pnpm dev` for development or `pnpm build` for a standalone static site in `dist/`. Only use `pnpm run build:portfolio` inside the portfolio, where the parent folder supplies `return.js`. Progress stays in your browser. Export a backup from Settings before switching devices or addresses.
