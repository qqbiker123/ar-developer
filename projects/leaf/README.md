# Leaf Reader

Читалка для Mac с библиотекой, поиском, закладками и заметками. Это исходники приложения на Swift с поддержкой PDF, EPUB без DRM, FB2, TXT и других форматов. Для первого запуска приложена короткая книга на русском и английском языках. Готовое приложение работает на Mac с Apple Silicon или Intel под macOS 14 и новее. Инструменты разработчика нужны только для сборки из исходников. Сторонних пакетов нет.

## Установить без сборки

[Скачайте DMG](https://qqbiker123.github.io/ar-developer/mac/leaf-reader.dmg), откройте его и перетащите приложение в «Программы». Сборка без Developer ID и заверения Apple. При предупреждении macOS прочитайте [рекомендации Apple](https://support.apple.com/ru-ru/102445).

## Собрать и открыть

Для сборки нужны инструменты разработчика Apple (Command Line Tools с macOS SDK и Swift 6). Откройте в Терминале папку, где лежит этот README. Выполните команды по очереди.

```sh
zsh Scripts/build.sh
open "Build/Leaf Reader.app"
```

Скрипт собирает универсальное приложение для arm64 и x86_64, создаёт значок и локально подписывает пакет (ad hoc). Эта сборка не имеет подписи Developer ID и нотариального заверения Apple. В приложении нажмите ⌘O и выберите книгу. Копии книг и данные чтения сохраняются в `~/Library/Application Support/Leaf Reader/`.

## Проверить

Для тестов дополнительно нужен Python 3. Примеры документов создаются локально. Первая команда проверяет импорт и хранение на временной библиотеке. Вторая открывает окна для проверки отрисовки, ей нужна графическая сессия macOS.

```sh
zsh Tests/run-tests.sh
zsh Tests/run-renderer-tests.sh
```

Условия использования кода указаны в [LICENSE](LICENSE) (MIT).

## English

[Download the DMG](https://qqbiker123.github.io/ar-developer/mac/leaf-reader.dmg), open it and drag the app to Applications. This build has no Developer ID signature or Apple notarization. Gatekeeper may block the first launch. See [Apple’s guidance](https://support.apple.com/en-us/102445).

This is the native Swift app for Mac. Browse a local library, search books and save notes and bookmarks. Supported formats include PDF, DRM-free EPUB, FB2 and TXT. A short bilingual welcome book is included. The universal app runs on Apple Silicon and Intel Macs with macOS 14 or newer. Only building from source requires developer tools.

To build from source, install Apple Command Line Tools (macOS SDK and Swift 6) and open Terminal in this folder. Run `zsh Scripts/build.sh`, then `open "Build/Leaf Reader.app"`. No third-party packages are needed. The script compiles both architectures, generates the icon and applies an ad hoc signature. This build has no Developer ID signature or Apple notarization. Press ⌘O to import a book. Local copies and reading data are stored in `~/Library/Application Support/Leaf Reader/`.

With Python 3 installed, run `zsh Tests/run-tests.sh` to generate sample documents and test import and storage in a temporary library. The optional `zsh Tests/run-renderer-tests.sh` opens test windows and requires a macOS desktop session. See the [MIT license](LICENSE).
