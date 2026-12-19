const example = {
  title: 'Обработка заявки клиента',
  nextId: 6,
  steps: [
    { id: 1, name: 'Получить заявку', next: 2 },
    { id: 2, name: 'Проверить контакты', next: 3 },
    { id: 3, name: 'Согласовать срок', next: 4 },
    { id: 4, name: 'Подготовить предложение', next: 5 },
    { id: 5, name: 'Отправить предложение', next: null },
  ],
};

const isId = (n) => Number.isSafeInteger(n) && n > 0;
const maxSteps = 1000;
const isText = (s, length) => typeof s === 'string' && s.length <= length && !/[\r\n]/.test(s);
function valid(data) {
  if (!Array.isArray(data?.steps) || !data.steps.length || !isId(data.nextId)) return false;
  if (data.title !== undefined && !isText(data.title, 90)) return false;
  const ids = new Set();
  for (const step of data.steps) {
    if (!isId(step?.id) || ids.has(step.id) || step.id >= data.nextId || !isText(step.name, 70))
      return false;
    ids.add(step.id);
  }
  return data.steps.every((step) => step.next === null || ids.has(step.next));
}

// Old browser saves have no title. Never spread untrusted JSON into the document.
function readFlow(data) {
  return {
    title: data.title ?? example.title,
    nextId: data.nextId,
    steps: data.steps.map(({ id, name, next }) => ({ id, name, next })),
  };
}

// Follow the actual route, then check disconnected branches separately.
function trace(steps) {
  const index = new Map(steps.map((step, i) => [step.id, i]));
  const visited = new Set();
  const loops = new Set();
  const route = [];
  for (const start of steps) {
    if (visited.has(start.id)) continue;
    const branch = new Set();
    let step = start;
    while (step && !visited.has(step.id)) {
      if (start === steps[0]) route.push(step);
      branch.add(step.id);
      visited.add(step.id);
      const next = steps[index.get(step.next)];
      if (branch.has(step.next)) loops.add(step.id);
      step = next;
    }
  }
  const main = new Set(route.map((s) => s.id));
  const detached = steps.filter((s) => !main.has(s.id));
  return { route, detached, loops, number: (id) => index.get(id) + 1 };
}

