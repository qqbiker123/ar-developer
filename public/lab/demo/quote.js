const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
export function startQuote(root, { el, button, say, saveJSON }) {
  root.innerHTML = `<div class="quote-layout">
    <form class="stack" autocomplete="off">
      <div class="spread"><h2>Параметры</h2><button id="template" type="button">Заполнить пример</button></div>
      <label>Проект<input name="project" placeholder="Например, сайт магазина" required maxlength="110"></label>
      <div class="form-row"><label>Исполнитель<input name="by" maxlength="90" placeholder="Ваше имя"></label><label>Заказчик<input name="client" maxlength="90" placeholder="Компания"></label></div>
      <div class="stack items"></div>
      <button id="add-item" type="button">Добавить работу</button>
      <div class="form-row"><label>Скидка, %<input type="number" name="discount" min="0" max="100" step="0.01" value="0" required></label>
      <label>Валюта<select name="currency"><option>₽</option><option>₸</option><option>BYN</option><option>€</option><option>$</option></select></label></div>
      <label>Сроки и условия<textarea rows="3" maxlength="1200" name="terms" placeholder="Что входит в стоимость, когда будет готово"></textarea></label>
      <div class="tools"><button class="primary" type="submit">Печать / Сохранить PDF</button><button type="button" id="clear-quote">Очистить</button></div>
      <p class="muted">В окне печати выберите «Сохранить как PDF». Для чистого листа отключите колонтитулы.</p>
      <details><summary>Перенести работы на доску</summary>
        <p class="muted">Скачайте только названия работ, без цен и контактов. В <a id="open-board" target="_blank" rel="noopener" href="?project=plan">планировщике</a> выберите «Загрузить JSON».</p>
        <button type="button" id="tasks-file">Скачать задачи</button>
      </details>
    </form>
    <div class="paper-bed">
      <section class="paper" aria-label="Предпросмотр предложения">
        <div class="spread"><strong>Коммерческое предложение</strong><time></time></div>
        <h2></h2><p id="parties"></p>
        <table><thead><tr><th>Работа</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead><tbody></tbody></table>
        <p id="discount-line"></p>
        <div class="spread quote-total"><strong>Итого</strong><output aria-live="polite"></output></div><p id="conditions"></p>
      </section>
    </div></div>`;
  const $ = (s) => root.querySelector(s),
    form = $('form'),
    fields = form.elements,
    list = $('.items');
  $('time').textContent = new Date().toLocaleDateString('ru-RU');
  const money = (cents) => format.format(cents / 100) + ' ' + fields.currency.value;
  function refresh() {
    let total = 0;
    $('.paper h2').textContent = fields.project.value.trim() || 'Название проекта';
    $('#parties').textContent = [
      fields.by.value.trim() && 'От кого — ' + fields.by.value.trim(),
      fields.client.value.trim() && 'Для кого — ' + fields.client.value.trim(),
    ]
      .filter(Boolean)
      .join('\n');
    $('#conditions').textContent = fields.terms.value.trim();
    const rows = [...list.children].map((item, i) => {
      const [name, qty, price] = item.querySelectorAll('input');
      name.setCustomValidity(name.value && !name.value.trim() ? 'Введите название работы.' : '');
      const cents = price.validity.valid ? Math.round(+price.value * 100) : 0;
      const amount = qty.validity.valid ? +qty.value : 0;
      const tr = el('tr');
      for (const value of [
        name.value.trim() || 'Работа ' + (i + 1),
        amount,
        money(cents),
        money(amount * cents),
      ])
        tr.append(el('td', value));
      total += amount * cents;
      const remove = item.querySelector('button');
      remove.disabled = list.children.length === 1;
      remove.setAttribute('aria-label', 'Удалить работу ' + (i + 1));
      return tr;
    });
    fields.project.setCustomValidity(
      fields.project.value && !fields.project.value.trim() ? 'Введите название проекта.' : '',
    );
    $('tbody').replaceChildren(...rows);
    const discount = fields.discount.validity.valid
      ? Math.round((total * Number(fields.discount.value)) / 100)
      : 0;
    $('#discount-line').textContent = discount
      ? `Скидка ${fields.discount.value}% · −${money(discount)}`
      : '';
    $('output').textContent = money(total - discount);
    $('#add-item').disabled = rows.length >= 40;
    $('#template').hidden = !!(
      fields.project.value ||
      fields.client.value ||
      fields.by.value ||
      fields.terms.value ||
      rows.length > 1 ||
      list.querySelector('input').value ||
      list.querySelector('[name=price]').value ||
      fields.discount.value !== '0' ||
      list.querySelector('[name=qty]').value !== '1' ||
      fields.currency.selectedIndex
    );
  }
  function add(name = '', price = '', quantity = 1) {
    const row = el('div', null, 'quote-row');
    row.innerHTML = `<label>Работа<input required maxlength="100" placeholder="Услуга или этап"></label>
      <label>Кол-во<input name="qty" type="number" required min="1" max="9999" step="1"></label>
      <label>Цена<input name="price" type="number" required min="0" max="9999999" step="0.01" placeholder="0"></label>`;
    const inputs = row.querySelectorAll('input');
    [name, quantity, price].forEach((value, i) => (inputs[i].value = value));
    row.append(
      button('Удалить', () => {
        row.remove();
        refresh();
        $('#add-item').focus();
      }),
    );
    list.append(row);
    return inputs[0];
  }
  if (new URLSearchParams(location.search).get('from') === 'en') $('#open-board').href += '&from=en';
  $('#tasks-file').onclick = () => {
    const tasks = [...list.children].map((row) => ({
      name: row.querySelector('input').value.trim(),
      stage: 0,
      due: '',
    }));
    if (tasks.some((t) => !t.name)) {
      list.children[tasks.findIndex((t) => !t.name)].querySelector('input').focus();
      return say('Заполните названия всех работ.');
    }
    saveJSON('tasks', tasks);
    say('Список подготовлен. Откройте его на доске через «Загрузить JSON».');
  };
  function clear() {
    form.reset();
    list.replaceChildren();
    add();
    refresh();
  }
  $('#template').onclick = () => {
    fields.project.value = 'Пример · Запуск витрины';
    list.replaceChildren();
    add('Макет главной', 12000);
    add('Вёрстка страниц', 6500, 3);
    add('Проверка на телефоне', 3500);
    fields.terms.value = 'Учебный пример. Стоимость и сроки можно изменить.';
    refresh();
  };
  $('#clear-quote').onclick = () => {
    if (confirm('Очистить всё предложение?')) {
      clear();
      fields.project.focus();
    }
  };
  $('#add-item').onclick = () => {
    const input = add();
    refresh();
    input.focus();
  };
  form.oninput = refresh;
  form.onsubmit = (e) => {
    e.preventDefault();
    refresh();
    window.print();
  };
  clear();
}
