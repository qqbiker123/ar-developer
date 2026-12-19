import Modal from './Modal';
import ProjectFiles, { MacDownload, MacInstructions } from './ProjectFiles';
import ProjectLink from './ProjectLink';
import Viewer, { Pager } from './Viewer';
import { useReorder } from '../lib/useReorder';
import { useEffect, useRef, useState } from 'react';
import type { Category, useGallery } from '../lib/useGallery';
import { caseUrl, asset, Lang, Project, projects, sourceUrl } from '../lib/data';
import Icon from './Icon';

const picture = (file: string) => asset('/work/' + file);
const normalize = (text: string) => text.toLowerCase().replaceAll('ё', 'е');
const searchIndex = projects.map((p) =>
  normalize(
    [
      p.title.ru,
      p.title.en,
      p.kind.ru,
      p.kind.en,
      p.purpose.ru,
      p.purpose.en,
      p.contribution.ru,
      p.contribution.en,
      ...p.tech,
    ].join(' '),
  ),
);

type GalleryProps = { lang: Lang; gallery: ReturnType<typeof useGallery> };
export default function Gallery({ lang, gallery }: GalleryProps) {
  const { query, filter, skill, onlySaved, compact, saved, temporary } = gallery;
  const ru = lang === 'ru';
  const filters: Record<Category, string> = {
    all: ru ? 'Все' : 'All',
    tools: ru ? 'Утилиты' : 'Tools',
    web: ru ? 'Веб' : 'Web',
    learn: ru ? 'Обучение' : 'Education',
    mac: 'macOS',
  };
  const [selected, setSelected] = useState<Project | null>(null);
  const savedButton = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('project');
    const chosen = projects.find((item) => item.id === id);
    if (chosen) {
      setSelected(chosen);
      const url = new URL(location.href);
      url.searchParams.delete('project');
      url.hash = 'projects';
      history.replaceState(history.state, '', url.href);
    }
  }, []);

  function reset() {
    gallery.reset();
    search.current?.focus({ preventScroll: true });
  }
  function toggleBookmark(id: string, index: number) {
    if (onlySaved) {
      const pins = grid.current?.querySelectorAll<HTMLButtonElement>('.pin');
      (pins?.[index + 1] ?? pins?.[index - 1] ?? savedButton.current)?.focus();
    }
    gallery.save(id);
  }

  const terms = normalize(query.trim()).split(/\s+/);
  const visible = projects.filter(
    (p, index) =>
      (!skill || p.tech.includes(skill)) &&
      (filter === 'all' || p.groups.includes(filter)) &&
      (!onlySaved || saved.includes(p.id)) &&
      terms.every((term) => searchIndex[index].includes(term)),
  );
  const grid = useReorder([compact, ...visible.map((p) => p.id)].join(','));
  const viewLabel = compact
    ? ru
      ? 'Показать карточки'
      : 'Show grid'
    : ru
      ? 'Показать списком'
      : 'Show list';
  const bookmarks = ru ? 'Избранное' : 'Saved';
  return (
    <section tabIndex={-1} id="projects" aria-labelledby="gallery-title">
      <div className="gallery-head">
        <h2 id="gallery-title">
          {ru ? 'Проекты' : 'Projects'}
          <sup aria-live="polite" aria-atomic="true">
            {visible.length}
          </sup>
        </h2>
        <div className="filter" role="group" aria-label={ru ? 'Категория' : 'Category'}>
          {(Object.keys(filters) as Category[]).map((id) => (
            <button
              key={id}
              aria-pressed={!onlySaved && !skill && id === filter}
              onClick={() => gallery.setFilter(id)}
            >
              {filters[id]}
            </button>
          ))}
        </div>
        <div className="find">
          <label>
            <Icon name="search" size={19} />
            <input
              ref={search}
              type="search"
              enterKeyHint="search"
              placeholder={ru ? 'Поиск' : 'Search'}
              aria-label={ru ? 'Поиск по проектам' : 'Search projects'}
              value={query}
              onChange={(e) => gallery.setQuery(e.target.value)}
            />
          </label>
          <button
            className="round display-mode"
            title={viewLabel}
            aria-label={viewLabel}
            onClick={() => gallery.setCompact(!compact)}
          >
            <Icon name={compact ? 'grid' : 'list'} size={19} />
          </button>
          <button
            ref={savedButton}
            className="round saved"
            title={bookmarks}
            aria-label={bookmarks + ' (' + saved.length + ')'}
            aria-pressed={onlySaved}
            onClick={gallery.toggleSaved}
          >
            <Icon name="bookmark" filled={onlySaved} />
            {saved.length > 0 && <span>{saved.length}</span>}
          </button>
        </div>
      </div>
      {(skill || query || onlySaved) && (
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
      <div ref={grid} className="works" data-view={compact ? 'list' : 'grid'}>
        {visible.map((p, index) => (
          <Card
            key={p.id}
            project={p}
            lang={lang}
            compact={compact}
            saved={saved.includes(p.id)}
            onSave={() => toggleBookmark(p.id, index)}
            onOpen={() => setSelected(p)}
          />
        ))}
      </div>
      <div className="collection" id="downloads">
        <a
          className="back"
          href={asset('/downloads/web-projects.zip')}
          download="web-projects.zip"
        >
          <Icon name="download" size={18} />
          {ru ? 'Скачать все 14 веб-проектов в ZIP' : 'Download all 14 web projects (ZIP)'}
        </a>
        <a className="back" href={sourceUrl + '#readme'} rel="noreferrer">
          <Icon name="github" size={18} />
          {ru ? 'Исходники на GitHub' : 'Source on GitHub'}
        </a>
      </div>
      {selected && (
        <Details
          project={selected}
          lang={lang}
          onClose={() => {
            setSelected(null);
            if (document.activeElement !== document.body) return;
            const trigger = grid.current?.querySelector<HTMLButtonElement>(
              '#work-' + selected.id + ' h3 button',
            );
            (trigger ?? savedButton.current)?.focus();
          }}
        />
      )}
    </section>
  );
}

type Props = { project: Project; lang: Lang };

// Each local demonstration has a fixed return path, with no arbitrary redirect URL.
function demoUrl(p: Project, lang: Lang) {
  return lang === 'ru' ? p.url : p.url + (p.url.includes('?') ? '&' : '?') + 'from=en';
}
function Card({
  project: p,
  lang,
  compact,
  saved,
  onSave,
  onOpen,
}: Props & { compact: boolean; saved: boolean; onSave: () => void; onOpen: () => void }) {
  const ru = lang === 'ru';
  const featured = p.id === 'dominica';
  const demoText = p.macApp ? (ru ? 'Веб-демо' : 'Demo (RU)') : p.action[lang] + (ru ? '' : ' (RU)');
  const action = saved
    ? ru
      ? 'Убрать из избранного'
      : 'Remove from saved'
    : ru
      ? 'В избранное'
      : 'Save';
  return (
    <article id={'work-' + p.id} className={featured && !compact ? 'work feature' : 'work'}>
      <div className="visual">
        <img
          loading={featured ? 'eager' : 'lazy'}
          src={picture(p.pictures[0])}
          alt=""
          width="960"
          height="540"
        />
        {featured && !compact && (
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
            <button onClick={onOpen} aria-haspopup="dialog">
              {p.title[lang]}
              <Icon name="arrow" size={21} />
            </button>
          )}
        </h3>
        {!featured && !compact && (
          <div className="card-actions">
            <a
              className="launch"
              href={demoUrl(p, lang)}
              aria-label={demoText + ' — ' + p.title[lang]}
            >
              {demoText}
              <Icon name="next" size={15} />
            </a>
            <ProjectFiles project={p} lang={lang} brief />
          </div>
        )}
        {p.macApp && !compact && (
          <p id={'requirements-' + p.id} className="mac-requirements">
            macOS 14+ · {ru ? 'Без подписи Developer ID' : 'No Developer ID signature'}
          </p>
        )}
        {compact && <p className="work-tech">{p.tech.join(' · ')}</p>}
        {featured && !compact && (
          <>
            <p className="description">{p.purpose[lang]}</p>
            <a className="site-link" href={caseUrl(lang)}>
              {ru ? 'Смотреть кейс' : 'View case study'}
              <Icon name="next" size={16} />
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
  // The card already showed the cover. Start with the actual interface.
  const pictures = [...p.pictures.slice(1), p.pictures[0]];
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
      if (expanded || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement)
        return;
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
          <img src={picture(pictures[index])} alt={p.title[lang] + ' ' + (index + 1)} />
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
          <div className="project-actions">
            {p.macApp && <MacDownload project={p} lang={lang} />}
            <a className={p.macApp ? 'back' : 'btn primary'} href={demoUrl(p, lang)}>
              {p.action[lang]}
              {!ru && ' (RU)'}
              <Icon name="arrow" size={17} />
            </a>
            <ProjectLink lang={lang} id={p.id} />
          </div>
          {p.macApp && <MacInstructions project={p} lang={lang} />}
          <ProjectFiles project={p} lang={lang} />
        </div>
      </Modal>
      {expanded && (
        <Viewer
          lang={lang}
          files={pictures}
          title={p.title[lang]}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setExpanded(false)}
        />
      )}
    </>
  );
}
