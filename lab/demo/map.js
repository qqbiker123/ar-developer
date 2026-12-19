import { generateWorld } from './world/generate.js';
import { BIOMES, DEFAULTS, isWater } from './world/world.js';
import { bindGrid, icon, iconButton, paintCells, savePng, stage } from './editor-tools.js';

const RESOLUTION = 1024;
const MAX_UNDO = 40;
const initial = { seed: DEFAULTS.seed, size: DEFAULTS.size, water: DEFAULTS.waterPercent, edit: {} };

function validMap(data) {
  return (
    typeof data?.seed === 'string' &&
    data.seed.trim() &&
    data.seed.length <= 60 &&
    [64, 128].includes(data.size) &&
    (data.water === undefined ||
      (Number.isInteger(data.water) && data.water >= 10 && data.water <= 85)) &&
    data.edit &&
    typeof data.edit === 'object' &&
    !Array.isArray(data.edit) &&
    Object.entries(data.edit).every(
      ([index, key]) => /^\d+$/.test(index) && +index < data.size ** 2 && Object.hasOwn(BIOMES, key),
    )
  );
}

// Relief is derived from the same world data as the editing grid. The small
// terrain marks always land in the same places for a given landscape.
function drawTile(ctx, cell, kind, heightAbove) {
  const { x, y, height } = cell;
  const stamp = Math.floor(height * 10000);
  const relief = Math.round((height - heightAbove) * 360);
  ctx.save();
  ctx.translate(x * 16, y * 16);
  ctx.fillStyle = BIOMES[kind].color;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = relief > 0 ? '#fffbe6' : '#102038';
  ctx.globalAlpha = Math.min(0.23, (Math.abs(relief) + (stamp % 9)) / 100);
  ctx.fillRect(0, 0, 16, 16);
  ctx.globalAlpha = 1;
  if (kind === 'forest' && stamp % 3 === 0) {
    ctx.fillStyle = '#2c5346';
    ctx.fillRect(7, 2, 2, 12);
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillRect(3, 8, 10, 4);
    ctx.fillStyle = '#70944e';
    ctx.fillRect(5, 5, 2, 4);
    ctx.fillRect(3, 8, 2, 2);
  } else if ((kind === 'mountain' || kind === 'snow') && stamp % 3 === 0) {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < 2 || kind === 'snow' ? '#fffced' : '#bdb599';
      ctx.fillRect(7 - i, 2 + i * 2, i + 1, 2);
      ctx.fillStyle = kind === 'snow' ? '#a4b2b4' : '#676653';
      ctx.fillRect(8, 2 + i * 2, i + 1, 2);
    }
  } else if (isWater(kind) && stamp % 12 === 0) {
    ctx.fillStyle = '#b3eaf14a';
    ctx.fillRect(4, 6, 7, 1);
    ctx.fillRect(8, 9, 5, 1);
  } else if (kind === 'plain' && stamp % 7 === 0) {
    ctx.fillStyle = '#53673280';
    ctx.fillRect(4, 9, 2, 3);
    ctx.fillRect(9, 5, 2, 4);
  }
  ctx.restore();
}

function range(name, label, min, max) {
  return `<label class="ed-slider">${label}<input name="${name}" type="range" min="${min}" max="${max}"><output id="${name}-value"></output></label>`;
}