export function startFlow(root, { store, el, button, say, saveJSON }) {
  const db = store('flowcraft', example, valid);
  let state = readFlow(db.read());
  let selected = state.steps[0].id;
  let editing = null;
  let analysis;
  const past = [],
    future = [];
  root.innerHTML = `
    <div class="fc-bar spread">
      <label class="fc-title"><span class="sr-only">Название схемы</span>
        <input id="fc-title" maxlength="90" placeholder="Название схемы" required>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 5 4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15z"/></svg>
      </label>
      <div class="tools">
        <button id="fc-undo" aria-label="Отменить действие" title="Отменить действие"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5 3 10l5 5m-5-5h11a6 6 0 0 1 6 6v3"/></svg></button>
        <button id="fc-redo" aria-label="Повторить действие" title="Повторить действие"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v3"/></svg></button>
        <button id="fc-import">Импорт</button>
        <input hidden type="file" id="fc-file" accept=".json,application/json">
        <button class="primary" id="export">Экспорт JSON</button>
      </div>
    </div>
    <p class="fc-message" role="status"></p>
    <div class="fc-studio">
      <div class="fc-paper">
        <div class="fc-caption spread">
          <h2>Маршрут</h2>
          <span class="numeric" id="fc-total"></span>
        </div>
        <ol id="flow-preview" class="fc-path" aria-label="Путь по схеме"></ol>
        <div id="fc-finish"></div>
        <div id="fc-unlinked" hidden>
          <h3>Вне маршрута</h3>
          <p class="muted">Укажите переход к этим блокам или удалите лишние.</p>
          <ol class="fc-path" aria-label="Блоки вне маршрута"></ol>
        </div>
      </div>
      <div class="fc-editor stack">
        <div class="spread">
          <h2 id="fc-selected"></h2>
          <button id="fc-back">К схеме ↑</button>
        </div>
        <label>Название блока<input id="fc-name" maxlength="70" required placeholder="Какое действие выполнить?"></label>
        <label>Следующий шаг<select id="fc-next"></select></label>
        <div class="tools">
          <button id="add" class="primary">+ Вставить после</button>
          <button id="fc-delete">Удалить</button>
        </div>
        <div class="fc-check stack">
          <div class="spread">
            <h3>Проверка связей</h3>
            <button id="validate">Проверить</button>
          </div>
          <p id="validation" role="status"></p>
          <button id="fc-repair">Соединить по номерам</button>
        </div>
        <div class="fc-footer">
          <p class="muted" id="fc-saving">Схема сохраняется в этом браузере.</p>
          <button id="reset">Вернуть шаблон</button>
        </div>
      </div>
    </div>`;
  const $ = (selector) => root.querySelector(selector);
  const title = $('#fc-title'),
    name = $('#fc-name'),
    next = $('#fc-next');
  const current = () => state.steps.find((s) => s.id === selected);
  const label = (step) => step.name.trim() || 'Без названия';
  const snapshot = () => ({ state: structuredClone(state), selected });

  function record() {
    past.push(snapshot());
    if (past.length > 50) past.shift();
    future.length = 0;
  }
  function save() {
    say('');
    const ok = db.write(state);
    $('#fc-saving').textContent = ok
      ? 'Схема сохранена в этом браузере.'
      : 'Сохранение недоступно. Скачайте JSON, чтобы не потерять схему.';
    $('#fc-saving').classList.toggle('bad', !ok);
    $('.fc-message').textContent = '';
  }
  function mutate(change) {
    record();
    change();
    save();
    render();
  }
  function restore(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    ({ state, selected } = from.pop());
    editing = null;
    save();
    render();
  }
  function openEditor(id) {
    selected = id;
    render();
    name.focus({ preventScroll: true });
    name.select();
    $('.fc-editor').scrollIntoView({ block: 'nearest' });
  }
  function showSelected() {
    const node = $('.fc-node[aria-current="step"]');
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: 'center' });
  }
  function addStep() {
    if (state.steps.length >= maxSteps || state.nextId >= Number.MAX_SAFE_INTEGER) return;
    mutate(() => {
      const previous = current();
      const id = state.nextId++;
      const step = { id, name: 'Новый шаг', next: previous.next };
      previous.next = id;
      state.steps.splice(state.steps.indexOf(previous) + 1, 0, step);
      selected = id;
    });
    name.focus();
    name.select();
  }
  function removeStep() {
    if (state.steps.length < 2) return;
    mutate(() => {
      const removed = current();
      const position = state.steps.indexOf(removed);
      state.steps.splice(position, 1);
      const target = removed.next === selected ? null : removed.next;
      for (const step of state.steps) {
        if (step.next === selected) step.next = step.id === target ? null : target;
      }
      // The first array element is always the entry, even for reordered paths.
      if (position === 0 && target) {
        const start = state.steps.findIndex((step) => step.id === target);
        state.steps.unshift(...state.steps.splice(start, 1));
      }
      selected = target || (state.steps[position] ?? state.steps.at(-1)).id;
    });
    name.focus();
  }
  function item(step, linked) {
    const row = el('li');
    const btn = button('', () => openEditor(step.id), 'fc-node');
    if (step.id === selected) btn.setAttribute('aria-current', 'step');
    if (analysis.loops.has(step.id) || !step.name.trim()) btn.classList.add('fc-issue');
    const index = analysis.number(step.id);
    const id = el('span', String(index).padStart(2, '0'), 'fc-number');
    const caption = el('span', label(step), 'fc-step-title');
    btn.append(id, caption);
    if (!linked || analysis.loops.has(step.id)) {
      const text = step.next == null ? 'Конец' : '→ ' + analysis.number(step.next);
      btn.append(el('span', text, 'fc-target'));
    }
    row.append(btn);
    return row;
  }

  function report(checked = false) {
    const { detached, loops, number } = analysis;
    const issues = [];
    if (!state.title.trim()) issues.push('Укажите название схемы.');
    const blank = state.steps.find((step) => !step.name.trim());
    if (blank) issues.push('Заполните название блока ' + number(blank.id) + '.');
    if (loops.size) {
      const end = state.steps.find((step) => loops.has(step.id));
      issues.push(
        'Цикл из блока ' + number(end.id) + ' в блок ' + number(end.next) + '. Измените переход.',
      );
    }
    if (detached.length)
      issues.push(
        'Вне маршрута — ' + detached.length + '. Первый пропуск — блок ' + number(detached[0].id) + '.',
      );
    const text =
      issues.join(' ') ||
      (checked
        ? 'Проверено блоков — ' + state.steps.length + '. Пропусков и циклов нет.'
        : 'Все блоки связаны. Маршрут доходит до конца.');
    $('#validation').className = issues.length ? 'bad' : '';
    if ($('#validation').textContent !== text) $('#validation').textContent = text;
    $('#fc-repair').hidden = !loops.size && !detached.length;
    return issues.length;
  }

  function render() {
    const step = current();
    analysis = trace(state.steps);
    const { route, detached, loops, number } = analysis;
    $('#fc-undo').disabled = !past.length;
    $('#fc-redo').disabled = !future.length;
    $('#fc-delete').disabled = state.steps.length === 1;
    $('#add').disabled = state.steps.length >= maxSteps || state.nextId >= Number.MAX_SAFE_INTEGER;
    $('#fc-total').textContent = 'В маршруте ' + route.length + ' из ' + state.steps.length;
    $('#fc-selected').textContent = 'Блок ' + number(selected);
    title.value = state.title;
    name.value = step.name;
    next.replaceChildren(new Option('Завершить маршрут', ''));
    for (const other of state.steps) {
      if (other !== step || step.next === selected) {
        next.add(new Option(number(other.id) + '. ' + label(other), String(other.id)));
      }
    }
    next.value = step.next ?? '';
    $('#flow-preview').replaceChildren(...route.map((s) => item(s, true)));
    $('#fc-unlinked').hidden = !detached.length;
    $('#fc-unlinked ol').replaceChildren(...detached.map((s) => item(s, false)));
    const last = route.at(-1);
    const loop = loops.has(last.id);
    $('#fc-finish').classList.toggle('bad', loop);
    $('#fc-finish').textContent = loop ? 'Цикл к блоку ' + number(last.next) : 'Конец маршрута';
    report();
  }

  // Group a continuous typing session into a single undo action.
  for (const field of [name, title]) {
    field.onblur = () => {
      editing = null;
    };
    field.oninput = () => {
      if (editing !== field) record();
      editing = field;
      if (field === title) state.title = title.value;
      else {
        const step = current();
        step.name = name.value;
        const node = $('.fc-node[aria-current="step"]');
        node.querySelector('.fc-step-title').textContent = label(step);
        node.classList.toggle('fc-issue', !step.name.trim() || analysis.loops.has(selected));
      }
      save();
      $('#fc-undo').disabled = false;
      $('#fc-redo').disabled = true;
      report();
    };
  }
  next.onchange = () =>
    mutate(() => {
      current().next = next.value ? Number(next.value) : null;
    });
  $('#fc-back').onclick = showSelected;
  $('#add').onclick = addStep;
  $('#fc-delete').onclick = removeStep;
  $('#fc-undo').onclick = () => restore(past, future);
  $('#fc-redo').onclick = () => restore(future, past);
  root.addEventListener('keydown', (event) => {
    if (
      event.target.matches('input,select') ||
      !(event.metaKey || event.ctrlKey) ||
      event.code !== 'KeyZ'
    )
      return;
    event.preventDefault();
    if (event.shiftKey) restore(future, past);
    else restore(past, future);
  });
  $('#fc-repair').onclick = () => {
    mutate(() =>
      state.steps.forEach((s, i) => {
        s.next = state.steps[i + 1]?.id ?? null;
      }),
    );
    $('#validate').focus();
  };
  $('#validate').onclick = () => {
    const issues = report(true);
    if (issues) {
      const problem =
        state.steps.find((s) => !s.name.trim()) ||
        state.steps.find((s) => analysis.loops.has(s.id)) ||
        analysis.route.at(-1);
      if (!state.title.trim()) title.focus();
      else {
        selected = problem.id;
        render();
        (problem.name.trim() ? next : name).focus();
      }
    } else if (state.steps.length <= 30 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const nodes = $('#flow-preview').querySelectorAll('button');
      nodes.forEach((node, i) => {
        node.animate(
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-4px)' },
            { transform: 'translateY(0)' },
          ],
          { duration: 310, delay: i * Math.min(115, 1100 / nodes.length), easing: 'ease-out' },
        );
      });
    }
  };
  $('#reset').onclick = () =>
    mutate(() => {
      state = structuredClone(example);
      selected = state.steps[0].id;
    });
  $('#export').onclick = () => saveJSON('flowcraft-client-request', state);
  const file = $('#fc-file');
  $('#fc-import').onclick = () => file.click();
  file.onchange = async () => {
    const input = file.files[0];
    file.value = '';
    if (!input) return;
    let data;
    try {
      if (input.size > 1024 * 1024) throw Error();
      data = JSON.parse(await input.text());
      if (!valid(data) || data.steps.length > maxSteps) throw Error();
    } catch {
      $('.fc-message').textContent =
        'Схема не изменилась. Выберите JSON FlowCraft до 1 МБ с уникальными блоками и существующими переходами (до 1000 блоков).';
      return;
    }
    mutate(() => {
      state = readFlow(data);
      selected = state.steps[0].id;
    });
    $('.fc-message').textContent = 'Схема открыта. Предыдущую версию можно вернуть кнопкой отмены.';
    $('#fc-import').focus();
  };
  render();
}
