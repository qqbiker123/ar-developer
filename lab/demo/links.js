const initial = {
  nextId: 3,
  links: [
    { id: 1, name: 'Июньская подборка', clicks: 4, sample: true },
    { id: 2, name: 'Материалы вебинара', clicks: 2, sample: true },
  ],
  events: [],
};

const fields = {
  source: 'utm_source',
  medium: 'utm_medium',
  name: 'utm_campaign',
  content: 'utm_content',
  term: 'utm_term',
};
const reserved = Object.values(fields);

// Only public web addresses belong in a campaign. Catch common credential
// parameters, including those embedded in a fragment or a redirect parameter.
function privateValue(value) {
  let text = value;
  for (let i = 0; i < 2; i++) {
    try {
      text = decodeURIComponent(text);
    } catch {
      break;
    }
  }
  return (
    /(?:^|[?#&;/\s])(?:[^&=?#\s]*(?:token|secret|password|signature|session|api[_-]?key)|auth|jwt|sig|key|code|email|phone|pass|pwd|sid)(?:=|\/)/i.test(
      text,
    ) ||
    /\beyJ[\w-]{8,}\.[\w-]+\.[\w-]+|\b(?:gh[pousr]_|github_pat_|sk-)[\w-]{12,}|[^\s/?=&]+@[^\s/?=&]+\.[a-z]{2,}/i.test(
      text,
    )
  );
}

function publicURL(value) {
  if (
    typeof value !== 'string' ||
    !/^https?:\/\/[^/\s]/i.test(value) ||
    /[\\\u0000-\u001f]/.test(value)
  ) {
    throw new Error('Введите полный адрес, начиная с https:// или http://.');
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Проверьте адрес сайта.');
  }
  if (
    url.username ||
    url.password ||
    privateValue(value) ||
    [...url.searchParams].some(([key, val]) => privateValue(key + '=' + val))
  ) {
    throw new Error('Уберите из адреса логин, пароль, личные данные и коды доступа.');
  }
  return url;
}

function valid(data) {
  return (
    Number.isSafeInteger(data?.nextId) &&
    Array.isArray(data.links) &&
    Array.isArray(data.events) &&
    data.events.every((e) => typeof e === 'string') &&
    data.links.every(
      (item) =>
        Number.isSafeInteger(item?.id) &&
        item.id < data.nextId &&
        Number.isSafeInteger(item.clicks) &&
        item.clicks >= 0 &&
        typeof item.name === 'string' &&
        (item.url === undefined || publicURL(item.url)),
    )
  );
}

function cleanURL(url) {
  for (const key of [...url.searchParams.keys()]) {
    if (reserved.includes(key.toLowerCase())) url.searchParams.delete(key);
  }
  return url;
}

export function startLinks(root, { store, el, button, saveJSON, say }) {
  const db = store('linkscope', initial, valid);
  const state = db.read();
  let active;
  root.innerHTML = `
    <div class="ls-layout">
      <form class="stack panel ls-builder" autocomplete="off" novalidate>
        <div class="spread">
          <h2 id="ls-title">Новая ссылка</h2>
          <button type="button" class="ls-quiet" id="ls-reset">Очистить</button>
        </div>
        <label>Адрес страницы
          <input type="url" name="url" spellcheck="false" maxlength="2048" placeholder="https://…" required value="https://qqbiker123.github.io/ar-developer/">
          <small>Указывайте только публичный адрес без личных данных.</small>
        </label>
        <label>Кампания · campaign
          <input name="name" required maxlength="65" value="portfolio" placeholder="Например, каталог">
        </label>
        <div class="ls-pair">
          <label>Источник · source<input name="source" required maxlength="80" list="ls-sources" value="telegram" placeholder="telegram"></label>
          <label>Канал · medium<input name="medium" required maxlength="80" list="ls-medium" value="social" placeholder="social"></label>
        </div>
        <datalist id="ls-sources"><option value="telegram"><option value="vk"><option value="max"><option value="yandex"><option value="newsletter"></datalist>
        <datalist id="ls-medium"><option value="social"><option value="email"><option value="cpc"><option value="referral"></datalist>
        <details>
          <summary>Дополнительные метки</summary>
          <div class="ls-pair">
            <label>Вариант · content<input name="content" maxlength="100" placeholder="banner"></label>
            <label>Запрос · term<input name="term" maxlength="100" placeholder="сайт"></label>
          </div>
        </details>
        <div class="ls-result">
          <label>Итоговый адрес<textarea id="ls-url" rows="3" readonly spellcheck="false"></textarea></label>
          <p id="ls-error" class="bad" role="alert"></p>
        </div>
        <div class="tools">
          <button type="submit" class="primary" id="ls-submit">Добавить ссылку</button>
          <button type="button" id="ls-copy">Копировать</button>
        </div>
        <p id="ls-message" role="status"></p>
      </form>
      <section class="ls-report" aria-labelledby="ls-heading">
        <div class="spread">
          <h2 id="ls-heading">Кампании</h2>
          <button type="button" id="ls-json">Скачать JSON</button>
        </div>
        <div class="ls-overview">
          <span>Ссылок <strong id="total"></strong></span>
          <span>Переходов <strong id="clicks"></strong></span>
        </div>
        <p class="muted">Учитываются только тестовые нажатия в этом браузере. Внешние сайты не открываются.</p>
        <ul id="ls-list"></ul>
        <h3>Последние события</h3>
        <ol id="link-log"></ol>
      </section>
    </div>
    <details class="ls-archive">
      <summary>Как изменился интерфейс</summary>
      <p>Вместо профиля в боковой панели теперь видны конструктор и статистика. В одной форме можно задать метки, проверить адрес и скопировать ссылку. На телефоне отчёт располагается под конструктором.</p>
      <a href="../assets/linkscope.jpg">Посмотреть прежнюю версию</a>
    </details>`;

  const get = (selector) => root.querySelector(selector);
  const form = get('form');
  const controls = form.elements;
  const result = get('#ls-url');
  const error = get('#ls-error');
  const note = get('#ls-message');
  const list = get('#ls-list');
  const submit = get('#ls-submit');
  const copy = get('#ls-copy');
  function preview() {
    note.textContent = '';
    error.textContent = '';
    result.value = '';
    copy.disabled = true;
    form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
    let input = controls.url;
    try {
      const url = cleanURL(publicURL(input.value.trim()));
      for (const [field, key] of Object.entries(fields)) {
        input = controls[field];
        const value = input.value.trim();
        if (input.required && !value) throw new Error('Заполните кампанию, источник и канал.');
        if (privateValue(value))
          throw new Error('Для меток используйте публичные названия без личных данных.');
        if (value) url.searchParams.append(key, value);
      }
      publicURL(url.href);
      result.value = url.href;
      copy.disabled = false;
      return url.href;
    } catch (e) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = e.message;
      return '';
    }
  }

  async function copyAddress(url, source) {
    try {
      await navigator.clipboard.writeText(url);
      if (source) {
        source.textContent = 'Скопировано';
        setTimeout(() => {
          source.textContent = 'Копировать';
        }, 1800);
        say('Ссылка скопирована.');
      } else note.textContent = 'Ссылка скопирована.';
    } catch {
      const field = source ? source.closest('li').querySelector('textarea') : result;
      field.hidden = false;
      field.focus();
      field.select();
      if (source) say('Адрес выделен. Скопируйте его вручную.');
      else note.textContent = 'Адрес выделен. Скопируйте его вручную.';
    }
  }

  function edit(item) {
    active = item;
    const url = item?.url ? publicURL(item.url) : null;
    get('#ls-title').textContent = item ? 'Правка ссылки' : 'Новая ссылка';
    get('#ls-reset').textContent = item ? 'Отменить' : 'Очистить';
    submit.textContent = item ? 'Сохранить' : 'Добавить ссылку';
    for (const [field, key] of Object.entries(fields)) {
      controls[field].value = field === 'name' ? item?.name || '' : url?.searchParams.get(key) || '';
    }
    controls.url.value = url ? cleanURL(url).href : '';
    form.querySelector('details').open = Boolean(controls.content.value || controls.term.value);
    preview();
    if (!url) {
      error.textContent = '';
      controls.url.removeAttribute('aria-invalid');
    }
    controls.url.focus();
  }

  function logClick(item) {
    item.clicks++;
    state.events.unshift(`${new Date().toLocaleTimeString('ru-RU')} · ${item.name}`);
    state.events.length = Math.min(8, state.events.length);
    render();
    get(`[data-visit="${item.id}"]`).focus({ preventScroll: true });
    if (db.write(state)) say(`Тестовый переход записан. Всего у «${item.name}» теперь ${item.clicks}.`);
  }

  function render() {
    const total = state.links.reduce((sum, item) => sum + item.clicks, 0);
    get('#total').textContent = state.links.length;
    get('#clicks').textContent = total;
    list.replaceChildren();
    for (const item of state.links) {
      const row = el('li');
      const name = el('div', null, 'spread');
      const part = total ? (item.clicks / total) * 100 : 0;
      const count = el('span', `${item.clicks} · ${Math.round(part)}%`, 'numeric');
      count.setAttribute('aria-label', `Переходов ${item.clicks}, доля ${Math.round(part)}%`);
      name.append(el('strong', item.name), count);
      const bar = el('div', null, 'ls-bar');
      const ink = el('span');
      ink.style.width = part + '%';
      bar.append(ink);
      const tags = item.url ? publicURL(item.url).searchParams : null;
      const label = tags
        ? [tags.get('utm_source'), tags.get('utm_medium')].join(' / ')
        : item.sample || item.id <= 2
          ? 'Пример'
          : 'Без меток';
      row.append(name, el('small', `${label} · demo-${item.id}`), bar);
      const actions = el('div', null, 'tools');
      const test = button('Тестовый переход', () => logClick(item));
      test.dataset.visit = item.id;
      const change = button(item.url ? 'Изменить' : 'Задать адрес', () => edit(item), 'ls-quiet');
      actions.append(test);
      if (item.url) {
        const address = el('textarea');
        address.value = item.url;
        address.readOnly = true;
        address.hidden = true;
        address.setAttribute('aria-label', 'Адрес кампании ' + item.name);
        row.append(address);
        const duplicate = button('Копировать', () => copyAddress(item.url, duplicate), 'ls-quiet');
        actions.append(duplicate);
      }
      const remove = button(
        'Удалить',
        () => {
          actions.hidden = true;
          const line = el('div', null, 'tools');
          const cancel = button('Оставить', () => {
            line.remove();
            actions.hidden = false;
            remove.focus();
          });
          line.append(
            el('span', 'Удалить ссылку и её счётчик?'),
            cancel,
            button(
              'Удалить',
              () => {
                state.links.splice(state.links.indexOf(item), 1);
                if (item === active) edit();
                render();
                get('#ls-json').focus();
                if (db.write(state)) say('Ссылка удалена. Записи в журнале сохранены.');
              },
              'bad',
            ),
          );
          row.append(line);
          cancel.focus();
        },
        'ls-quiet',
      );
      actions.append(change, remove);
      for (const control of actions.children)
        control.setAttribute('aria-label', control.textContent + ' — ' + item.name);
      row.append(actions);
      list.append(row);
    }
    if (!state.links.length) list.append(el('li', 'Добавьте первую ссылку в конструкторе.', 'muted'));
    get('#link-log').replaceChildren(
      ...(state.events.length
        ? state.events
        : ['Нажмите «Тестовый переход», чтобы увидеть запись.']
      ).map((entry) => el('li', entry)),
    );
  }

  form.addEventListener('input', preview);
  get('#ls-reset').onclick = () => edit();
  copy.onclick = () => {
    const url = preview();
    if (url) copyAddress(url);
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const url = preview();
    if (!url) {
      const field = form.querySelector('[aria-invalid]');
      if (field.closest('details')) field.closest('details').open = true;
      field.focus();
      return;
    }
    const duplicate = state.links.find((item) => item.url === url && item !== active);
    if (duplicate) {
      note.textContent = 'Такая ссылка уже есть в списке.';
      return;
    }
    const saved = active ?? { id: state.nextId++, clicks: 0 };
    saved.name = controls.name.value.trim();
    saved.url = url;
    if (!active) state.links.unshift(saved);
    const message = active ? 'Ссылка обновлена.' : 'Ссылка добавлена.';
    active = undefined;
    get('#ls-title').textContent = 'Новая ссылка';
    get('#ls-reset').textContent = 'Очистить';
    submit.textContent = 'Добавить ссылку';
    render();
    note.textContent = db.write(state) ? message : 'Изменения доступны только в этом окне.';
    get(`[data-visit="${saved.id}"]`).focus();
  };
  get('#ls-json').onclick = () =>
    saveJSON('linkscope', { mode: 'demo', links: state.links, events: state.events });
  preview();
  render();
}
