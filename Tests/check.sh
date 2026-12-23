#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
dir="${1:-build/Astra Maan 1.0}"
for bundle in "$dir/Astra Maan.app" "$dir/Astra Maan.saver"; do
    codesign --verify --strict --all-architectures "$bundle"
    cmp "$bundle/Contents/Resources/moon.png" Assets/moon.png
    cmp "$bundle/Contents/Resources/sky.png" Assets/sky.png
done
"$dir/Astra Maan.app/Contents/MacOS/AstraMaan" --check
xcrun clang -O2 -Wall -Wextra -fobjc-arc -mmacosx-version-min=13.0 -framework Cocoa \
    -framework QuartzCore -framework ScreenSaver Tests/Controls.m -o build/Controls
for lang in nl en; do
    build/Controls "$dir/Astra Maan.saver" "$lang" -AppleLanguages "($lang)"
done
