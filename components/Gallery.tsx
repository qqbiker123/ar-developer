import Modal from './Modal';
import Viewer, { Pager } from './Viewer';
import { useReorder } from '../lib/useReorder';
import { useEffect, useRef, useState } from 'react';
import { caseUrl, asset, Group, Lang, Project, projects } from '../lib/data';
import Icon from './Icon';

type Filter = 'all' | Group;
const storageKey = 'ar.saved.v1';
const picture = (file: string) => asset('/work/' + file);

export default function Gallery({
  lang,
  skill,
  onSkill,
}: {
  lang: Lang;
  skill: string;
  onSkill: (value: string) => void;
}) {
  const ru = lang === 'ru';
  const filters: Record<Filter, string> = {
    all: ru ? 'Все' : 'All',
    web: ru ? 'Веб' : 'Web',
    learn: ru ? 'Обучение' : 'Education',
    mac: 'macOS',
  };
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [selected, setSelected] = useState<Project | null>(null);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(data)) setSaved(projects.filter((p) => data.includes(p.id)).map((p) => p.id));
    } catch {
      setTemporary(true);
    }
  }, []);
  const [loaded, setLoaded] = useState(false);
  const restoring = useRef(false);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('project');
    const chosen = projects.find((item) => item.id === id);
    if (chosen) {
      setSelected(chosen);
      history.replaceState(null, '', location.pathname + '#projects');
    } else {
      try {
        const previous = JSON.parse(sessionStorage.getItem('ar.gallery') || '{}');
        if (typeof previous.query === 'string') setQuery(previous.query);
        if (Object.hasOwn(filters, previous.filter)) setFilter(previous.filter);
        if (previous.onlySaved === true) setOnlySaved(true);
        if (previous.skill && typeof previous.skill === 'string') {
          restoring.current = true;
          onSkill(previous.skill);
        }
      } catch {}
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        sessionStorage.setItem('ar.gallery', JSON.stringify({ query, filter, onlySaved, skill }));
      } catch {}
  }, [loaded, query, filter, onlySaved, skill]);
  useEffect(() => {
    if (restoring.current) {
      restoring.current = false;
      return;
    }
    if (skill) {
      setQuery('');
      setFilter('all');
      setOnlySaved(false);
    }
  }, [skill]);
  function save(id: string) {
    const items = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
    setSaved(items);
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      setTemporary(true);
    }
  }
  function reset() {
    onSkill('');
    setOnlySaved(false);
    setFilter('all');
    setQuery('');
  }
  const visible = projects.filter((p) => {
    const text = [
      p.title.ru,
      p.title.en,
      p.kind.ru,
      p.kind.en,
      p.purpose.ru,
      p.purpose.en,
      p.contribution.ru,
      p.contribution.en,
      ...p.tech,
    ]
      .join(' ')
      .toLowerCase();
    return (
      (!skill || p.tech.includes(skill)) &&
      (filter === 'all' || p.groups.includes(filter)) &&
      (!onlySaved || saved.includes(p.id)) &&
      text.includes(query.trim().toLowerCase())
    );
  });
  const grid = useReorder(visible.map((p) => p.id).join(','));
  const bookmarks = ru ? 'Избранное' : 'Saved';
  return (
    <section tabIndex={-1} id="projects" aria-labelledby="gallery-title">
      <div className="gallery-head">
        <h2 id="gallery-title">
          {ru ? 'Проекты' : 'Projects'}
          <sup aria-live="polite">{visible.length}</sup>
        </h2>
        <div className="filter" role="group" aria-label={ru ? 'Категория' : 'Category'}>
          {(Object.keys(filters) as Filter[]).map((id) => (
            <button
              key={id}
              aria-pressed={id === filter}
              onClick={() => {
                onSkill('');
                setOnlySaved(false);
                setFilter(id);
              }}
            >
              {filters[id]}
            </button>
          ))}
        </div>
        <div className="find">
          <label>
            <Icon name="search" size={19} />
            <input
              type="search"
              placeholder={ru ? 'Поиск' : 'Search'}
              aria-label={ru ? 'Поиск по проектам' : 'Search projects'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <button
            className="round saved"
            title={bookmarks}
            aria-label={bookmarks + ' (' + saved.length + ')'}
            aria-pressed={onlySaved}
            onClick={() => {
              onSkill('');
              setQuery('');
              setFilter('all');
              setOnlySaved(!onlySaved);
            }}
          >
            <Icon name="bookmark" filled={onlySaved} />
            {saved.length > 0 && <span>{saved.length}</span>}
          </button>
        </div>
      </div>
      {(skill || query || filter !== 'all' || onlySaved) && (
        <div className="criteria">
          <span>
            {[
              onlySaved ? bookmarks : '',
              skill,
              filter === 'all' ? '' : filters[filter],
              query ? '«' + query + '»' : '',
            ]
              .filter(Boolean)
              .join(' / ')}
          </span>
          <button onClick={reset}>
            {ru ? 'Сбросить' : 'Clear all'}
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
      {temporary && (
        <p role="status">
          {ru
            ? 'Избранное доступно до обновления страницы.'
            : 'Saved items are available until you refresh.'}
        </p>
      )}
      {visible.length === 0 && (
        <div className="empty">
          <h3>
            {onlySaved && !saved.length
              ? ru
                ? 'В избранном пока нет проектов'
                : 'No saved projects yet'
              : ru
                ? 'Совпадений нет'
                : 'No projects found'}
          </h3>
          <p>
            {onlySaved && !saved.length
              ? ru
                ? 'Выберите закладку на карточке проекта, чтобы сохранить его здесь.'
                : 'Use the bookmark button on a project to save it.'
              : ru
                ? 'Попробуйте название проекта или технологию, например Swift.'
                : 'Try another search or clear the filters.'}
          </p>
          <button className="btn" onClick={reset}>
            {ru ? 'Показать все проекты' : 'Show all projects'}
          </button>
        </div>
      )}
      <div ref={grid} className="works">
        {visible.map((p) => (
          <Card
            key={p.id}
            project={p}
            lang={lang}
            saved={saved.includes(p.id)}
            onSave={() => save(p.id)}
            onOpen={() => setSelected(p)}
          />
        ))}
      </div>
      {selected && <Details project={selected} lang={lang} onClose={() => setSelected(null)} />}
    </section>
  );
}

type Props = { project: Project; lang: Lang };
function Card({
  project: p,
  lang,
  saved,
  onSave,
  onOpen,
}: Props & { saved: boolean; onSave: () => void; onOpen: () => void }) {
  const ru = lang === 'ru';
  const featured = p.id === 'dominica';
  const action = saved
    ? ru
      ? 'Убрать из избранного'
      : 'Remove from saved'
    : ru
      ? 'В избранное'
      : 'Save';
  return (
    <article id={'work-' + p.id} className={featured ? 'work feature' : 'work'}>
      <div className="visual">
        <img
          loading={featured ? 'eager' : 'lazy'}
          src={picture(p.pictures[0])}
          alt=""
          width="960"
          height="540"
        />
        {featured && (
          <img className="phone" src={picture(p.pictures[1])} alt="" width="390" height="844" />
        )}
      </div>
      <div className="caption">
        <p className="kind">{p.kind[lang]}</p>
        <h3>
          {featured ? (
            <a href={caseUrl(lang)}>
              {p.title[lang]}
              <Icon name="arrow" size={27} />
            </a>
          ) : (
            <button onClick={onOpen}>
              {p.title[lang]}
              <Icon name="arrow" size={21} />
            </button>
          )}
        </h3>
        {featured && (
          <>
            <p className="description">{p.purpose[lang]}</p>
            <a className="site-link" href={caseUrl(lang)}>
              {ru ? 'Смотреть кейс' : 'View case study'}
              <Icon name="arrow" size={16} />
            </a>
          </>
        )}
      </div>
      <button
        className="round pin"
        aria-pressed={saved}
        onClick={onSave}
        title={action}
        aria-label={action + ' — ' + p.title[lang]}
      >
        <Icon name="bookmark" filled={saved} size={19} />
      </button>
    </article>
  );
}

function Details({ project: p, lang, onClose }: Props & { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const ru = lang === 'ru';
  const total = p.pictures.length;
  const expand = ru ? 'На весь экран' : 'Full screen';
  function step(delta: number) {
    setIndex((i) => (i + delta + total) % total);
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (expanded) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [expanded]);
  return (
    <>
      <Modal kind="case" title={p.title[lang]} lang={lang} onClose={onClose}>
        <button
          className="slides"
          onClick={() => setExpanded(true)}
          aria-label={expand}
          onTouchStart={(e) => {
            start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0];
            const dx = t.clientX - start.current.x;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(t.clientY - start.current.y) * 1.5)
              step(dx < 0 ? 1 : -1);
          }}
        >
          <img src={picture(p.pictures[index])} alt={p.title[lang] + ' ' + (index + 1)} />
        </button>
        <div className="slide-controls">
          <button className="back" onClick={() => setExpanded(true)}>
            <Icon name="expand" size={18} />
            {expand}
          </button>
          {total > 1 && <Pager lang={lang} index={index} count={total} step={step} />}
        </div>
        <div className="case-text">
          <p>{p.purpose[lang]}</p>
          <h3>{ru ? 'Мой вклад' : 'My contribution'}</h3>
          <p>{p.contribution[lang]}</p>
          <h3>{ru ? 'Технологии' : 'Technology'}</h3>
          <p>{p.tech.join(', ')}</p>
          <a className="btn primary" href={p.url} rel="noreferrer">
            {p.action[lang]}
            <Icon name="arrow" size={17} />
          </a>
        </div>
      </Modal>
      {expanded && (
        <Viewer
          lang={lang}
          files={p.pictures}
          title={p.title[lang]}
          start={index}
          onClose={() => setExpanded(false)}
        />
      )}
    </>
  );
}
