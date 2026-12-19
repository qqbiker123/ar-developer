#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
app="${LEAF_READER_APP_PATH:-${PWD}/Build/Leaf Reader.app}"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
sources=(Sources/**/*.swift(N))
xcrun swiftc -O -swift-version 5 -target arm64-apple-macosx14.0 \
  -framework AppKit -framework SwiftUI -framework WebKit -framework PDFKit \
  -framework UniformTypeIdentifiers -lz "${sources[@]}" -o "$app/Contents/MacOS/LeafReader"
cp Resources/Info.plist "$app/Contents/Info.plist"
cp Resources/Reader.js Resources/Welcome.epub "$app/Contents/Resources/"
mkdir -p Build
xcrun swift Scripts/make-icon.swift "$PWD/Build/AppIcon.iconset"
iconutil -c icns "$PWD/Build/AppIcon.iconset" -o "$app/Contents/Resources/AppIcon.icns"
mkdir -p "$app/Contents/Resources/en.lproj" "$app/Contents/Resources/ru.lproj"
cp Resources/en.lproj/InfoPlist.strings "$app/Contents/Resources/en.lproj/"
cp Resources/ru.lproj/InfoPlist.strings "$app/Contents/Resources/ru.lproj/"
printf 'APPL????' > "$app/Contents/PkgInfo"
codesign --force --deep --sign - --identifier com.leafreader.mac "$app"
codesign --verify --deep --strict "$app"
print "Built: $app"
