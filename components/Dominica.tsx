import { useState } from 'react';
import { asset, author, home, Lang, projects, sourceUrl } from '../lib/data';
import Header from './Header';
import Meta from './Meta';
import Icon from './Icon';
import ProjectLink from './ProjectLink';
import Viewer, { Pager } from './Viewer';

export default function Dominica({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  const site = projects.find((p) => p.id === 'dominica')!;
  const [mobile, setMobile] = useState(false);
  const [screen, setScreen] = useState(0);
  const [full, setFull] = useState(false);
  const files = mobile
    ? ['dominica-mobile.jpg', 'store-mobile.jpg']
    : ['dominica.jpg', 'store.jpg'];
  const labels = ru ? ['Главная', 'О магазине'] : ['Home', 'In store'];
  const copy = ru
    ? [
        [
          'Задача',
          'Помочь покупательнице выбрать вещи до поездки в магазин и показать консультанту, что именно хочется примерить.',
        ],
        [
          'Решение',
          'На витрине можно сохранить фотографии понравившихся образов. Значок сердца открывает подборку «Моя примерка». В магазине достаточно показать экран телефона.',
        ],
        [
          'Мой вклад',
          'Я разработал витрину, добавил сохранение образов и подготовил мобильную версию. На телефоне быстрые действия для звонка и маршрута находятся внизу экрана.',
        ],
        [
          'Реализация',
          'Фотографии занимают основную часть страницы. Для разных экранов подготовлены изображения AVIF разной ширины. Браузер выбирает подходящий размер, а JavaScript отвечает за подборку.',
        ],
      ]
    : [
        [
          'Goal',
          'Help customers pick clothes before visiting the shop and show an assistant exactly what they would like to try on.',
        ],
        [
          'Solution',
          'Visitors can save outfit photos to a personal fitting list. A heart icon opens the list so they can show the photos to the shop assistant.',
        ],
        [
          'My contribution',
          'I built the storefront, the saved looks feature and the mobile layout. On small screens, directions and a call button are within thumb reach.',
        ],
        [
          'Implementation',
          'Photos take up most of the page. I used responsive AVIF images so the browser can pick the right width for each screen. JavaScript manages the fitting list.',
        ],
      ];
  return (
    <>
      <Meta
        work
        lang={lang}
        title={site.title[lang] + ' — ' + author(lang)}
        description={site.purpose[lang]}
      />
      <Header lang={lang} work />
      <main id="main" className="wrap story">
        <a className="back" href={home(lang) + '#projects'}>
          <Icon name="back" size={18} />
          {ru ? 'Все проекты' : 'All projects'}
        </a>
        <div className="story-intro">
          <div>
            <h1>{site.title[lang]}</h1>
            <p>
              {ru
                ? 'От выбора образа на сайте до примерки в магазине в Адлере.'
                : 'From a digital lookbook to an in-store fitting in Adler.'}
            </p>
            <div className="project-actions">
              <a href={site.url} className="btn primary" rel="noreferrer">
                {site.action[lang]}
                <Icon name="arrow" size={18} />
              </a>
              <ProjectLink lang={lang} id={site.id} />
            </div>
          </div>
          <div className="device-demo">
            <div className="device-options" role="group" aria-label={ru ? 'Устройство' : 'Device'}>
              <button aria-pressed={!mobile} onClick={() => setMobile(false)}>
                <Icon name="laptop" size={18} />
                {ru ? 'Компьютер' : 'Desktop'}
              </button>
              <button aria-pressed={mobile} onClick={() => setMobile(true)}>
                <Icon name="phone" size={18} />
                {ru ? 'Телефон' : 'Mobile'}
              </button>
            </div>
            <button
              className="screen"
              data-mobile={mobile}
              aria-label={ru ? 'На весь экран' : 'Full screen'}
              onClick={() => setFull(true)}
            >
              <img
                key={files[screen]}
                src={asset('/work/' + files[screen])}
                alt={site.title[lang] + ' — ' + labels[screen]}
              />
            </button>
            <div className="slide-controls">
              <button className="back" onClick={() => setFull(true)}>
                <Icon name="expand" size={18} />
                {labels[screen]}
              </button>
              <Pager lang={lang} count={2} index={screen} step={() => setScreen(1 - screen)} />
            </div>
          </div>
        </div>
        <section className="split">
          <div>
            <h2>{ru ? 'О проекте' : 'Project notes'}</h2>
            <p className="muted">{site.tech.join(', ')}</p>
            <a
              className="back"
              href={sourceUrl + '/blob/main/components/Dominica.tsx'}
              rel="noreferrer"
            >
              <Icon name="github" size={17} />
              {ru ? 'Код страницы кейса' : 'Case study page source'}
            </a>
          </div>
          <div className="notes">
            {copy.map(([title, text]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
        <footer>
          <a href={home(lang) + '#projects'}>
            <Icon name="back" size={17} />
            {ru ? 'К проектам' : 'All projects'}
          </a>
          <a className="btn primary" href={home(lang) + '?brief=1#services'}>
            {ru ? 'Обсудить сайт' : 'Start a brief'}
            <Icon name="arrow" size={17} />
          </a>
        </footer>
      </main>
      {full && (
        <Viewer
          files={files}
          title={site.title[lang]}
          lang={lang}
          index={screen}
          onIndexChange={setScreen}
          onClose={() => setFull(false)}
        />
      )}
    </>
  );
}
