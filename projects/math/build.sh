#!/bin/zsh
set -euo pipefail
project_dir="${0:A:h}"
cd "$project_dir"
# Build the app without SwiftPM's generated absolute resource fallback.
# SwiftPM is still used for development and tests.
mkdir -p .build dist
work="$(mktemp -d "$project_dir/.build/release.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
app_dir="$work/Курс по математике.app"
mkdir -p "$app_dir/Contents/MacOS" "$app_dir/Contents/Resources"
for arch in arm64 x86_64; do
    target="$work/$arch"
    mkdir -p "$target"
    flags=(-swift-version 5 -parse-as-library -target "$arch-apple-macosx14.0"
           -O -whole-module-optimization -gnone -file-prefix-map "$project_dir=.")
    xcrun swiftc "${flags[@]}" -module-name LearningCore Sources/LearningCore/*.swift \
        -emit-module -emit-module-path "$target/LearningCore.swiftmodule" \
        -emit-object -o "$target/LearningCore.o"
    xcrun swiftc "${flags[@]}" -module-name Yasno Sources/Yasno/*.swift \
        -I "$target" "$target/LearningCore.o" -Xlinker -dead_strip -Xlinker -x \
        -o "$target/Yasno"
done
executable="$app_dir/Contents/MacOS/Yasno"
xcrun lipo -create "$work/arm64/Yasno" "$work/x86_64/Yasno" -output "$executable"
xcrun lipo "$executable" -verify_arch arm64 x86_64
cp Sources/LearningCore/Resources/lessons.json "$app_dir/Contents/Resources/"
cat > "$app_dir/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Yasno</string>
<key>CFBundleIdentifier</key><string>local.yasno.learning</string>
<key>CFBundleName</key><string>Курс по математике</string>
<key>CFBundleDisplayName</key><string>Курс по математике</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundleDevelopmentRegion</key><string>ru</string>
<key>CFBundleLocalizations</key><array><string>ru</string></array>
<key>NSHumanReadableCopyright</key><string>Курс по математике — бесплатное офлайн-обучение.</string>
</dict></plist>
PLIST
icon_dir="$work/AppIcon.iconset"
mkdir -p "$icon_dir"
swift Scripts/create-icon.swift "$work/icon-1024.png"
for icon_size in 16 32 128 256 512; do
    sips -z "$icon_size" "$icon_size" "$work/icon-1024.png" --out "$icon_dir/icon_${icon_size}x${icon_size}.png" >/dev/null
    double_size=$((icon_size * 2))
    sips -z "$double_size" "$double_size" "$work/icon-1024.png" --out "$icon_dir/icon_${icon_size}x${icon_size}@2x.png" >/dev/null
done
iconutil -c icns "$icon_dir" -o "$app_dir/Contents/Resources/AppIcon.icns"
codesign --force --sign - "$app_dir"
codesign --verify --deep --strict "$app_dir"
destination="$project_dir/dist/${app_dir:t}"
if [[ -e "$destination" ]]; then mv "$destination" "$work/previous.app"; fi
mv "$app_dir" "$destination"
print "Готово: $destination"
