#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deterministic, original fixtures; no downloaded books or dependencies."""
from pathlib import Path
import base64
import struct
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "Tests" / "Fixtures"
FIX.mkdir(parents=True, exist_ok=True)

CONTAINER = '''<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'''

def epub(path, chapters, title="Leaf Test Book", author="Leaf Test Author", extra=None):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        z.writestr("META-INF/container.xml", CONTAINER)
        items = ''.join(f'<item id="c{i}" href="chapter-{i}.xhtml" media-type="application/xhtml+xml"/>' for i in range(len(chapters)))
        spine = ''.join(f'<itemref idref="c{i}"/>' for i in range(len(chapters)))
        z.writestr("OEBPS/content.opf", f'''<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:leaf-reader-guide</dc:identifier><dc:title>{title}</dc:title><dc:creator>{author}</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">2026-10-23T00:00:00Z</meta></metadata><manifest>{items}<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine>{spine}</spine></package>''')
        links = ''.join(f'<li><a href="chapter-{i}.xhtml">{name}</a></li>' for i,(name,_) in enumerate(chapters))
        z.writestr("OEBPS/nav.xhtml", f'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><ol>{links}</ol></nav></body></html>')
        for i,(name,body) in enumerate(chapters):
            z.writestr(f"OEBPS/chapter-{i}.xhtml", f'<html xmlns="http://www.w3.org/1999/xhtml"><head><title>{name}</title></head><body><h1>{name}</h1>{body}</body></html>')
        for name, body in (extra or {}).items(): z.writestr(name,body)

epub(FIX/'sample.epub', [('First chapter', '<p>EPUB searchable text.</p>' + '<p>A peaceful paragraph for reading and restoring the exact position.</p>'*90), ('Second chapter','<p>Second chapter content. Русский текст.</p>')])
(FIX/'sample.fb2').write_text('''<?xml version="1.0" encoding="UTF-8"?><FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0"><description><title-info><author><first-name>Test</first-name><last-name>Author</last-name></author><book-title>FB2 fixture</book-title></title-info></description><body><section><title><p>First section</p></title><p>Before <emphasis>inside</emphasis> after</p></section><section><title><p>Second section</p></title><p>FB2 searchable text. Русский текст.</p></section></body></FictionBook>''')
(FIX/'sample.txt').write_text('TXT searchable text. Русский текст.\n\n' + ('A quiet paragraph. '*20+'\n\n')*160)
(FIX/'large-utf8.txt').write_text(('Строка для проверки границ UTF-8. '*70+'\n\n')*130)
(FIX/'cp1251.txt').write_bytes('Привет, читатель! Тест кодировки Windows.\n\nВторой абзац.'.encode('cp1251'))
(FIX/'utf16.txt').write_bytes(('Текст в UTF-16. 📚 '*5000).encode('utf-16'))
(FIX/'empty.txt').write_bytes(b'')
(FIX/'sample.md').write_text('# Markdown fixture\n\nMD searchable text with **bold** and *emphasis*.\n\n- one\n- two\n\n```swift\nlet book = "Leaf"\n```\n')
(FIX/'sample.rtf').write_text(r'{\rtf1\ansi\deff0{\fonttbl{\f0 Georgia;}}\f0\fs30 RTF searchable text.\par\b Bold text\b0\par Second paragraph.}')
(FIX/'sample.html').write_text('<!doctype html><html><head><title>HTML fixture</title></head><body><h1>HTML searchable text</h1><p>Safe local content.</p><script>fetch("https://example.com")</script></body></html>')
(FIX/'sample.htm').write_text('<html><body><h1>HTM fixture</h1><p>HTM searchable text.</p></body></html>')
with zipfile.ZipFile(FIX/'sample.docx','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
    z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>DOCX fixture</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>DOCX searchable text</w:t></w:r></w:p></w:body></w:document>')
with zipfile.ZipFile(FIX/'sample.odt','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('mimetype','application/vnd.oasis.opendocument.text')
    z.writestr('content.xml','<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:h>ODT fixture</text:h><text:p>ODT searchable text</text:p></office:text></office:body></office:document-content>')
png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=')
with zipfile.ZipFile(FIX/'sample.cbz','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('page-10.png',png);z.writestr('page-2.png',png)
subprocess.run(['/usr/bin/textutil','-convert','doc','-output',str(FIX/'sample.doc'),str(FIX/'sample.rtf')],check=True)
for name,entry in [('unsafe.epub','../escaped.txt'),('symlink.epub','symlink')]:
    with zipfile.ZipFile(FIX/name,'w') as z:
        info=zipfile.ZipInfo(entry)
        if name.startswith('symlink'):info.create_system=3;info.external_attr=0o120777<<16
        z.writestr(info,'outside')
(FIX/'damaged.epub').write_bytes(b'not an archive')
(FIX/'truncated.epub').write_bytes((FIX/'sample.epub').read_bytes()[:-40])
data=bytearray((FIX/'sample.epub').read_bytes());p=data.index(b'PK\x01\x02');data[p+8]|=1
(FIX/'encrypted.epub').write_bytes(data)
data=bytearray((FIX/'sample.epub').read_bytes());p=data.rindex(b'PK\x05\x06');data[p+4:p+6]=b'\xff\xff'
(FIX/'zip64.epub').write_bytes(data)
epub(FIX/'drm.epub',[('Protected','<p>Protected</p>')],extra={'META-INF/encryption.xml':'<encryption><EncryptedData><EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/></EncryptedData></encryption>'})

print(f"Fixtures: {FIX}")
