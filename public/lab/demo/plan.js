const stages = ['В планах', 'В работе', 'Готово'];
function today() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function valid(items) {
  return (
    Array.isArray(items) &&
    items.length <= 500 &&
    items.every(
      (item) =>
        item &&
        typeof item.name === 'string' &&
        item.name.trim() &&
        item.name.length <= 130 &&
        typeof item.due === 'string' &&
        (!item.due ||
          (/^\d{4}-\d\d-\d\d$/.test(item.due) &&
            !isNaN(Date.parse(item.due)) &&
            new Date(item.due).toISOString().slice(0, 10) === item.due)) &&
        Number.isInteger(item.stage) &&
        stages[item.stage] !== undefined,
    )
  );
}
export function startPlan(root, { store, el, button, say, saveJSON }) {
  const db = store('plan', [], valid);
  let items = db.read(),
    editing = null,
    drag = null,
    previous = null;
  root.innerHTML = `<form class="form-row board-edit" autocomplete="off">
    <label>Задача<input maxlength="130" name="task" required placeholder="Что нужно сделать?"></label>
    <label>Срок<input type="date" name="due" min="0001-01-01" max="9999-12-31"></label>
    <label>Этап<select name="stage"></select></label>
    <button class="primary" type="submit">Добавить</button><button type="button" id="cancel" hidden>Отмена</button>
    </form>
    <div class="spread board-bar"><strong id="summary" aria-live="polite"></strong><div class="tools">
      <button id="sample-board">Пример доски</button><button id="undo" disabled>Отменить действие</button>
      <button id="backup">Скачать JSON</button><button id="restore">Загрузить JSON</button>
      <input type="file" id="board-file" hidden accept=".json,application/json">
    </div></div>
    <div class="tools" id="transfer" hidden></div><div class="board"></div>
    <p class="muted">Нажмите на название, чтобы изменить задачу. Переносите задачи мышью или выбирайте этап в списке. Доску можно перенести на другое устройство через JSON.</p>`;
  const $ = (s) => root.querySelector(s),
    form = $('form'),
    { task, due, stage } = form.elements;
  function choices(select, value) {
    stages.forEach((s, i) => select.add(new Option(s, i)));
    select.value = String(value);
  }
  choices(stage, 0);
  function reset() {
    form.reset();
    editing = null;
    $('#cancel').hidden = true;
    $('button[type=submit]').textContent = 'Добавить';
  }
  function change(update, message) {
    previous = structuredClone(items);
    update();
    if (db.write(items)) say(message);
    if (editing && !items.includes(editing)) reset();
    render();
  }
  function move(item, i) {
    if (item.stage === i) return;
    change(() => {
      item.stage = i;
      if (editing === item) stage.value = String(i);
    }, 'Этап обновлён.');
  }
  function card(item) {
    const box = el('article', null, 'task');
    box.draggable = true;
    box.ondragstart = (e) => {
      drag = item;
      e.dataTransfer.setData('text/plain', item.name);
      e.dataTransfer.effectAllowed = 'move';
    };
    box.ondragend = () => {
      drag = null;
      root.querySelectorAll('.drop').forEach((x) => x.classList.remove('drop'));
    };
    const name = button(
      item.name,
      () => {
        task.value = item.name;
        due.value = item.due;
        stage.value = String(item.stage);
        editing = item;
        $('#cancel').hidden = false;
        $('button[type=submit]').textContent = 'Сохранить';
        task.focus();
      },
      'task-name',
    );
    name.setAttribute('aria-label', 'Изменить задачу «' + item.name + '»');
    box.append(name);
    if (item.due) {
      const late = item.due < today() && item.stage !== 2;
      const date = el(
        'time',
        (late ? 'Просрочено · ' : '') +
          new Date(item.due + 'T12:00').toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
        late ? 'bad' : 'muted',
      );
      date.dateTime = item.due;
      box.append(date);
    }
    const row = el('div', null, 'spread');
    const select = el('select');
    choices(select, item.stage);
    select.setAttribute('aria-label', 'Этап задачи «' + item.name + '»');
    select.onchange = () => {
      move(item, +select.value);
      $('.board')
        .querySelectorAll('select')
        [[...items].sort((a, b) => a.stage - b.stage).indexOf(item)]?.focus();
    };
    const remove = button('Удалить', () => {
      change(() => items.splice(items.indexOf(item), 1), 'Задача удалена.');
      $('#undo').focus();
    });
    remove.setAttribute('aria-label', 'Удалить задачу «' + item.name + '»');
    row.append(select, remove);
    box.append(row);
    return box;
  }
  function render() {
    $('#undo').disabled = previous === null;
    $('#backup').disabled = !items.length;
    $('#sample-board').hidden = !!items.length;
    $('#summary').textContent =
      `Выполнено ${items.filter((t) => t.stage === 2).length} из ${items.length}`;
    $('.board').replaceChildren(
      ...stages.map((s, i) => {
        const lane = el('section', null, 'lane');
        const group = items.filter((t) => t.stage === i);
        const h = el('h2', s);
        h.append(el('span', group.length));
        lane.append(h, ...group.map(card));
        if (!group.length)
          lane.append(
            el(
              'p',
              [
                'Добавьте первую задачу',
                'Перенесите сюда начатые задачи',
                'Здесь будут завершённые задачи',
              ][i],
              'muted',
            ),
          );
        lane.ondragover = (e) => {
          if (drag) {
            e.preventDefault();
            lane.classList.add('drop');
          }
        };
        lane.ondragleave = (e) => {
          if (!lane.contains(e.relatedTarget)) lane.classList.remove('drop');
        };
        lane.ondrop = (e) => {
          e.preventDefault();
          lane.classList.remove('drop');
          if (drag) move(drag, i);
          drag = null;
        };
        return lane;
      }),
    );
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!task.value.trim()) {
      task.focus();
      return say('Укажите задачу.');
    }
    if (!editing && items.length >= 500)
      return say('На доске помещается 500 задач. Сохраните копию и удалите завершённые.');
    const data = { name: task.value.trim(), due: due.value, stage: +stage.value };
    change(() => {
      if (editing) Object.assign(editing, data);
      else items.push(data);
    }, 'Задача сохранена.');
    reset();
    task.focus();
  };
  $('#cancel').onclick = () => {
    reset();
    task.focus();
  };
  $('#undo').onclick = () => {
    items = previous;
    previous = null;
    reset();
    render();
    if (db.write(items)) say('Действие отменено.');
  };
  $('#backup').onclick = () => saveJSON('plan-' + today(), items);
  $('#restore').onclick = () => $('#board-file').click();
  $('#board-file').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = '';
    try {
      if (f.size > 1000000) throw Error();
      const data = JSON.parse(await f.text());
      if (!valid(data)) throw Error();
      const incoming = data.map(({ name, due, stage }) => ({ name, due, stage }));
      function load(append) {
        if (append && items.length + incoming.length > 500)
          return say('Вместе получится больше 500 задач. Выберите меньший список.');
        change(() => {
          items = append ? [...items, ...incoming] : incoming;
        }, 'Доска загружена.');
        reset();
        $('#transfer').hidden = true;
        task.focus();
      }
      if (!items.length) return load(false);
      const choices = $('#transfer');
      choices.hidden = false;
      const cancel = button('Отмена', () => {
        choices.hidden = true;
        $('#restore').focus();
      });
      const add = button('Добавить к текущим', () => load(true), 'primary');
      choices.replaceChildren(
        el('span', 'Задач в файле — ' + incoming.length + '.'),
        add,
        button('Заменить доску', () => {
          if (confirm('Заменить текущую доску задачами из файла?')) load(false);
        }),
        cancel,
      );
      add.focus();
    } catch {
      say('Не удалось прочитать файл. Выберите JSON, сохранённый из доски, до 1 МБ.');
    }
  };
  $('#sample-board').onclick = () =>
    change(() => {
      items = [
        'Согласовать текст',
        'Сжать фотографии',
        'Проверить версию для телефона',
        'Собрать главную страницу',
        'Подготовить макет',
        'Утвердить структуру',
      ].map((name, i) => ({ name, stage: [0, 0, 0, 1, 2, 2][i], due: '' }));
    }, 'Открыт учебный пример. Кнопка отмены вернёт пустую доску.');
  render();
}
