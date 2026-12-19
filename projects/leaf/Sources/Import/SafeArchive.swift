import Foundation
import zlib

/// Reads ZIP central directory itself: no shell, wildcard expansion or archive paths passed to a system extractor.
struct SafeArchive {
    struct Entry { let name: String; let method: UInt16; let compressed: Int; let size: Int; let offset: Int; let crc: UInt32 }
    let data: Data
    let entries: [Entry]
    init(url: URL) throws {
        let data = try Data(contentsOf: url, options: .mappedIfSafe)
        guard data.count >= 22 else { throw ReaderError.archive("Missing ZIP directory") }
        var end: Int?
        for p in stride(from: data.count - 22, through: max(0, data.count - 65557), by: -1) {
            if data.u32(p) == 0x06054b50 && p + 22 + Int(data.u16(p + 20)) == data.count { end = p; break }
        }
        guard let e = end, data.u16(e + 4) == 0, data.u16(e + 6) == 0,
              data.u16(e + 8) == data.u16(e + 10) else { throw ReaderError.archive("Split or ZIP64 archive is not supported") }
        let count = Int(data.u16(e + 10))
        guard count < 20000 else { throw ReaderError.tooLarge }
        var cursor = Int(data.u32(e + 16)), total = 0, entries: [Entry] = [], seen = Set<String>()
        for _ in 0..<count {
            guard cursor >= 0, cursor + 46 <= e, data.u32(cursor) == 0x02014b50 else { throw ReaderError.archive("Invalid ZIP directory") }
            let flags = data.u16(cursor + 8), method = data.u16(cursor + 10)
            if flags & 1 != 0 { throw ReaderError.drm }
            let n = Int(data.u16(cursor + 28)), extra = Int(data.u16(cursor + 30)), comment = Int(data.u16(cursor + 32))
            guard cursor + 46 + n + extra + comment <= e else { throw ReaderError.archive("Truncated ZIP directory") }
            let bytes = data.subdata(in: cursor + 46 ..< cursor + 46 + n)
            guard let name = String(data: bytes, encoding: .utf8) ?? String(data: bytes, encoding: .isoLatin1),
                  !name.isEmpty, !name.hasPrefix("/"), !name.contains("\\"), !name.contains("\0"),
                  !name.split(separator: "/").contains(".."), !name.contains(":"),
                  seen.insert(name.precomposedStringWithCanonicalMapping.lowercased()).inserted else { throw ReaderError.archive("Unsafe or duplicate ZIP path") }
            let mode = data.u32(cursor + 38) >> 16
            guard mode & 0xf000 != 0xa000 else { throw ReaderError.archive("Symbolic links are not allowed") }
            let compressed = Int(data.u32(cursor + 20)), size = Int(data.u32(cursor + 24)), offset = Int(data.u32(cursor + 42))
            total += size
            guard size <= 128 * 1024 * 1024, compressed <= 128 * 1024 * 1024, total <= 512 * 1024 * 1024 else { throw ReaderError.tooLarge }
            guard method == 0 || method == 8 else { throw ReaderError.archive("Unsupported ZIP compression") }
            entries.append(Entry(name: name, method: method, compressed: compressed, size: size, offset: offset, crc: data.u32(cursor + 16)))
            cursor += 46 + n + extra + comment
        }
        self.data = data; self.entries = entries
    }
    func read(_ entry: Entry) throws -> Data {
        let p = entry.offset
        guard p >= 0, p + 30 <= data.count, data.u32(p) == 0x04034b50 else { throw ReaderError.archive("Invalid ZIP entry") }
        let start = p + 30 + Int(data.u16(p + 26)) + Int(data.u16(p + 28))
        guard start >= p, start + entry.compressed <= data.count else { throw ReaderError.archive("Truncated ZIP entry") }
        let packed = data.subdata(in: start ..< start + entry.compressed)
        var output: Data
        if entry.method == 0 { output = packed } else {
            output = Data(count: max(1, entry.size))
            var stream = z_stream()
            let result: Int32 = output.withUnsafeMutableBytes { target in
                packed.withUnsafeBytes { source in
                    stream.next_in = UnsafeMutablePointer<Bytef>(mutating: source.bindMemory(to: Bytef.self).baseAddress)
                    stream.avail_in = uInt(packed.count)
                    stream.next_out = target.bindMemory(to: Bytef.self).baseAddress
                    stream.avail_out = uInt(max(1, entry.size))
                    guard inflateInit2_(&stream, -MAX_WBITS, ZLIB_VERSION, Int32(MemoryLayout<z_stream>.size)) == Z_OK else { return Z_DATA_ERROR }
                    defer { inflateEnd(&stream) }
                    return inflate(&stream, Z_FINISH)
                }
            }
            guard result == Z_STREAM_END, stream.total_out == entry.size else { throw ReaderError.archive("Corrupt compressed entry") }
            output.count = entry.size
        }
        let check = output.withUnsafeBytes { crc32(0, $0.bindMemory(to: Bytef.self).baseAddress, uInt(output.count)) }
        guard output.count == entry.size, UInt32(check) == entry.crc else { throw ReaderError.archive("ZIP checksum mismatch") }
        return output
    }
    func extract(to directory: URL) throws {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        for entry in entries where !entry.name.hasSuffix("/") {
            let target = directory.appendingPathComponent(entry.name).standardizedFileURL
            guard target.path.hasPrefix(directory.standardizedFileURL.path + "/") else { throw ReaderError.archive("Unsafe path") }
            try FileManager.default.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
            try read(entry).write(to: target, options: .atomic)
        }
    }
}

private extension Data {
    func u16(_ p: Int) -> UInt16 { guard p >= 0, p + 2 <= count else { return 0 }; return UInt16(self[p]) | UInt16(self[p + 1]) << 8 }
    func u32(_ p: Int) -> UInt32 { UInt32(u16(p)) | UInt32(u16(p + 2)) << 16 }
}
