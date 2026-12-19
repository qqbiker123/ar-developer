const formats = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const sizes = (n) =>
  n >= 1048576 ? (n / 1048576).toFixed(2) + ' МБ' : Math.max(0.1, n / 1024).toFixed(1) + ' КБ';
const encode = (canvas, mime, q) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Ошибка кодирования'))), mime, q),
  );

// A generated sample makes the comparison usable before any files have been chosen.
async function sample() {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 960;
  const ctx = canvas.getContext('2d'),
    picture = ctx.createImageData(1440, 960);
  const stops = [
    [11, 23, 42],
    [19, 49, 82],
    [64, 117, 166],
    [178, 208, 225],
    [242, 234, 217],
    [255, 186, 100],
    [214, 77, 32],
    [86, 27, 19],
  ];
  let seed = 127;
  for (let i = 0; i < 1440 * 960; i++) {
    const x = (i % 1440) / 960 - 0.8,
      y = Math.floor(i / 1440) / 960 - 0.5;
    const r = Math.hypot(x + 0.25, y - 0.26);
    const s = 8 * r - 3.1 * x + 1.5 * Math.sin(5 * x + 2 * y) + 1.2 * Math.sin(3 * y - 1.6 * x);
    const k =
      3 * s + 1.1 * Math.sin(5 * y - 4 * x) + 0.22 * Math.sin(7 * s) + 0.06 * Math.cos(21 * s + 14 * y);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = Math.max(
      0.001,
      Math.min(
        6.999,
        3.3 +
          2.55 * Math.cos(s + 1.45) +
          0.8 * Math.sin(k) +
          0.19 * Math.sin(11 * k) +
          0.13 * Math.sin(24 * k) +
          0.6 * x,
      ),
    );
    const j = Math.floor(v),
      grain = 17 * (seed / 4294967296 - 0.5);
    for (let c = 0; c < 3; c++)
      picture.data[i * 4 + c] = stops[j][c] + (stops[j + 1][c] - stops[j][c]) * (v - j) + grain;
    picture.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(picture, 0, 0);
  return new File([await encode(canvas, 'image/jpeg', 0.97)], 'Волна.jpg', { type: 'image/jpeg' });
}
async function convert(file, mime, edge, quality) {
  if (!Object.hasOwn(formats, file.type) || file.size > 25 * 1024 * 1024)
    throw Error('Нужен JPG, PNG или WebP до 25 МБ.');
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw Error('Изображение не читается. Выберите другой файл.');
    }
    const w = img.naturalWidth,
      h = img.naturalHeight;
    if (!w || !h || w * h > 42000000) throw Error('Нужно изображение до 42 мегапикселей.');
    const ratio = Math.min(1, edge / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const result = await encode(canvas, mime, quality);
    if (result.type !== mime) throw Error('Браузер не поддерживает этот формат. Выберите JPG или PNG.');
    return {
      blob: result,
      info: `${w} × ${h} → ${canvas.width} × ${canvas.height} пикс.`,
      ratio: w / h,
    };
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 1;
  }
}
export async function startLighter(root, { el, button, download, say }) {
  root.innerHTML = `<div class="split lighter">
    <div class="stack">
      <div class="compare" style="--pos:50%">
        <img alt="Оригинал"><img alt="После обработки">
        <div class="compare-labels"><span>До</span><span>После</span></div>
        <i aria-hidden="true"><svg viewBox="0 0 32 32" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m12 12-4 4 4 4m8-8 4 4-4 4"/></svg></i>
        <input type="range" min="0" max="100" value="50" aria-label="Сравнить оригинал и результат">
      </div>
      <div class="spread"><div><strong id="photo-name"></strong><p id="dim" class="muted"></p></div><strong id="saved" class="numeric"></strong></div>
    </div>
    <div class="stack photo-tools">
      <input type="file" id="photos" hidden multiple accept="image/jpeg,image/png,image/webp">
      <div><button id="pick" type="button">Выбрать фотографии</button><p class="muted">Или перетащите до 12 файлов по 25 МБ. JPG, PNG и WebP, только первый кадр.</p></div>
      <div class="form-row"><label>Формат<select id="mime"><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label>
      <label>Длинная сторона<select id="edge"><option value="800">До 800 пикс.</option><option value="1200" selected>До 1200 пикс.</option><option value="1920">До 1920 пикс.</option><option value="2560">До 2560 пикс.</option><option value="4096">До 4096 пикс.</option></select></label></div>
      <label id="quality-label"><span class="spread">Качество <output id="percent" for="quality">80%</output></span><input id="quality" type="range" min="10" max="100" value="80"></label>
      <p class="muted" id="warn"></p>
      <div class="stack"><div id="weight" class="numeric"></div><button id="save-photo" class="primary" disabled>Скачать</button>
      <button id="zip" hidden>Скачать все в ZIP</button></div>
      <div role="status" id="progress" class="muted"></div>
    </div></div><div class="photo-list" role="group" aria-label="Выбор фотографии"></div>`;
  const $ = (s) => root.querySelector(s),
    input = $('#photos'),
    mime = $('#mime'),
    q = $('#quality'),
    edge = $('#edge'),
    bar = $('#progress'),
    save = $('#save-photo'),
    zip = $('#zip'),
    list = $('.photo-list');
  const compare = $('.compare'),
    [before, after] = compare.querySelectorAll('img');
  const canvas = document.createElement('canvas');
  if (!canvas.toDataURL('image/webp').startsWith('data:image/webp')) {
    mime.querySelector('option').disabled = true;
    mime.value = 'image/jpeg';
  }
  const divider = compare.querySelector('input');
  divider.oninput = () => compare.style.setProperty('--pos', divider.value + '%');
  let files = [],
    results = [],
    selected = 0,
    version = 0,
    timer,
    busy = false,
    example = true,
    notice = '';
  function show() {
    const file = files[selected],
      result = results[selected];
    for (const img of [before, after]) {
      if (img.src) URL.revokeObjectURL(img.src);
      img.removeAttribute('src');
    }
    if (!file) return;
    for (const [i, b] of [...list.children].entries())
      b.setAttribute('aria-pressed', String(i === selected));
    $('#photo-name').textContent = (example ? 'Пример · ' : '') + file.name;
    $('#saved').textContent = '';
    $('#weight').textContent = '';
    $('#dim').textContent = result?.error || 'Обработка…';
    save.disabled = !result?.blob;
    compare.classList.toggle('waiting', !result?.blob);
    if (!result?.blob) return;
    before.src = URL.createObjectURL(file);
    after.src = URL.createObjectURL(result.blob);
    $('#dim').textContent = result.info;
    const delta = Math.round(100 * (1 - result.blob.size / file.size));
    $('#saved').textContent =
      delta === 0
        ? 'Размер почти не изменился'
        : delta > 0
          ? `Меньше на ${delta}%`
          : `Больше на ${-delta}%`;
    $('#weight').textContent = sizes(file.size) + ' → ' + sizes(result.blob.size);
    save.textContent = 'Скачать ' + formats[result.blob.type].toUpperCase();
  }
  function output(i) {
    const blob = results[i].blob;
    const stem =
      files[i].name
        .replace(/\.[^.]+$/, '')
        .replace(/[^\p{L}\d _-]/gu, '_')
        .slice(0, 80) || 'Фото';
    return new File([blob], `${stem}-${i + 1}.${formats[blob.type]}`, { type: blob.type });
  }
  save.onclick = () => {
    const f = output(selected);
    download(f.name, f);
  };
  zip.onclick = async () => {
    const batch = results.flatMap((r, i) => (r.blob ? [output(i)] : []));
    zip.disabled = true;
    try {
      const { archive } = await import('./archive.js');
      download('photos.zip', await archive(batch));
    } catch {
      say('Не удалось собрать архив. Скачайте файлы по отдельности.');
    } finally {
      zip.disabled = false;
    }
  };
  async function process() {
    if (busy) return;
    busy = true;
    const tick = version;
    let bytes = 0;
    try {
      for (const [i, f] of files.entries()) {
        bar.textContent = `Обработка ${i + 1} из ${files.length}`;
        let result;
        try {
          result = await convert(f, mime.value, +edge.value, +q.value / 100);
        } catch (e) {
          result = { error: e.message };
        }
        if (tick !== version) return;
        if (result.blob) {
          if (bytes + result.blob.size > 128 * 1024 * 1024)
            result = {
              error: 'Результат превысит 128 МБ. Уменьшите размер или выберите меньше фотографий.',
            };
          else bytes += result.blob.size;
        }
        results[i] = result;
        list.children[i].textContent =
          f.name + ' · ' + (result.blob ? sizes(result.blob.size) : 'Ошибка');
        if (i === selected) show();
      }
      const ok = results.filter((r) => r.blob).length;
      zip.hidden = ok < 2;
      zip.textContent = `Скачать ZIP (${ok})`;
      bar.textContent = notice + (files.length > 1 ? ` Готово ${ok} из ${files.length}.` : '');
    } finally {
      busy = false;
      if (tick !== version) {
        clearTimeout(timer);
        timer = setTimeout(process, 140);
      }
    }
  }
  function schedule() {
    version++;
    clearTimeout(timer);
    results = [];
    zip.hidden = true;
    save.disabled = true;
    $('#saved').textContent = '';
    $('#weight').textContent = '';
    $('#percent').textContent = q.value + '%';
    $('#quality-label').hidden = mime.value === 'image/png';
    $('#warn').textContent =
      mime.value === 'image/jpeg'
        ? 'Прозрачные области станут белыми.'
        : mime.value === 'image/png'
          ? 'PNG сохраняется без потерь при кодировании.'
          : '';
    $('#warn').hidden = !$('#warn').textContent;
    if (files.length) {
      if (example || $('#photo-name').textContent === files[selected].name) {
        bar.textContent = 'Обработка…';
      } else show();
      for (const [i, b] of [...list.children].entries()) b.textContent = files[i].name;
      timer = setTimeout(process, 160);
    }
  }
  function load(batch) {
    if (!batch.length) return;
    files = Array.from(batch).slice(0, 12);
    notice = batch.length > 12 ? 'Взяты первые 12 файлов.' : '';
    selected = 0;
    list.hidden = files.length === 1;
    results = [];
    show();
    list.replaceChildren(
      ...files.map((f, i) =>
        button(f.name, () => {
          selected = i;
          show();
        }),
      ),
    );
    schedule();
  }
  $('#pick').onclick = () => input.click();
  input.onchange = () => {
    if (input.files.length) {
      example = false;
      load(input.files);
      input.value = '';
    }
  };
  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    root.classList.add('dropping');
  });
  document.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) root.classList.remove('dropping');
  });
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    root.classList.remove('dropping');
    if (e.dataTransfer.files.length) {
      example = false;
      load(e.dataTransfer.files);
    }
  });
  q.oninput = mime.onchange = edge.onchange = schedule;
  const initial = await sample();
  if (example) load([initial]);
}
