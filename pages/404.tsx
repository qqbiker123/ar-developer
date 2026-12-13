import Head from 'next/head';
import { home } from '../lib/data';
import Icon from '../components/Icon';
export default function Missing() {
  return (
    <main className="wrap missing">
      <Head>
        <title>404 — Страница не найдена | Page not found</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div>
        <h1>404</h1>
        <p>Страница не найдена</p>
        <p lang="en">Page not found</p>
        <div className="hero-actions">
          <a className="btn primary" href={home('ru')}>
            <Icon name="back" size={17} />
            На главную
          </a>
          <a className="btn" lang="en" href={home('en')}>
            Home
          </a>
        </div>
      </div>
      <img src={home('ru') + 'knot.webp'} alt="" />
    </main>
  );
}
