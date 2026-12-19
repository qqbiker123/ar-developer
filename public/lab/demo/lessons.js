const sql = [
  [
    'Внешний ключ',
    'В одном заказе бывает несколько товаров. В каком поле строки заказа хранится ссылка на сам заказ?',
    ['item_id', 'order_id', 'quantity'],
    1,
    'Ищите поле с номером заказа.',
    'Внешний ключ order_id указывает на первичный ключ orders.id.',
    'FOREIGN KEY (order_id)\n  REFERENCES orders(id)',
  ],
  [
    'Связь таблиц',
    'В таблице orders у каждой строки свой id. У нескольких товаров может быть один order_id. Какая связь получится от orders к order_items?',
    ['Один к одному', 'Многие ко многим', 'Один ко многим'],
    2,
    'Сколько позиций может быть в одном заказе?',
    'Заказ один, а строк с его номером может быть несколько.',
    'SELECT order_id, COUNT(*) AS positions\nFROM order_items\nGROUP BY order_id;',
  ],
  [
    'Соединение',
    'Какое условие JOIN соединит заказы o с их позициями i?',
    ['o.id = i.order_id', 'o.id = i.item_id', 'o.id = i.quantity'],
    0,
    'Сравните первичный и внешний ключи.',
    'Совпадение идентификатора заказа с внешним ключом находит его позиции.',
    'SELECT o.id, i.quantity\nFROM orders AS o\nJOIN order_items AS i\n  ON o.id = i.order_id;',
  ],
  [
    'Общая сумма',
    'Как получить сумму заказа, если цена одной единицы лежит в price, а число единиц в quantity?',
    ['COUNT(*)', 'SUM(price)', 'SUM(price * quantity)'],
    2,
    'Умножьте цену каждой строки на количество.',
    'Суммируем стоимость всех строк, группируя их по заказу.',
    'SELECT order_id, SUM(price * quantity) AS total\nFROM order_items\nGROUP BY order_id;',
  ],
  [
    'Пустой заказ',
    'Как оставить в выдаче все заказы, включая те, к которым ещё не добавили товары?',
    ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN'],
    0,
    'Сохраните строки из левой таблицы orders.',
    'LEFT JOIN сохраняет строки orders даже без совпадений. COUNT(i.item_id) пропустит NULL, если item_id — первичный ключ.',
    'SELECT o.id, COUNT(i.item_id) AS positions\nFROM orders AS o\nLEFT JOIN order_items AS i\n  ON o.id = i.order_id\nGROUP BY o.id;',
  ],
];
function train(root, api, lessons, key, visual) {
  const { store, el, button, say } = api;
  const db = store(key, 0, (n) => Number.isInteger(n) && n >= 0 && n <= lessons.length);
  let page = db.read();
  function draw(focus = false) {
    root.innerHTML = `<div class="split lesson">
      <div class="lesson-visual"></div>
      <div class="stack"><div class="spread"><h2 tabindex="-1"></h2><span class="muted"></span></div>
        <progress aria-label="Решено заданий"></progress>
        <p id="question"></p><div class="answers"></div>
        <div class="hint-box" role="status"></div><div class="tools"></div>
      </div></div>`;
    const $ = (s) => root.querySelector(s),
      heading = $('h2'),
      actions = $('.tools'),
      hint = $('.hint-box');
    $('progress').max = lessons.length;
    $('progress').value = page;
    $('.spread span').textContent = `Решено ${page} из ${lessons.length}`;
    visual($('.lesson-visual'), page);
    if (page === lessons.length) {
      heading.textContent = 'Практикум пройден';
      $('#question').textContent =
        key === 'math'
          ? 'Вы научились искать координаты и рассчитывать наклон прямой.'
          : 'Вы разобрали связи, объединение таблиц и подсчёт стоимости заказа.';
      actions.append(
        button(
          'Начать заново',
          () => {
            page = 0;
            db.write(page);
            draw(true);
          },
          'primary',
        ),
      );
    } else {
      const [title, question, options, right, tip, explanation, solution] = lessons[page];
      heading.textContent = title;
      $('#question').textContent = question;
      const help = button('Подсказка', () => {
        hint.textContent = tip;
      });
      actions.append(help);
      options.forEach((v, i) => {
        const choice = button(v, () => {
          if (i !== right) {
            hint.textContent = 'Попробуйте ещё раз. ' + tip;
            return;
          }
          page++;
          db.write(page);
          $('progress').value = page;
          $('.spread span').textContent = `Решено ${page} из ${lessons.length}`;
          for (const b of $('.answers').children) b.disabled = true;
          choice.classList.add('correct');
          hint.replaceChildren(el('strong', 'Верно. '), explanation, el('pre', solution));
          const next = button(
            page === lessons.length ? 'Итоги' : 'Следующее задание',
            () => draw(true),
            'primary',
          );
          actions.replaceChildren(next);
          next.focus({ preventScroll: true });
        });
        $('.answers').append(choice);
      });
    }
    if (focus) heading.focus();
  }
  draw();
}
export function startMysql(root, api) {
  train(root, api, sql, 'mysql', (container) => {
    container.innerHTML = `<div class="schema"><section><h3>orders</h3><div><b>id</b> <small>PK</small></div><div>created_at</div></section>
      <svg width="62" height="48" viewBox="0 0 62 48" preserveAspectRatio="none" role="img" aria-label="Связь таблиц"><path d="M0 5H30V43H62M52 43l9-5M52 43l9 5M8 0v10" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
      <section><h3>order_items</h3><div>item_id <small>PK</small></div><div>order_id</div><div>quantity</div><div>price</div></section>
    </div><p>Модель заказа · PK означает первичный ключ</p>`;
  });
}
const maths = [
  [
    'Координаты',
    'Какие координаты у точки A?',
    ['(1, 2)', '(2, 1)', '(1, 1)'],
    0,
    'Сначала смотрим на горизонтальную ось x, потом на вертикальную y.',
    'От начала координат идём на единицу вправо и на две вверх.',
    'x = 1, y = 2',
  ],
  [
    'Приращение',
    'На сколько единиц возрастает y при переходе от A к B?',
    ['На 2', 'На 1', 'На 3'],
    1,
    'Вычтите высоту точки A из высоты точки B.',
    'Высота A равна 2, а B равна 3.',
    'Δy = 3 − 2 = 1',
  ],
  [
    'Наклон прямой',
    'На отрезке AB значение x выросло на 2, а y на 1. Чему равен коэффициент наклона?',
    ['2', '1', '0,5'],
    2,
    'Разделите изменение y на изменение x.',
    'На каждый шаг по x прямая поднимается на половину единицы.',
    'k = Δy / Δx = 1 / 2 = 0,5',
  ],
  [
    'Уравнение',
    'Выберите уравнение прямой через A и B.',
    ['y = 2x', 'y = 0,5x + 1,5', 'y = 0,5x − 1'],
    1,
    'Подставьте координаты A в формулу y = kx + b.',
    'Из 2 вычитаем 0,5 и получаем 1,5. Проверим результат в точке B.',
    '0,5 × 3 + 1,5 = 3',
  ],
];
export function showMath(root, api) {
  train(root, api, maths, 'math', (container) => {
    container.innerHTML = `<svg width="100%" viewBox="0 0 400 308" role="img" aria-label="График. Точка A находится на одну клетку вправо и две вверх, B на три вправо и три вверх.">
    <g fill="none" stroke="#cbcfd4">${[1, 2, 3, 4, 5].map((i) => `<path d="M55 ${260 - i * 45}H366 M${55 + i * 60} 20V260"/>`).join('')}</g>
    <path d="M55 20V260H366" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M55 192.5L355 80" fill="none" stroke="#a64721" stroke-width="3"/>
    <g fill="#a64721"><circle cx="115" cy="170" r="6"/><circle cx="235" cy="125" r="6"/></g>
    <g fill="currentColor" font-size="15" text-anchor="middle">
    <text x="115" y="152">A</text><text x="235" y="106">B</text><text x="380" y="265">x</text><text x="53" y="16">y</text><text x="40" y="278">0</text>
    ${[1, 2, 3, 4, 5].map((i) => `<text x="${55 + i * 60}" y="282">${i}</text><text x="37" y="${265 - i * 45}">${i}</text>`).join('')}</g></svg>`;
  });
}
const reading = [
  [
    'Два экрана',
    'Когда я начинаю новый проект, первым делом открываю его на двух экранах. На большом дисплее помещается целая мастерская. На маленьком остаются только руки и предмет, который они держат.',
    'Если на телефоне я не могу понять, с чего начать, полезно вернуться к первому вопросу. Что человек хочет здесь сделать?',
  ],
  [
    'Один штрих',
    'В редакторе рисунков ответ кажется простым. Хочется провести линию. Но едва первая линия готова, возникает второй вопрос. Как её стереть?',
    'С этого момента кнопка отмены становится такой же важной, как кисть. Она даёт свободу пробовать.',
  ],
  [
    'Следующая страница',
    'С чтением происходит похожая вещь. Сначала хочется раскрыть книгу, затем ненадолго её отложить. И однажды вернуться ровно к той строке, где остановился.',
    'Иногда лучшая функция программы — маленькая закладка. Она бережёт наше внимание.',
  ],
];
export function showLeaf(root, { store, el, button }) {
  const valid = (s) =>
    s &&
    Number.isInteger(s.page) &&
    !!reading[s.page] &&
    Number.isInteger(s.size) &&
    s.size >= 16 &&
    s.size <= 28 &&
    Array.isArray(s.marks) &&
    s.marks.every((n) => Number.isInteger(n) && !!reading[n]);
  const db = store('leaf', { page: 0, size: 20, marks: [] }, valid),
    state = db.read();
  root.innerHTML = `<div class="reader"><aside class="stack"><h2>Заметки о дизайне</h2><p class="muted">Текст для демонстрации</p><nav aria-label="Главы"></nav><h3>Закладки</h3><div id="marks"></div></aside>
    <article><div class="spread"><div class="tools"><button id="smaller" aria-label="Уменьшить шрифт">А−</button><button id="larger" aria-label="Увеличить шрифт">А+</button></div><button id="mark">Закладка</button></div>
    <div id="passage" aria-live="polite"></div><div class="spread"><button id="prev">Назад</button><span id="folio"></span><button id="next">Дальше</button></div></article></div>`;
  const $ = (s) => root.querySelector(s);
  function open(page) {
    state.page = page;
    db.write(state);
    render();
  }
  for (const [i, [name]] of reading.entries()) $('nav').append(button(name, () => open(i)));
  function render() {
    const n = state.page,
      [title, ...pars] = reading[n];
    const passage = $('#passage');
    passage.style.fontSize = state.size + 'px';
    passage.replaceChildren(el('h2', title), ...pars.map((p) => el('p', p)));
    $('#mark').setAttribute('aria-pressed', String(state.marks.includes(n)));
    $('#mark').textContent = state.marks.includes(n) ? 'Убрать закладку' : 'Заложить страницу';
    [...$('nav').children].forEach((b, i) => b.setAttribute('aria-current', i === n ? 'page' : 'false'));
    $('#marks').replaceChildren(
      ...state.marks.map((i) =>
        button(reading[i][0], () => {
          open(i);
          $('#mark').focus();
        }),
      ),
    );
    if (!state.marks.length)
      $('#marks').append(el('p', 'Отметьте страницу, чтобы вернуться к ней.', 'muted'));
    $('#folio').textContent = `${n + 1} / ${reading.length}`;
    $('#prev').disabled = n === 0;
    $('#next').disabled = n === reading.length - 1;
    $('#smaller').disabled = state.size === 16;
    $('#larger').disabled = state.size === 28;
  }
  $('#prev').onclick = () => open(state.page - 1);
  $('#next').onclick = () => open(state.page + 1);
  $('#larger').onclick = () => {
    state.size += 2;
    open(state.page);
  };
  $('#smaller').onclick = () => {
    state.size -= 2;
    open(state.page);
  };
  $('#mark').onclick = () => {
    if (state.marks.includes(state.page)) state.marks = state.marks.filter((i) => i !== state.page);
    else state.marks.push(state.page);
    open(state.page);
  };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') $('#next').click();
    if (e.key === 'ArrowLeft') $('#prev').click();
  });
  render();
}
export function showNight(root, { el, button }) {
  const states = [
    ['Выберите экран на Mac', 'В приложении вы выбираете источник и запускаете показ в локальной сети.'],
    [
      'Откройте плеер на телефоне',
      'Оба устройства должны быть в одной сети. В приложении на этом шаге сканируют QR-код. Здесь можно имитировать запрос.',
    ],
    [
      'Разрешить просмотр?',
      'Подтвердите запрос на Mac. Изображение появится на телефоне только с вашего разрешения.',
    ],
    ['Просмотр разрешён', 'В симуляторе показан образец. Остановите показ, чтобы отключить телефон.'],
    ['Запрос отклонён', 'Экран остался доступен только на Mac. Можно повторить запрос.'],
  ];
  root.innerHTML = `<div class="split lesson"><div class="devices" aria-hidden="true"><div class="screen"></div><div class="mobile"></div></div><div class="stack">
    <div role="status" class="stack"><h2></h2><p></p></div><div class="tools"></div><small>Учебная модель. Доступ к экрану, камере и сети не запрашивается.</small></div></div>`;
  const $ = (s) => root.querySelector(s);
  let source = '';
  function draw(n) {
    $('h2').textContent = states[n][0];
    $('p').textContent = states[n][1];
    $('.screen').textContent = source || 'Mac';
    $('.mobile').textContent = n === 3 ? source : n === 2 ? 'Запрос' : n === 4 ? 'Отказ' : 'Телефон';
    $('.mobile').classList.toggle('paired', n === 3);
    const tools = $('.tools');
    tools.replaceChildren();
    function action(text, to, fn, primary = false) {
      tools.append(
        button(
          text,
          () => {
            fn?.();
            draw(to);
            tools.firstChild.focus();
          },
          primary ? 'primary' : '',
        ),
      );
    }
    if (n === 0) {
      action('Встроенный экран', 1, () => (source = 'Mac'), true);
      action('Внешний монитор', 1, () => (source = 'Монитор'));
    }
    if (n === 1 || n === 4) action('Запросить просмотр', 2, null, true);
    if (n === 2) {
      action('Разрешить', 3, null, true);
      action('Отклонить', 4);
    }
    if (n !== 0) action(n === 3 ? 'Остановить показ' : 'В начало', 0, () => (source = ''), n === 3);
  }
  draw(0);
}
