export function startMonitor(root, { store, el, saveJSON, say }) {
  const valid = (s) =>
    s &&
    ['ok', 'slow', 'down'].includes(s.mode) &&
    Number.isSafeInteger(s.checks) &&
    Number.isSafeInteger(s.incidents) &&
    Array.isArray(s.events) &&
    s.events.every((e) => typeof e === 'string') &&
    (!s.samples ||
      (Array.isArray(s.samples) && s.samples.every((n) => n === null || Number.isFinite(n))));
  const db = store('streampulse', { mode: 'ok', checks: 0, incidents: 0, events: [] }, valid);
  const state = db.read();
  state.samples ??= [];
  root.innerHTML = `<div class="split monitor">
    <div class="stack">
      <div class="spread"><h2>Витрина магазина</h2><strong id="health"></strong></div>
      <div class="plot">
        <div class="spread"><span>Время ответа</span><strong id="response"></strong></div>
        <div class="columns" role="img"></div>
        <div class="spread"><span>Последние 30 проверок</span><span id="rate"></span></div>
      </div>
      <div class="spread"><strong id="checks"></strong><strong id="incidents"></strong></div>
      <div class="tools"><button id="check" class="primary">Проверить</button><button id="auto" aria-pressed="false">Каждые 3 с</button></div>
      <p class="muted">Сценарии меняют ответы локальной модели. Данные в журнале учебные. Автопроверка остановится через минуту или при уходе со страницы.</p>
      <div class="tools"><button data-mode="slow">Замедлить</button><button data-mode="down">Имитировать сбой</button><button data-mode="ok">Восстановить</button></div>
    </div>
    <div class="stack">
      <div class="spread"><h2>Журнал</h2><button id="report">Экспорт JSON</button></div>
      <ol class="monitor-log"></ol>
    </div>
  </div>`;
  const $ = (s) => root.querySelector(s),
    auto = $('#auto');
  let timer = 0,
    remaining = 0;
  function render() {
    const down = state.mode === 'down',
      slow = state.mode === 'slow';
    const samples = state.samples;
    $('#health').textContent = down ? 'Сбой · 503' : slow ? 'Медленно · 200' : 'Доступна · 200';
    $('#health').className = state.mode === 'ok' ? 'good' : 'bad';
    $('#checks').textContent = 'Всего проверок · ' + state.checks;
    $('#incidents').textContent = 'Инцидентов · ' + state.incidents;
    $('#report').disabled = !state.events.length;
    const latest = samples.at(-1);
    $('#response').textContent =
      latest === null ? 'Ошибка 503' : latest ? latest + ' мс' : 'Нет замеров';
    $('#rate').textContent = samples.length
      ? 'Доступность ' +
        ((100 * samples.filter((n) => n !== null).length) / samples.length).toLocaleString('ru-RU', {
          maximumFractionDigits: 1,
        }) +
        '%'
      : '';
    const columns = $('.columns');
    columns.setAttribute(
      'aria-label',
      'Время ответа в миллисекундах. ' + samples.map((n) => n ?? 'сбой').join(', '),
    );
    columns.replaceChildren(
      ...samples.map((n) => {
        const b = el('i', null, n === null ? 'fail' : n > 800 ? 'slow' : 'fast');
        b.style.height = (n === null ? 100 : Math.max(4, n / 15)) + '%';
        b.title = n === null ? 'Сбой' : n + ' мс';
        return b;
      }),
    );
    if (!samples.length) columns.append(el('span', 'Нажмите «Проверить», чтобы получить первый замер.'));
    $('.monitor-log').replaceChildren(
      ...state.events.map((entry) => {
        const li = el('li'),
          parts = entry.split(' — ');
        if (parts.length > 1) li.append(el('span', parts.shift(), 'muted numeric'));
        li.append(el('span', parts.join(' — ')));
        return li;
      }),
    );
    if (!state.events.length)
      $('.monitor-log').append(el('li', 'Здесь появятся проверки и сбои.', 'muted'));
    for (const b of root.querySelectorAll('[data-mode]')) b.disabled = b.dataset.mode === state.mode;
  }
  function check(mode = state.mode) {
    const wasDown = state.mode === 'down',
      failed = mode === 'down';
    const status = failed
      ? wasDown
        ? 'Сбой продолжается'
        : 'Инцидент открыт'
      : wasDown
        ? 'Инцидент закрыт'
        : 'Проверка';
    if (failed && !wasDown) state.incidents++;
    state.checks++;
    state.mode = mode;
    const response = failed
      ? null
      : mode === 'slow'
        ? 900 + ((state.checks * 271) % 530)
        : 115 + ((state.checks * 87) % 215);
    state.samples.push(response);
    state.samples = state.samples.slice(-30);
    const msg = status + ' · ' + (failed ? '503' : `200 OK · ${response} мс`);
    state.events.unshift(new Date().toLocaleTimeString('ru-RU') + ' — ' + msg);
    state.events = state.events.slice(0, 30);
    render();
    if (db.write(state)) say(msg);
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
    auto.setAttribute('aria-pressed', 'false');
    auto.textContent = 'Каждые 3 с';
  }
  auto.onclick = () => {
    if (timer) return stop();
    auto.textContent = 'Остановить';
    auto.setAttribute('aria-pressed', 'true');
    remaining = 20;
    check();
    timer = setInterval(() => {
      if (--remaining > 0) check();
      else stop();
    }, 3000);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);
  $('#check').onclick = () => check();
  for (const b of root.querySelectorAll('[data-mode]')) b.onclick = () => check(b.dataset.mode);
  $('#report').onclick = () => saveJSON('streampulse', { simulation: true, ...state });
  render();
}
