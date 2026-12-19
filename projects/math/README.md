# Курс по математике для Mac

Исходники приложения на SwiftUI. В уроках есть объяснения, примеры и упражнения с проверкой ответов. Интерфейс и материалы на русском. Всё работает локально, без аккаунта и подключения к интернету.

## Установить без сборки

[Скачайте DMG](https://qqbiker123.github.io/ar-developer/mac/math-course.dmg), откройте его и перетащите приложение в «Программы». Сборка без Developer ID и заверения Apple. При предупреждении macOS прочитайте [рекомендации Apple](https://support.apple.com/ru-ru/102445).

## Собрать и открыть

Приложение рассчитано на Mac с Apple Silicon или Intel под macOS 14 и новее. Для сборки из исходников нужны инструменты разработчика Apple (Command Line Tools с macOS SDK и Swift 6). Откройте Терминал в папке, где лежит этот README.

```sh
zsh build.sh
open "dist/Курс по математике.app"
```

Скрипт объединяет сборки arm64 и x86_64 в один исполняемый файл `Yasno`, добавляет значок и локально подписывает приложение (ad hoc). Материалы курса читаются из `Contents/Resources/lessons.json` внутри приложения. Папку `.app` можно перенести без исходников и инструментов разработчика. При первом запуске можно пройти диагностику или начать с первого занятия. Прогресс хранится в `~/Library/Application Support/Yasno/progress.json`.

## Проверить

Для проверки встроенных уроков без открытия окон и изменения прогресса выполните после сборки следующую команду.

```sh
"dist/Курс по математике.app/Contents/MacOS/Yasno" --check-lessons
```

Выполните `zsh test.sh` в той же папке. Тестовый модуль `CoreChecks` проверяет ответы, генераторы заданий и сохранение прогресса на временных файлах. Тексты и упражнения находятся в [lessons.json](Sources/LearningCore/Resources/lessons.json). Для редактирования приложения в Xcode откройте `Package.swift`. Внешних зависимостей нет.

## English

[Download the DMG](https://qqbiker123.github.io/ar-developer/mac/math-course.dmg), open it and drag the app to Applications. This build has no Developer ID signature or Apple notarization. Gatekeeper may block the first launch. See [Apple’s guidance](https://support.apple.com/en-us/102445).

This is the native SwiftUI maths course for Mac. Lessons, worked examples and interactive exercises run offline. The interface and lessons are in Russian.

The app supports macOS 14 or later on Apple Silicon and Intel Macs. Building from source requires Apple Command Line Tools with the macOS SDK and Swift 6. From this folder, run `zsh build.sh`, then `open "dist/Курс по математике.app"`. The script creates a universal binary (arm64 and x86_64), bundles the lessons and icon and signs the app ad hoc. The app reads `Contents/Resources/lessons.json` from its own bundle, so you can move it without the build directory or development tools. Start with a placement test or the first lesson. Progress is stored locally in `~/Library/Application Support/Yasno/progress.json`.

Run `"dist/Курс по математике.app/Contents/MacOS/Yasno" --check-lessons` to verify the bundled course without opening a window or loading your progress. Run `zsh test.sh` to check answer validation, problem generators and progress storage using temporary files. Open `Package.swift` in Xcode to edit the app. No external packages are required.
