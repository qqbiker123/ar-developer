# Курс по математике для Mac

Исходники приложения на SwiftUI. В уроках есть объяснения, примеры и упражнения с проверкой ответов. Интерфейс и материалы на русском. Всё работает локально, без аккаунта и подключения к интернету.

## Собрать и открыть

Нужны Mac с macOS 14 или новее и инструменты разработчика Apple (Command Line Tools с macOS SDK и Swift 6). Проверено на Apple Silicon. Откройте Терминал в папке, где лежит этот README.

```sh
zsh build.sh
open "dist/Курс по математике.app"
```

Скрипт собирает исполняемый файл `Yasno`, добавляет материалы курса и значок, подписывает приложение локально. Готовая сборка с подписью Developer ID в архив не входит. При первом запуске можно пройти диагностику или начать с первого занятия. Прогресс хранится в `~/Library/Application Support/Yasno/progress.json`.

## Проверить

Выполните `zsh test.sh` в той же папке. Тестовый модуль `CoreChecks` проверяет ответы, генераторы заданий и сохранение прогресса на временных файлах. Тексты и упражнения находятся в [lessons.json](Sources/LearningCore/Resources/lessons.json). Для редактирования приложения в Xcode откройте `Package.swift`. Внешних зависимостей нет.

## English

This is the native SwiftUI maths course for Mac. Lessons, worked examples and interactive exercises run offline. The interface and lessons are in Russian.

On macOS 14 or newer, use Apple Command Line Tools with the macOS SDK and Swift 6. Tested on Apple Silicon. From this folder, run `zsh build.sh`, then `open "dist/Курс по математике.app"`. The script bundles the lessons and icon and signs your local build. No Developer ID binary is included. Start with a placement test or the first lesson. Progress is stored locally in `~/Library/Application Support/Yasno/progress.json`.

Run `zsh test.sh` to check answer validation, problem generators and progress storage using temporary files. Open `Package.swift` in Xcode to edit the app. No external packages are required.
