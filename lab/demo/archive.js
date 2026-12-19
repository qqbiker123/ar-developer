// Images are already compressed. Store them as-is with UTF-8 filenames in a ZIP32 archive.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let j = 0; j < 8; ++j) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
function record(size, signature) {
  const data = new DataView(new ArrayBuffer(size));
  const u16 = (at, value) => data.setUint16(at, value, true);
  const u32 = (at, value) => data.setUint32(at, value, true);
  u32(0, signature);
  return { u16, u32, data };
}
export async function archive(files) {
  const parts = [],
    directory = [];
  let offset = 0,
    bytes = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const content = new Uint8Array(await file.arrayBuffer());
    let crc = 0xffffffff;
    for (const b of content) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255];
    const local = record(30, 0x04034b50);
    local.u16(4, 20);
    local.u16(6, 0x800);
    const now = new Date();
    local.u16(10, (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1));
    local.u16(12, ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate());
    local.u32(14, ~crc);
    local.u32(18, file.size);
    local.u32(22, file.size);
    local.u16(26, name.length);
    const central = record(46, 0x02014b50);
    central.u16(4, 20);
    new Uint8Array(central.data.buffer, 6, 26).set(new Uint8Array(local.data.buffer, 4));
    central.u32(42, offset);
    parts.push(local.data, name, file);
    directory.push(central.data, name);
    offset += 30 + name.length + file.size;
    bytes += 46 + name.length;
  }
  const end = record(22, 0x06054b50);
  end.u16(8, files.length);
  end.u16(10, files.length);
  end.u32(12, bytes);
  end.u32(16, offset);
  return new Blob([...parts, ...directory, end.data], { type: 'application/zip' });
}
