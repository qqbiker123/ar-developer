import { Html, Head, Main, NextScript, DocumentContext } from 'next/document';
import { asset } from '../lib/data';

export default function Document({ english }: { english: boolean }) {
  return (
    <Html lang={english ? 'en' : 'ru'}>
      <Head>
        <link
          rel="preload"
          href={asset('/fonts/onest.woff2')}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="icon" href={asset('/mark.svg')} />
        <style>{`@font-face{font-family:Onest;src:url("${asset('/fonts/onest.woff2')}") format("woff2");font-weight:100 900;font-display:swap}`}</style>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('ar.theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}",
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

Document.getInitialProps = async (ctx: DocumentContext) => ({
  ...(await ctx.defaultGetInitialProps(ctx)),
  english: ctx.pathname.split('/')[1] === 'en',
});
