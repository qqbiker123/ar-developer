#!/bin/zsh
set -euo pipefail
project_dir="${0:A:h}"
cd "$project_dir"
swift build -c release --product Yasno
build_dir="$(swift build -c release --show-bin-path)"
app_dir="$project_dir/dist/Курс по математике.app"
mkdir -p "$app_dir/Contents/MacOS" "$app_dir/Contents/Resources"
cp "$build_dir/Yasno" "$app_dir/Contents/MacOS/Yasno"
rm -rf "$app_dir/Yasno_LearningCore.bundle"
rm -rf "$app_dir/Contents/Resources/Yasno_LearningCore.bundle"
cp -R "$build_dir/Yasno_LearningCore.bundle" "$app_dir/Contents/Resources/"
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
icon_dir="$project_dir/.build/AppIcon.iconset"
mkdir -p "$icon_dir"
swift Scripts/create-icon.swift "$project_dir/.build/icon-1024.png"
for icon_size in 16 32 128 256 512; do
    sips -z "$icon_size" "$icon_size" "$project_dir/.build/icon-1024.png" --out "$icon_dir/icon_${icon_size}x${icon_size}.png" >/dev/null
    double_size=$((icon_size * 2))
    sips -z "$double_size" "$double_size" "$project_dir/.build/icon-1024.png" --out "$icon_dir/icon_${icon_size}x${icon_size}@2x.png" >/dev/null
done
iconutil -c icns "$icon_dir" -o "$app_dir/Contents/Resources/AppIcon.icns"
codesign --force --deep --sign - "$app_dir"
print "Готово: $app_dir"
