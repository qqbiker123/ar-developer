"""Package the two built .apps for distribution. Run on a Mac with dmgbuild."""
from hashlib import sha256
from pathlib import Path
import plistlib
from subprocess import check_call
from tempfile import TemporaryDirectory
import dmgbuild

root = Path(__file__).resolve().parents[2]
images = {
    'leaf-reader.dmg': root / 'projects/leaf/Build/Leaf Reader.app',
    'math-course.dmg': root / 'projects/math/dist/Курс по математике.app',
}
output = root / 'public/mac'
output.mkdir(exist_ok=True)
with TemporaryDirectory() as temp:
    stage = Path(temp)
    check_call(['xcrun', 'swift', str(root / 'scripts/macos/finder.swift'), temp])
    checksums = []
    for filename, app in images.items():
        check_call(['codesign', '--verify', '--deep', '--strict', str(app)])
        info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
        binary = app / 'Contents/MacOS' / info['CFBundleExecutable']
        check_call(['lipo', str(binary), '-verify_arch', 'arm64', 'x86_64'])
        assert info['LSMinimumSystemVersion'] == '14.0'
        target = stage / filename
        dmgbuild.build_dmg(str(target), app.stem, settings={
            'format': 'UDZO',
            'files': [str(app)],
            'symlinks': {'Applications': '/Applications'},
            'background': str(stage / 'install.png'),
            'icon': str(app / 'Contents/Resources/AppIcon.icns'),
            'icon_locations': {app.name: (166, 196), 'Applications': (494, 196)},
            'window_rect': ((150, 140), (660, 354)),
            'icon_size': 112,
            'text_size': 13,
        })
        check_call(['hdiutil', 'verify', '-quiet', str(target)])
        checksums.append(f'{sha256(target.read_bytes()).hexdigest()}  {filename}\n')
    for filename in images:
        (output / filename).write_bytes((stage / filename).read_bytes())
    (output / 'SHA256SUMS.txt').write_text(''.join(checksums), encoding='utf-8')
