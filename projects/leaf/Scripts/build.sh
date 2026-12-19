#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
app="${LEAF_READER_APP_PATH:-${PWD}/Build/Leaf Reader.app}"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
sources=(Sources/**/*.swift(N))
mkdir -p Build
work="$(mktemp -d "$PWD/Build/leaf.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
for arch in arm64 x86_64; do
  xcrun swiftc -O -gnone -swift-version 5 -module-name LeafReader \
    -target "$arch-apple-macosx14.0" -file-prefix-map "$PWD=." \
    -framework AppKit -framework SwiftUI -framework WebKit -framework PDFKit \
    -framework UniformTypeIdentifiers -lz -Xlinker -x "${sources[@]}" -o "$work/$arch"
done
xcrun lipo -create "$work/arm64" "$work/x86_64" -output "$app/Contents/MacOS/LeafReader"
cp Resources/Info.plist "$app/Contents/Info.plist"
cp LICENSE Resources/Reader.js Resources/Welcome.epub "$app/Contents/Resources/"
xcrun swift Scripts/make-icon.swift "$work/AppIcon.iconset"
iconutil -c icns "$work/AppIcon.iconset" -o "$app/Contents/Resources/AppIcon.icns"
mkdir -p "$app/Contents/Resources/en.lproj" "$app/Contents/Resources/ru.lproj"
cp Resources/en.lproj/InfoPlist.strings "$app/Contents/Resources/en.lproj/"
cp Resources/ru.lproj/InfoPlist.strings "$app/Contents/Resources/ru.lproj/"
printf 'APPL????' > "$app/Contents/PkgInfo"
codesign --force --deep --sign - --identifier com.leafreader.mac "$app"
codesign --verify --all-architectures --deep --strict "$app"
print "Built: $app"
