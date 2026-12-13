import type { AppProps } from 'next/app';
import '../styles/site.css';
import '../styles/features.css';

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
