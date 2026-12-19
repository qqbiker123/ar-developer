import { crc32, deflateRawSync } from 'node:zlib';

// Deterministic ZIP32 for small project downloads. No timestamps, paths or
// permissions from the build machine are copied into the archive.
export function zip(files) {
  const local = [];
  const directory = [];
  const names = Object.keys(files).sort();
  if (!names.length || names.length >= 0xffff) throw new Error('Invalid ZIP entry count');
  let offset = 0;
  for (const path of names) {
    const name = Buffer.from(path);
    if (
      name.length > 0xffff ||
      /[\\:\0]/.test(path) ||
      path.split('/').some((part) => !part || part === '.' || part === '..')
    )
      throw new Error('Invalid ZIP path: ' + path);
    const data = Buffer.from(files[path]);
    const compressed = deflateRawSync(data, { level: 9 });
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4); // ZIP 2.0
    header.writeUInt16LE(0x0800, 6); // UTF-8 filenames
    header.writeUInt16LE(8, 8); // DEFLATE
    header.writeUInt16LE(33, 12); // 1980-01-01
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    local.push(header, name, compressed);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    header.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, name);
    offset += header.length + name.length + compressed.length;
  }
  const index = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, index, end]);
}
