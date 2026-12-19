#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
python3 Scripts/make-fixtures.py
xcrun swift Scripts/make-test-pdf.swift "${PWD}/Tests/Fixtures/sample.pdf"
zsh Scripts/ensure-test-build.sh
app="${LEAF_READER_APP_PATH:-${PWD}/Build/Leaf Reader.app}"
"$app/Contents/MacOS/LeafReader" --self-test --fixtures "${PWD}/Tests/Fixtures"
