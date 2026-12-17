import Header from './Header';
import Meta from './Meta';
import Brief from './Brief';
import { useState, useEffect } from 'react';
import { asset, contacts, Lang, role, author, sourceUrl, projectPath, projects } from '../lib/data';
import { useGallery } from '../lib/useGallery';
import Art from './Art';
import Gallery from './Gallery';
import Icon from './Icon';

const examples = ['dominica', 'flowcraft', 'leaf'].map((id) => projects.find((p) => p.id === id));
const services = {
  ru: [
    [
      'Сайты для бизнеса',
      'Разрабатываю сайты для магазинов и частных специалистов. Продумываю, как посетитель найдёт товар, выберет услугу и свяжется с вами.',
    ],
    [
      'Веб-приложения',
      'Создаю редакторы, панели мониторинга и обучающие платформы. Начинаю с одной задачи, которую пользователь должен пройти от начала до конца.',
    ],
    [
      'Приложения для Mac',
      'Разрабатываю приложения для чтения, обучения и работы с медиа. Учитываю привычные для macOS сочетания клавиш и поведение окон.',
    ],
    [
      'Боты и AI-автоматизация',
      'Помогаю разобрать входящие сообщения, выделить суть заявки и передать её сотруднику. Вместе определяем, где нужна проверка человеком.',
    ],
    [
      'Интеграции и доработки',
      'Разбираюсь в существующем проекте, соединяю сервисы и автоматизирую перенос данных.',
    ],
  ],
  en: [
    [
      'Business websites',
      'I build sites for shops and independent professionals, mapping out how visitors find a product, choose a service and get in touch.',
    ],
    [
      'Web applications',
      'I design editors, dashboards and learning platforms. I start with one task a user needs to complete from start to finish.',
    ],
    [
      'Mac apps',
      'I build tools for reading, learning and working with media, with familiar macOS shortcuts and window behaviour.',
    ],
    [
      'Bots and AI automation',
      'I help teams sort incoming messages, extract the request and route it to a colleague. We decide together where human review is needed.',
    ],
    [
      'Integrations and updates',
      'I work with existing code, connect services and automate data transfers.',
    ],
  ],
};

