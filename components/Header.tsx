import { useState, useEffect, useRef } from 'react';
import { asset, author, caseUrl, contacts, home, Lang, projects, projectPath } from '../lib/data';
import Icon from './Icon';
import Modal from './Modal';

export default function Header({
  lang,
  work = false,
  onBrief,
}: {
  lang: Lang;
  work?: boolean;
  onBrief?: () => void;
}) {
  const ru = lang === 'ru';
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [shortcut, setShortcut] = useState('⌘ K');
  const results = useRef<HTMLDivElement>(null);
  const nav = {
    projects: ru ? 'Проекты' : 'Projects',
    about: ru ? 'Обо мне' : 'About',
    services: ru ? 'Услуги' : 'Services',
    contact: ru ? 'Контакты' : 'Contact',
  };
  function palette() {
    setMenu(false);
    setQuery('');
    setIndex(0);
    setOpen(true);
  }
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('Ctrl K');
    function handle(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') {
        e.preventDefault();
        const current = document.querySelector<HTMLDialogElement>('dialog[open]');
        if (current) {
          if (current.classList.contains('palette')) current.close();
          return;
        }
        palette();
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  const themeName = ru
    ? dark
      ? 'Светлая тема'
      : 'Тёмная тема'
    : dark
      ? 'Light theme'
      : 'Dark theme';
  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem('ar.theme', next);
    } catch {}
  }
  const go = (url: string) => {
    window.location.href = url;
  };
  const page = work ? caseUrl : home;
  const toSection = (id: string) => (work ? home(lang) : '') + '#' + id;
  const commands = [
    ...Object.entries(nav).map(([id, name]) => ({
      name,
      action: () => go(toSection(id)),
      keywords: '',
    })),
    {
      name: ru ? 'Составить ТЗ' : 'Build a brief',
      action: () => (onBrief ? onBrief() : go(home(lang) + '?brief=1#services')),
      keywords: 'техническое задание',
    },
    { name: themeName, action: toggleTheme, keywords: 'theme тема' },
    {
      name: ru ? 'Switch to English' : 'Перейти на русский',
      action: () => go(page(ru ? 'en' : 'ru') + location.hash),
      keywords: 'language язык',
    },
    ...projects.map((p) => ({
      name: p.title[lang],
      keywords: [p.title.ru, p.title.en, p.kind[lang], ...p.tech].join(' '),
      action: () => go(projectPath(lang, p.id)),
    })),
    ...Object.entries(contacts).map(([name, url]) => ({
      name,
      keywords: '',
      action: () => go(url),
    })),
  ].filter((c) => (c.name + ' ' + c.keywords).toLowerCase().includes(query.trim().toLowerCase()));
  function choose(i: number) {
    const command = commands[i];
    if (!command) return;
    results.current?.closest('dialog')?.close();
    command.action();
  }
  const label = ru ? 'Быстрые команды' : 'Quick commands';
  return (
    <>
      <a className="skip" href="#main">
        {ru ? 'К содержанию' : 'Skip to content'}
      </a>
      <header
        id="top"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setMenu(false);
            document.getElementById('menu')?.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
      >
        <div className="wrap header-bar">
          <a
            className="brand"
            href={work ? home(lang) : '#top'}
            aria-label={author(lang)}
            onClick={() => setMenu(false)}
          >
            <img src={asset('/mark.svg')} width="51" height="31" alt="" />
          </a>
          <nav id="nav" data-open={menu} aria-label={ru ? 'Разделы' : 'Sections'}>
            {Object.entries(nav).map(([id, title]) => (
              <a key={id} href={toSection(id)} onClick={() => setMenu(false)}>
                {title}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button
              className="key-trigger"
              aria-label={label}
              title={label}
              aria-haspopup="dialog"
              aria-keyshortcuts="Meta+k Control+k"
              onClick={palette}
            >
              <Icon name="search" size={16} />
              <kbd>{shortcut}</kbd>
            </button>
            <div className="langs">
              {(['ru', 'en'] as const).map((l) => (
                <a
                  key={l}
                  hrefLang={l}
                  lang={l}
                  href={page(l)}
                  aria-current={l === lang ? 'page' : undefined}
                  onClick={(e) => {
                    e.currentTarget.hash = location.hash;
                  }}
                >
                  {l.toUpperCase()}
                </a>
              ))}
            </div>
            <button
              className="round"
              title={themeName}
              aria-label={themeName}
              onClick={toggleTheme}
            >
              <Icon name={dark ? 'sun' : 'moon'} size={21} />
            </button>
            <a
              className="round github"
              href={contacts.GitHub}
              aria-label="GitHub"
              title="GitHub"
              rel="noreferrer"
            >
              <Icon name="github" size={23} />
            </a>
            <button
              className="round"
              id="menu"
              aria-label={ru ? 'Меню' : 'Menu'}
              aria-controls="nav"
              aria-expanded={menu}
              onClick={() => {
                setMenu(!menu);
                if (!menu)
                  requestAnimationFrame(() =>
                    document.querySelector<HTMLAnchorElement>('#nav a')?.focus(),
                  );
              }}
            >
              <Icon name={menu ? 'close' : 'menu'} size={24} />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <Modal kind="palette" title={label} lang={lang} onClose={() => setOpen(false)}>
          <input
            type="search"
            autoComplete="off"
            data-focus
            role="combobox"
            aria-expanded="true"
            aria-controls="commands"
            aria-activedescendant={commands[index] ? 'command' + index : undefined}
            aria-label={label}
            placeholder={ru ? 'Проект, раздел или действие' : 'Project, section or action'}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
              if (results.current) results.current.scrollTop = 0;
            }}
            value={query}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                choose(index);
              }
              if (commands.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault();
                const i =
                  (index + (e.key === 'ArrowDown' ? 1 : -1) + commands.length) % commands.length;
                setIndex(i);
                results.current?.children[i]?.scrollIntoView({
                  block: 'nearest',
                  behavior: 'instant',
                });
              }
            }}
          />
          <div className="commands" role="listbox" id="commands" aria-label={label} ref={results}>
            {commands.map((c, i) => (
              <button
                tabIndex={-1}
                role="option"
                aria-selected={index === i}
                id={'command' + i}
                key={c.name}
                onClick={() => choose(i)}
              >
                {c.name}
                <Icon name="arrow" size={16} />
              </button>
            ))}
          </div>
          {!commands.length && (
            <p role="status">
              {ru
                ? 'Команд не найдено. Попробуйте название проекта.'
                : 'No commands found. Try a project name.'}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
