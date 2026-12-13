import Head from 'next/head';
import { asset, Lang } from '../lib/data';

export default function Meta({
  lang,
  title,
  description,
  work = false,
}: {
  lang: Lang;
  title: string;
  description: string;
  work?: boolean;
}) {
  const origin = (process.env.NEXT_PUBLIC_SITE_ORIGIN || 'http://127.0.0.1:4182').replace(/\/$/, '');
  const url = (l: Lang) => origin + asset((l === 'en' ? '/en/' : '/') + (work ? 'dominica/' : ''));
  const cover = origin + asset('/share/' + (work ? 'dominica' : 'home') + '-' + lang + '.jpg');
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url(lang)} />
      <link rel="alternate" hrefLang="ru" href={url('ru')} />
      <link rel="alternate" hrefLang="en" href={url('en')} />
      <meta property="og:url" content={url(lang)} />
      <meta property="og:type" content={work ? 'article' : 'website'} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:locale" content={lang === 'ru' ? 'ru_RU' : 'en_US'} />
      <meta property="og:image" content={cover} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={cover} />
    </Head>
  );
}
