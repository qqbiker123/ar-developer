// Both drawing surfaces use integer cells. Paths between pointer events must also
// be painted, especially when a finger moves fast across the smaller phone view.
const paths = {
  undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  newWindow: 'M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5',
  draw: 'm4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM13 7l4 4',
  erase: 'M11 20H8l-5-5a1 1 0 0 1 0-1L14 3a1 1 0 0 1 1 0l6 6a1 1 0 0 1 0 1L11 20m-3-10 7 6m-4 4h10',
  bucket: 'm10 5 7 7-8 8-7-7 8-8Zm-5-3 6 6M4 13h12m4 2c-2 2-3 5 0 5s2-3 0-5Z',
  picker: 'm13 8 3-4a2.8 2.8 0 0 1 4 4l-4 3M11 6l7 7m-6-4-8 8v3h3l8-8',
  shuffle: 'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q1-2 3-2h3m-3-3 3 3-3 3',
  grid: 'M4 4h16v16H4zm5 0v16m6 0V4M4 9h16m0 6H4',
  trash: 'M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 5v5m4-5v5',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};

export function icon(name) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

export function iconButton(id, glyph, title) {
  return `<button type="button" class="ed-icon" id="${id}" title="${title}" aria-label="${title}">${icon(glyph)}</button>`;
}

export function stage(name, controls, footer) {
  return `<div class="ed-stage">
    <div class="ed-bar">
      <strong id="ed-size"></strong>
      ${controls}
      ${iconButton('undo', 'undo', 'Отменить')}
      ${iconButton('redo', 'redo', 'Повторить')}
    </div>
    <div class="ed-paper">
      <canvas class="canvas artboard" tabindex="0" aria-label="${name}" aria-describedby="ed-guide"></canvas>
      <span class="ed-cursor" hidden></span>
    </div>
    <div class="ed-footer">${footer}</div>
    <span class="sr-only" id="ed-position" aria-live="polite"></span>
    <span class="sr-only" id="ed-guide">Стрелки перемещают курсор, пробел применяет инструмент. Для отмены нажмите Control или Command и Z. Для повтора добавьте Shift.</span>
  </div>`;
}

export function bindGrid(root, { size, width, begin, move, finish, inspect, describe }) {
  const canvas = root.querySelector('.artboard');
  const cursor = root.querySelector('.ed-cursor');
  let active;
  let previous;
  let keyboard = [0, 0];
  const clamp = (n) => Math.min(size() - 1, Math.max(0, n));
  function mark(point) {
    keyboard = point;
    const [x, y] = point;
    const radius = Math.floor(width() / 2);
    const percent = (n) => (n / size()) * 100 + '%';
    cursor.style.left = percent(clamp(x - radius));
    cursor.style.top = percent(clamp(y - radius));
    cursor.style.width = percent(clamp(x + radius) - clamp(x - radius) + 1);
    cursor.style.height = percent(clamp(y + radius) - clamp(y - radius) + 1);
    cursor.hidden = false;
    inspect?.(x, y);
  }
  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return [
      clamp(Math.floor(((event.clientX - rect.left) / rect.width) * size())),
      clamp(Math.floor(((event.clientY - rect.top) / rect.height) * size())),
    ];
  }
  function paint(point) {
    if (point[0] === previous[0] && point[1] === previous[1]) return;
    let [x, y] = previous;
    const [endX, endY] = point;
    const dx = Math.abs(endX - x);
    const dy = -Math.abs(endY - y);
    const stepX = x < endX ? 1 : -1;
    const stepY = y < endY ? 1 : -1;
    let error = dx + dy;
    while (x !== endX || y !== endY) {
      const twice = error * 2;
      if (twice >= dy) {
        error += dy;
        x += stepX;
      }
      if (twice <= dx) {
        error += dx;
        y += stepY;
      }
      move(x, y);
    }
    previous = point;
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (active !== undefined || event.button !== 0 || !event.isPrimary) return;
    previous = position(event);
    mark(previous);
    if (!begin(...previous)) return;
    inspect?.(...previous);
    active = event.pointerId;
    canvas.setPointerCapture(active);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!event.isPrimary) return;
    const point = position(event);
    if (active === event.pointerId) paint(point);
    mark(point);
  });
  canvas.addEventListener('pointerleave', () => {
    cursor.hidden = true;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      if (active !== event.pointerId) return;
      if (type === 'pointerup') paint(position(event));
      active = undefined;
      finish();
    });
  }
  function announce() {
    const [x, y] = keyboard;
    root.querySelector('#ed-position').textContent =
      `Столбец ${x + 1}, строка ${y + 1}. ${describe(x, y)}`;
  }
  canvas.addEventListener('focus', () => {
    mark(keyboard.map(clamp));
    announce();
  });
  canvas.addEventListener('blur', () => {
    cursor.hidden = true;
  });
  canvas.addEventListener('keydown', (event) => {
    if (active !== undefined) return;
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (begin(...keyboard)) finish();
      inspect?.(...keyboard);
    } else if (delta) {
      event.preventDefault();
      mark(keyboard.map((n, i) => clamp(n + delta[i])));
      announce();
    }
  });
  root.addEventListener('keydown', (event) => {
    if (active !== undefined || event.target.matches('input, select, textarea')) return;
    if ((event.metaKey || event.ctrlKey) && event.code === 'KeyZ') {
      event.preventDefault();
      root.querySelector(event.shiftKey ? '#redo' : '#undo').click();
    }
  });
}

export function paintCells(size, x, y, width, paint) {
  const r = Math.floor(width / 2);
  for (let j = Math.max(0, y - r); j <= Math.min(size - 1, y + r); j++) {
    for (let i = Math.max(0, x - r); i <= Math.min(size - 1, x + r); i++) paint(j * size + i);
  }
}

export function savePng(canvas, name, { download, say }) {
  canvas.toBlob((blob) => {
    if (!blob) return say('Не удалось создать PNG. Попробуйте ещё раз.');
    download(name, blob);
    say(`PNG готов к скачиванию, ${canvas.width} × ${canvas.height} пикселей.`);
  });
}
