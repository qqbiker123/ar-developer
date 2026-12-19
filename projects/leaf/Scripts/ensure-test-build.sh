#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
app="${LEAF_READER_APP_PATH:-${PWD}/Build/Leaf Reader.app}"
executable="$app/Contents/MacOS/LeafReader"
rebuild=false
if [[ ! -x "$executable" ]]; then rebuild=true; fi
for source in Sources/**/*.swift Resources/**/*(N.); do
  if [[ "$source" -nt "$executable" ]]; then rebuild=true; break; fi
done
if $rebuild; then LEAF_READER_APP_PATH="$app" zsh Scripts/build.sh; fi
