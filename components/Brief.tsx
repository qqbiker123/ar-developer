import { useState, useRef, useEffect } from 'react';
import { contacts, Lang } from '../lib/data';
import Modal from './Modal';
import Icon from './Icon';

const features = [
  ['Каталог', 'Обратная связь', 'Поиск', 'Онлайн-запись', 'Две языковые версии'],
  ['Личный кабинет', 'Поиск', 'Отчёты', 'Уведомления', 'Интеграция с CRM'],
  ['Работа офлайн', 'Импорт файлов', 'Экспорт PDF', 'Горячие клавиши', 'Синхронизация'],
  ['Ответы на вопросы', 'Разбор заявок', 'Передача оператору', 'Сводки', 'Интеграция с CRM'],
  ['Обмен данными', 'Обновление интерфейса', 'Мобильная версия', 'Ускорение загрузки'],
];
const featuresEn = [
  ['Catalogue', 'Contact form', 'Search', 'Booking', 'Two languages'],
  ['User accounts', 'Search', 'Reports', 'Notifications', 'CRM integration'],
  ['Offline access', 'File import', 'PDF export', 'Keyboard shortcuts', 'Sync'],
  ['FAQ replies', 'Request sorting', 'Human handoff', 'Summaries', 'CRM integration'],
  ['Data exchange', 'Interface update', 'Mobile layout', 'Faster loading'],
];

export default function Brief({
  lang,
  names,
  initial,
  onClose,
}: {
  lang: Lang;
  names: string[];
  initial: number;
  onClose: () => void;
}) {
  const ru = lang === 'ru';
  const [type, setType] = useState(initial);
  const [options, setOptions] = useState<string[]>([]);
  const [goal, setGoal] = useState('');
  const [time, setTime] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [result, setResult] = useState('');
  const output = useRef<HTMLTextAreaElement>(null);
  const typeInput = useRef<HTMLSelectElement>(null);
  const editing = draft !== null;
  const previous = useRef<{ generated: string; edited: string } | null>(null);
  useEffect(() => {
    if (editing) output.current?.focus();
    else if (previous.current) typeInput.current?.focus();
  }, [editing]);
  function generate() {
    setResult('');
    const generated = [
      ru ? 'Здравствуйте! Хочу обсудить проект.' : 'Hello! I’d like to discuss a project.',
      (ru ? 'Направление — ' : 'Project type — ') + names[type] + '.',
      goal.trim(),
      options.length ? (ru ? 'Нужные функции — ' : 'Features — ') + options.join(', ') + '.' : '',
      time.trim()
        ? (ru ? 'Желаемый срок — ' : 'Target date — ') + time.trim()
        : ru
          ? 'Сроки готов обсудить.'
          : 'The deadline is flexible.',
      ru
        ? 'Подскажите, с чего начать и как оценить стоимость?'
        : 'What would you need to estimate the cost and get started?',
    ]
      .filter(Boolean)
      .join('\n');
    const edited = previous.current?.generated === generated ? previous.current.edited : generated;
    previous.current = { generated, edited };
    setDraft(edited);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft!);
      setResult(
        ru ? 'Текст скопирован. Вставьте его в чат.' : 'Copied. Paste the text into the chat.',
      );
    } catch {
      output.current?.select();
      setResult(
        ru
          ? 'Текст выделен. Выберите «Скопировать» на устройстве.'
          : 'Text selected. Use Copy on your device.',
      );
    }
  }
  return (
    <Modal
      lang={lang}
      kind="brief"
      title={ru ? 'Задание на проект' : 'Project brief'}
      onClose={onClose}
    >
      <div className="brief-body">
        {draft === null ? (
          <>
            <label>
              {ru ? 'Что нужно сделать?' : 'Project type'}
              <select
                ref={typeInput}
                value={type}
                onChange={(e) => {
                  setType(Number(e.target.value));
                  setOptions([]);
                }}
              >
                {names.map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {ru ? 'Для кого проект и какая у него цель?' : 'Audience and goal'}
              <textarea
                rows={3}
                value={goal}
                placeholder={
                  ru
                    ? 'Например, хочу принимать заявки на примерку со страницы магазина.'
                    : 'For example, visitors should be able to book a fitting.'
                }
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
            <fieldset>
              <legend>{ru ? 'Нужные функции' : 'Features'}</legend>
              {(ru ? features : featuresEn)[type].map((f) => (
                <label key={f}>
                  <input
                    type="checkbox"
                    checked={options.includes(f)}
                    onChange={(e) =>
                      setOptions(
                        e.target.checked ? [...options, f] : options.filter((item) => item !== f),
                      )
                    }
                  />
                  {f}
                </label>
              ))}
            </fieldset>
            <label>
              {ru ? 'Когда нужен результат?' : 'Target date'}
              <input
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder={ru ? 'Сроки обсудим' : 'Flexible'}
              />
            </label>
            <p className="muted">
              {ru
                ? 'Черновик останется в этом окне. Отправить его можно вручную.'
                : 'This draft stays in this window. You decide when to send it.'}
            </p>
            <button className="btn primary" onClick={generate}>
              {ru ? 'Составить текст' : 'Create brief'} <Icon name="next" size={16} />
            </button>
          </>
        ) : (
          <>
            <label>
              {ru ? 'Готовый текст можно отредактировать' : 'You can edit your brief'}
              <textarea
                rows={9}
                ref={output}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setResult('');
                }}
              />
            </label>
            <div className="brief-actions">
              <button className="btn primary" disabled={!draft.trim()} onClick={copy}>
                <Icon name="copy" size={17} />
                {ru ? 'Скопировать' : 'Copy brief'}
              </button>
              <a className="btn" target="_blank" rel="noreferrer" href={contacts.Telegram}>
                Telegram
                <Icon name="arrow" size={16} />
              </a>
            </div>
            <p role="status">
              {result ||
                (ru
                  ? 'Скопируйте текст и вставьте его в Telegram.'
                  : 'Copy the text and paste it into Telegram.')}
            </p>
            <button
              className="back"
              onClick={() => {
                if (previous.current) previous.current.edited = draft;
                setDraft(null);
              }}
            >
              <Icon name="back" size={17} />
              {ru ? 'Изменить параметры' : 'Change options'}
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