export function startMap(root, api) {
  const { say, store } = api;
  const db = store('worldforge', initial, validMap);
  const past = [];
  const future = [];
  let state = { ...initial, ...db.read() };
  let world;
  let stroke;
  let settlements;
  let showTowns = true;
  let pending = false;
  root.classList.add('ed-workspace');
  root.innerHTML =
    stage(
      'Карта мира. Проведите кистью по карте, чтобы изменить ландшафт.',
      iconButton('towns', 'pin', 'Показать поселения'),
      '<span id="population"></span><span id="cell-info"></span>',
    ) +
    `
    <div class="ed-controls">
      <form class="ed-group">
        <h2>Параметры мира</h2>
        <div class="ed-seed">
          <label>Ключ карты<input name="seed" autocomplete="off" maxlength="60" required></label>
          ${iconButton('random', 'shuffle', 'Создать случайный мир')}
          <label>Размер<select name="size"><option value="64">64 × 64</option><option value="128">128 × 128</option></select></label>
        </div>
        ${range('water', 'Вода', 10, 85)}
        <button type="submit">Сгенерировать</button>
      </form>
      <div class="ed-group">
        <h2>Ландшафт</h2>
        <div class="ed-swatches">
          ${Object.entries(BIOMES)
            .map(
              ([key, { label, color }]) =>
                `<button type="button" style="--swatch:${color}" data-biome="${key}" aria-label="${label}" title="${label}"></button>`,
            )
            .join('')}
        </div>
        <div class="ed-brush">
          <label>Биом<select id="brush"></select></label>
          <label>Кисть<select id="ed-weight"><option value="1">1 × 1</option><option value="3">3 × 3</option><option value="5">5 × 5</option><option value="9">9 × 9</option></select></label>
        </div>
      </div>
      <button id="png" class="primary" type="button">${icon('download')}Скачать PNG</button>
    </div>`;
  const get = (selector) => root.querySelector(selector);
  const form = get('form');
  const { seed, size, water } = form.elements;
  const canvas = get('.artboard');
  canvas.width = canvas.height = RESOLUTION;
  const ctx = canvas.getContext('2d');
  const terrain = document.createElement('canvas');
  terrain.width = terrain.height = RESOLUTION;
  const painter = terrain.getContext('2d');
  const brush = get('#brush');
  for (const [key, biome] of Object.entries(BIOMES)) brush.add(new Option(biome.label, key));

  function biome(i) {
    return stroke?.[i] ?? state.edit[i] ?? world.cells[i].biome;
  }
  function tile(index) {
    const cell = world.cells[index];
    drawTile(painter, cell, biome(index), world.cells[index - state.size]?.height ?? cell.height);
  }
  function controls() {
    water.value = state.water;
    water.oninput();
    size.value = state.size;
    seed.value = state.seed;
  }
  function rebuild() {
    world = generateWorld({
      ...DEFAULTS,
      seed: state.seed,
      size: state.size,
      waterPercent: state.water,
    });
    const scale = RESOLUTION / (state.size * 16);
    painter.setTransform(scale, 0, 0, scale, 0, 0);
    for (let i = 0; i < world.cells.length; i++) tile(i);
    get('#ed-size').textContent = `${state.size} × ${state.size}`;
    get('#cell-info').textContent = showTowns ? 'Золотая метка — столица' : '';
    controls();
  }
  function render() {
    pending = false;
    ctx.drawImage(terrain, 0, 0);
    settlements = world.settlements.filter((town) =>
      ['plain', 'coast', 'forest'].includes(biome(town.y * state.size + town.x)),
    );
    if (showTowns) {
      for (const town of settlements) {
        const unit = RESOLUTION / state.size;
        const x = (town.x + 0.5) * unit;
        const y = (town.y + 0.5) * unit;
        const capital = town.type === 'capital';
        ctx.beginPath();
        ctx.arc(x, y, capital ? 11 : 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#15232c';
        ctx.lineWidth = 4;
        ctx.fillStyle = capital ? '#ffd363' : '#fffdf5';
        ctx.fill();
        ctx.stroke();
      }
    }
    get('#towns').setAttribute('aria-pressed', String(showTowns));
    get('#population').textContent = showTowns ? `Поселений: ${settlements.length}` : 'Метки скрыты';
    get('#undo').disabled = !past.length;
    get('#redo').disabled = !future.length;
  }
  function inspect(x, y) {
    const town = showTowns && settlements.find((t) => t.x === x && t.y === y);
    const label = town ? town.name : BIOMES[biome(y * state.size + x)].label;
    get('#cell-info').textContent = `${label} · ${x + 1}, ${y + 1}`;
  }
  function setState(next, message) {
    const changed = next.seed !== state.seed || next.size !== state.size || next.water !== state.water;
    const previous = state;
    state = next;
    if (changed) rebuild();
    else {
      for (const key of new Set([...Object.keys(previous.edit), ...Object.keys(next.edit)])) {
        if (previous.edit[key] !== next.edit[key]) tile(+key);
      }
    }
    render();
    if (db.write(state)) say(message);
  }
  function commit(next, message) {
    past.push(state);
    if (past.length > MAX_UNDO) past.shift();
    future.length = 0;
    setState(next, message);
  }

  water.oninput = () => {
    get('#water-value').value = `${water.value}%`;
  };
  get('#random').onclick = () => {
    seed.value = 'terra-' + Math.random().toString(36).slice(2, 8);
    form.requestSubmit();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const key = seed.value.trim();
    if (!key) {
      say('Введите ключ карты.');
      seed.focus();
      return;
    }
    commit(
      { seed: key, size: Number(size.value), water: Number(water.value), edit: {} },
      `Мир «${key}» создан. Предыдущую карту можно вернуть кнопкой «Отменить».`,
    );
    controls();
  };

  function select(kind) {
    brush.value = kind;
    for (const button of root.querySelectorAll('[data-biome]')) {
      button.setAttribute('aria-pressed', String(button.dataset.biome === kind));
    }
  }
  brush.onchange = () => select(brush.value);
  for (const button of root.querySelectorAll('[data-biome]'))
    button.onclick = () => select(button.dataset.biome);
  select('forest');
  get('#undo').onclick = () => {
    future.push(state);
    setState(past.pop(), 'Последнее изменение отменено.');
  };
  get('#redo').onclick = () => {
    past.push(state);
    setState(future.pop(), 'Изменение восстановлено.');
  };
  get('#towns').onclick = () => {
    showTowns = !showTowns;
    get('#cell-info').textContent = showTowns ? 'Золотая метка — столица' : '';
    render();
  };
  get('#png').onclick = () => {
    render();
    savePng(canvas, 'worldforge-map.png', api);
  };

  const width = () => Number(get('#ed-weight').value);
  function paint(x, y) {
    paintCells(state.size, x, y, width(), (i) => {
      if (biome(i) === brush.value) return;
      stroke[i] = brush.value;
      tile(i);
    });
    if (!pending) {
      pending = true;
      requestAnimationFrame(() => {
        if (pending) render();
      });
    }
  }
  bindGrid(root, {
    size: () => state.size,
    width,
    describe: (x, y) => BIOMES[biome(y * state.size + x)].label,
    begin(x, y) {
      stroke = {};
      paint(x, y);
      return true;
    },
    move: paint,
    finish() {
      const keys = Object.keys(stroke);
      if (keys.length) {
        const edit = { ...state.edit, ...stroke };
        for (const key of keys) {
          if (world.cells[key].biome === edit[key]) delete edit[key];
        }
        commit({ ...state, edit }, `${BIOMES[brush.value].label}. Изменено клеток: ${keys.length}.`);
      }
      stroke = null;
    },
    inspect,
  });
  rebuild();
  render();
}
