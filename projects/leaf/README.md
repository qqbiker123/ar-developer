# Leaf Reader

Читалка для Mac с библиотекой, поиском, закладками и заметками. Это исходники приложения на Swift с поддержкой PDF, EPUB без DRM, FB2, TXT и других форматов. Для первого запуска приложена короткая книга на русском и английском языках. Потребуются Mac с Apple Silicon, macOS 14 или новее и инструменты разработчика Apple (Command Line Tools с macOS SDK и Swift 6). Сторонних пакетов нет.

## Собрать и открыть

Откройте в Терминале папку, где лежит этот README. Выполните команды по очереди.

```sh
zsh Scripts/build.sh
open "Build/Leaf Reader.app"
```

Сборка создаёт значок из Swift-кода, компилирует приложение и подписывает его локально. Готовая сборка для распространения с подписью Developer ID в архив не входит. В приложении нажмите ⌘O и выберите книгу. Копии книг и данные чтения сохраняются в `~/Library/Application Support/Leaf Reader/`.

## Проверить

Для тестов дополнительно нужен Python 3. Примеры документов создаются локально. Первая команда проверяет импорт и хранение на временной библиотеке. Вторая открывает окна для проверки отрисовки, ей нужна графическая сессия macOS.

```sh
zsh Tests/run-tests.sh
zsh Tests/run-renderer-tests.sh
```

Условия использования кода указаны в [LICENSE](LICENSE) (MIT).

## English

This is the native Swift app for Mac. Browse a local library, search books and save notes and bookmarks. Supported formats include PDF, DRM-free EPUB, FB2 and TXT. A short bilingual welcome book is included.

On an Apple Silicon Mac with macOS 14 or newer and Apple Command Line Tools (macOS SDK and Swift 6), open Terminal in this folder. Run `zsh Scripts/build.sh`, then `open "Build/Leaf Reader.app"`. No third-party packages are needed. The script generates the icon and signs your local build. No Developer ID binary is included. Press ⌘O to import a book. Local copies and reading data are stored in `~/Library/Application Support/Leaf Reader/`.

With Python 3 installed, run `zsh Tests/run-tests.sh` to generate sample documents and test import and storage in a temporary library. The optional `zsh Tests/run-renderer-tests.sh` opens test windows and requires a macOS desktop session. See the [MIT license](LICENSE).