export default function Portfolio({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  const name = author(lang);
  const nav = {
    projects: ru ? 'Проекты' : 'Projects',
    about: ru ? 'Обо мне' : 'About',
    services: ru ? 'Услуги' : 'Services',
    contact: ru ? 'Контакты' : 'Contact',
  };
  const intro = ru
    ? 'Создаю сайты и приложения для Mac. Автоматизирую задачи с помощью AI.'
    : 'I build websites and Mac apps, and use AI to automate everyday work.';
  const [brief, setBrief] = useState<number | null>(null);
  const gallery = useGallery();
  useEffect(() => {
    if (new URLSearchParams(location.search).has('brief')) {
      setBrief(0);
      history.replaceState(history.state, '', location.pathname + location.hash);
    }
  }, []);
  const skills = [
    [ru ? 'Интерфейсы' : 'Interfaces', ['HTML', 'CSS', 'JavaScript', 'React', 'Canvas']],
    ['macOS', ['Swift', 'SwiftUI', 'AppKit', 'PDFKit', 'ScreenCaptureKit']],
    [ru ? 'Данные' : 'Data', ['SQL', 'JSON', 'localStorage']],
  ] as const;
  return (
    <>
      <Meta lang={lang} title={name + ' — ' + role} description={intro} />
      <Header lang={lang} onBrief={() => setBrief(0)} />
      {brief !== null && (
        <Brief
          lang={lang}
          initial={brief}
          names={services[lang].map((s) => s[0])}
          onClose={() => setBrief(null)}
        />
      )}
      <main className="wrap" id="main">
        <section className="hero" aria-labelledby="name">
          <div className="intro">
            <h1 id="name">{name}</h1>
            <p className="role" lang="en">
              {role}
            </p>
            <p className="summary">{intro}</p>
            <div className="hero-actions">
              <a className="btn primary" href="#projects">
                {ru ? 'Мои проекты' : 'My projects'}
                <Icon name="down" size={18} />
              </a>
              <a className="btn" href="#contact">
                {ru ? 'Связаться' : 'Get in touch'}
                <Icon name="arrow" size={18} />
              </a>
            </div>
          </div>
          <Art lang={lang} />
        </section>
        <Gallery lang={lang} gallery={gallery} />
        <section id="about" className="split">
          <div>
            <h2>{nav.about}</h2>
            {process.env.NEXT_PUBLIC_PORTRAIT === 'yes' && (
              <img className="portrait" src={asset('/portrait.jpg')} loading="lazy" alt={name} />
            )}
          </div>
          <div>
            <p className="bio">
              {ru
                ? 'Я Алексей, независимый разработчик. Мне интересно, как люди пользуются программами. В «Доминике» я продумывал путь от фотографии до примерки, а в PixelSync — как двоим рисовать на одном холсте.'
                : 'I’m Alexey, an independent developer interested in how people use software. For Dominica, I mapped the path from an outfit photo to a fitting. For PixelSync, I explored how two people can draw on the same canvas.'}
            </p>
            <h3>{ru ? 'Навыки и технологии' : 'Skills and technologies'}</h3>
            <p className="skill-guide">
              {ru
                ? 'Выберите технологию, чтобы посмотреть связанные работы.'
                : 'Select a technology to see related work.'}
            </p>
            <dl className="skills">
              {skills.map(([label, tech]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {tech.map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          gallery.selectSkill(t);
                          requestAnimationFrame(() => {
                            const section = document.querySelector<HTMLElement>('#projects');
                            section?.focus({ preventScroll: true });
                            section?.scrollIntoView();
                          });
                        }}
                      >
                        {t}
                        <Icon name="arrow" size={14} />
                      </button>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="muted stack">
              {ru
                ? 'Само портфолио собрано на Next.js и TypeScript. За 3D-графику отвечает WebGL.'
                : 'This portfolio uses Next.js, TypeScript and WebGL.'}
            </p>
          </div>
        </section>
        <section id="services" className="split">
          <div>
            <h2>{nav.services}</h2>
            <p className="muted">
              {ru ? 'Стоимость рассчитываю индивидуально.' : 'I quote each project individually.'}
            </p>
            <button className="btn" onClick={() => setBrief(0)}>
              {ru ? 'Составить ТЗ' : 'Build a brief'} <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="services">
            {services[lang].map(([title, desc], i) => (
              <details key={title}>
                <summary>
                  {title}
                  <Icon name="plus" size={24} />
                </summary>
                <p>{desc}</p>
                <div className="service-actions">
                  <button className="back" onClick={() => setBrief(i)}>
                    {ru ? 'Составить ТЗ' : 'Build a brief'}
                    <Icon name="next" size={16} />
                  </button>
                  {examples[i] && (
                    <a className="back" href={projectPath(lang, examples[i].id)}>
                      {ru ? 'Пример работы' : 'View project'} · {examples[i].title[lang]}
                      <Icon name="arrow" size={16} />
                    </a>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
        <section id="contact" className="split">
          <h2>{nav.contact}</h2>
          <div>
            <p className="bio">
              {ru
                ? 'Что хотите сделать? Напишите в Telegram, для кого проект и как он должен работать.'
                : 'What would you like to build? Tell me on Telegram who it’s for and what it needs to do.'}
            </p>
            <div className="channels">
              {Object.entries(contacts).map(([channel, url]) => (
                <a
                  key={url}
                  className={channel === 'Telegram' ? 'btn primary' : ''}
                  href={url}
                  rel="noreferrer"
                >
                  {channel}
                  <Icon name="arrow" size={17} />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <span>© {name}</span>
        <a href={sourceUrl} rel="noreferrer">
          <Icon name="github" size={17} />
          {ru ? 'Код портфолио' : 'Portfolio source'}
        </a>
        <a href="#top">
          {ru ? 'Наверх' : 'Back to top'}
          <Icon name="up" size={17} />
        </a>
      </footer>
    </>
  );
}
