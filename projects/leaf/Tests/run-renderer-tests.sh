#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
mkdir -p TestResults
if [[ ! -f Tests/Fixtures/sample.pdf ]]; then zsh Tests/run-tests.sh; fi
zsh Scripts/ensure-test-build.sh
app="${LEAF_READER_APP_PATH:-${PWD}/Build/Leaf Reader.app}"
"$app/Contents/MacOS/LeafReader" --renderer-test \
  --fixtures "${PWD}/Tests/Fixtures" --report "${PWD}/TestResults" | tee TestResults/renderer.log
