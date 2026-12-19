import { bindGrid, icon, iconButton, paintCells, savePng, stage } from './editor-tools.js';
import { lighthouse } from './pixel-sample.js';

const SIZE = 32;
const EMPTY = '#ffffff';
const MAX_HISTORY = 100;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('alex-rusin-portfolio-pixels-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('rooms');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transact(db, change) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('rooms', change ? 'readwrite' : 'readonly');
    const room = tx.objectStore('rooms');
    const request = room.get('demo');
    let board;
    request.onsuccess = () => {
      board = request.result ?? { base: {}, history: [] };
      try {
        ensureHistory(board);
        if (change) {
          change(board);
          room.put(board, 'demo');
        }
      } catch {
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(board);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

const COLORS = [
  '#162134',
  '#283e68',
  '#3e6091',
  '#668cbb',
  '#94bad6',
  '#d8adba',
  '#ffffff',
  '#80525a',
  '#c24a3b',
  '#fa8061',
  '#ffac81',
  '#ffd299',
  '#fff3ce',
  '#50717a',
];
const COLOR_NAMES = [
  'Чернильный',
  'Тёмно-синий',
  'Синий',
  'Васильковый',
  'Голубой',
  'Розовый',
  'Белый',
  'Вишнёвый',
  'Кирпичный',
  'Коралловый',
  'Персиковый',
  'Абрикосовый',
  'Кремовый',
  'Серо-синий',
];
const TOOL_NAMES = { draw: 'Кисть', erase: 'Ластик', bucket: 'Заливка', picker: 'Пипетка' };

function ensureHistory(board) {
  if (!Array.isArray(board?.history) || !board.base) throw new Error('Invalid history');
  board.cursor ??= board.history.length; // Drawings made before undo/redo.
  if (!Number.isInteger(board.cursor) || board.cursor < 0 || board.cursor > board.history.length) {
    throw new Error('Invalid undo position');
  }
}

function frame(board, count = board.cursor) {
  return Object.assign({}, board.base, ...board.history.slice(0, count));
}

function draw(canvas, pixels) {
  const ctx = canvas.getContext('2d');
  const unit = canvas.width / SIZE;
  ctx.fillStyle = EMPTY;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const [index, color] of Object.entries(pixels)) {
    ctx.fillStyle = color;
    ctx.fillRect((index % SIZE) * unit, Math.floor(index / SIZE) * unit, unit, unit);
  }
}

// Only replace connected pixels of the target colour, never cross a row edge.
function fill(pixels, start, color) {
  const target = pixels[start] ?? EMPTY;
  if (color === target) return {};
  const stack = [start];
  const edit = {};
  while (stack.length) {
    const i = stack.pop();
    if (edit[i] || (pixels[i] ?? EMPTY) !== target) continue;
    edit[i] = color;
    if (i % SIZE) stack.push(i - 1);
    if (i % SIZE < SIZE - 1) stack.push(i + 1);
    if (i >= SIZE) stack.push(i - SIZE);
    if (i < SIZE * (SIZE - 1)) stack.push(i + SIZE);
  }
  return edit;
}

export function startPixels(root, api) {
  const { store, say } = api;
  root.classList.add('ed-workspace');
  root.innerHTML =
    stage(
      'Холст PixelSync, 32 на 32 пикселя',
      iconButton('grid', 'grid', 'Сетка') + iconButton('clear', 'trash', 'Очистить холст'),
      `<label class="ed-timeline">История<input id="history" type="range" min="0" max="0" value="0">
      <output id="position">0 / 0</output></label>`,
    ) +
    `
    <div class="ed-controls">
      <div class="ed-group">
        <div class="ed-row">
          <h2>Инструменты</h2>
          <select aria-label="Толщина кисти" id="ed-weight">
            <option value="1">1 пиксель</option><option value="3">3 пикселя</option><option value="5">5 пикселей</option>
          </select>
        </div>
        <div class="ed-tools">
          ${Object.entries(TOOL_NAMES)
            .map(
              ([key, name]) =>
                `<button type="button" id="${key === 'erase' ? 'eraser' : key}" data-tool="${key}">${icon(key)}${name}</button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="ed-group">
        <div class="ed-row">
          <h2>Палитра</h2>
          <label class="ed-color"><output id="hex"></output><input type="color" id="color" aria-label="Свой цвет"></label>
        </div>
        <div class="ed-swatches">
          ${COLORS.map((c, i) => `<button type="button" style="--swatch:${c}" data-color="${c}" aria-label="${COLOR_NAMES[i]} ${c}" title="${COLOR_NAMES[i]} ${c}"></button>`).join('')}
        </div>
      </div>
      <div class="ed-group">
        <button id="sample" type="button">
          <canvas width="64" height="64" aria-hidden="true"></canvas>
          <span>Загрузить пример<small>Маяк на закате</small></span>
        </button>
        <button id="new-window" type="button">${icon('newWindow')}Открыть второе окно</button>
      </div>
      <div class="ed-export">
        <select id="scale" aria-label="Размер PNG">
          <option value="32">32 × 32</option><option value="512">512 × 512</option><option value="1024" selected>1024 × 1024</option>
        </select>
        <button id="export" class="primary" type="button">${icon('download')}Скачать PNG</button>
      </div>
    </div>`;
  const get = (selector) => root.querySelector(selector);
  get('#ed-size').textContent = '32 × 32';
  const canvas = get('.artboard');
  canvas.width = canvas.height = SIZE * 24;
  const tools = root.querySelectorAll('[data-tool]');
  const swatches = root.querySelectorAll('[data-color]');
  const palette = get('#color');
  const weight = get('#ed-weight');
  const history = get('#history');
  const sample = lighthouse();
  draw(get('#sample canvas'), sample);
  const fallback = store('pixels', { base: {}, history: [] });
  const opened = openDatabase().catch(() => null);
  let channel;
  try {
    channel = new BroadcastChannel('alex-rusin-portfolio-pixels');
  } catch {
    // When cross-window messaging is unavailable, visibilitychange still syncs.
  }
  let board = { base: {}, history: [], cursor: 0 };
  let localOnly = false;
  let stroke = null;
  let tool;
  let saving = Promise.resolve();
  let pending = false;
  let showGrid = true;

  function selectTool(key) {
    tool = key;
    for (const button of tools)
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    weight.disabled = tool === 'bucket' || tool === 'picker';
  }
  function selectColor(color) {
    palette.value = color;
    get('#hex').value = color.toUpperCase();
    for (const button of swatches)
      button.setAttribute('aria-pressed', String(button.dataset.color === color));
    if (tool !== 'bucket') selectTool('draw');
  }
  function render() {
    pending = false;
    const count = Number(history.value);
    draw(canvas, Object.assign(frame(board, count), stroke));
    canvas.parentElement.classList.toggle('ed-grid', showGrid);
    get('#position').value = `${count} / ${board.history.length}`;
    get('#undo').disabled = count === 0;
    get('#redo').disabled = count === board.history.length;
    history.disabled = board.history.length === 0;
    get('#grid').setAttribute('aria-pressed', String(showGrid));
  }

  // Serialise reads, edits and history navigation on this tab. The IndexedDB
  // transaction then applies the operation to the latest shared drawing.
  function sync(change) {
    saving = saving
      .then(async () => {
        const db = await opened;
        if (db) {
          board = await transact(db, change);
        } else {
          const saved = localOnly ? board : fallback.read();
          ensureHistory(saved);
          change?.(saved);
          board = saved;
          if (change) localOnly = !fallback.write(board);
        }
        history.max = board.history.length;
        history.value = board.cursor;
        render();
        if (change && !localOnly) channel?.postMessage('changed');
      })
      .catch(() => {
        say('Не удалось открыть историю холста. Проверьте доступ к хранилищу браузера.');
        render();
      });
  }

  function commit(edit) {
    if (!Object.keys(edit).length) return;
    sync((current) => {
      const before = frame(current);
      const delta = {};
      for (const [i, color] of Object.entries(edit)) {
        if (color !== (before[i] ?? EMPTY)) delta[i] = color;
      }
      if (!Object.keys(delta).length) return;
      current.history.length = current.cursor;
      current.history.push(delta);
      if (current.history.length > MAX_HISTORY) Object.assign(current.base, current.history.shift());
      current.cursor = current.history.length;
    });
  }

  function width() {
    return weight.disabled ? 1 : Number(weight.value);
  }
  function paint(x, y) {
    const color = tool === 'erase' ? EMPTY : palette.value;
    paintCells(SIZE, x, y, width(), (i) => {
      stroke[i] = color;
    });
    if (!pending) {
      pending = true;
      requestAnimationFrame(() => {
        if (pending && stroke) render();
      });
    }
  }
  bindGrid(root, {
    size: () => SIZE,
    width,
    describe: (x, y) => frame(board)[y * SIZE + x] ?? EMPTY,
    begin(x, y) {
      const index = y * SIZE + x;
      if (tool === 'picker') {
        selectColor(frame(board)[index] ?? EMPTY);
        say(`Выбран цвет ${palette.value}. Теперь можно рисовать кистью.`);
        return false;
      }
      if (tool === 'bucket') {
        commit(fill(frame(board), index, palette.value));
        return false;
      }
      stroke = {};
      paint(x, y);
      return true;
    },
    move: paint,
    finish() {
      commit(stroke);
      stroke = null;
    },
  });
  for (const button of tools)
    button.onclick = () => selectTool(button.dataset.tool === tool ? 'draw' : button.dataset.tool);
  for (const button of swatches) button.onclick = () => selectColor(button.dataset.color);
  palette.oninput = () => selectColor(palette.value);
  get('#grid').onclick = () => {
    showGrid = !showGrid;
    render();
  };
  get('#sample').onclick = () => {
    commit(sample);
    showGrid = false;
    if (canvas.getBoundingClientRect().top < 0) canvas.scrollIntoView({ block: 'center' });
    say('Пример загружен. К своему рисунку можно вернуться кнопкой «Отменить».');
  };
  get('#clear').onclick = () => {
    commit(Array(SIZE * SIZE).fill(EMPTY));
    showGrid = true;
    say('Холст очищен. Чтобы вернуть рисунок, нажмите «Отменить».');
  };
  get('#undo').onclick = () =>
    sync((current) => {
      current.cursor = Math.max(0, current.cursor - 1);
    });
  get('#redo').onclick = () =>
    sync((current) => {
      current.cursor = Math.min(current.history.length, current.cursor + 1);
    });
  history.oninput = render;
  history.onchange = () => {
    const target = Number(history.value);
    sync((current) => {
      current.cursor = Math.min(target, current.history.length);
    });
  };
  get('#new-window').onclick = () => window.open(location.href, '_blank', 'noopener');
  get('#export').onclick = async () => {
    await saving;
    const image = document.createElement('canvas');
    image.width = image.height = Number(get('#scale').value);
    draw(image, frame(board));
    savePng(image, 'pixelsync.png', api);
  };
  if (channel) channel.onmessage = () => sync();
  window.addEventListener('storage', (event) => {
    if (event.key === fallback.key) sync();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
  });
  selectColor(COLORS[0]);
  render();
  sync();
}
