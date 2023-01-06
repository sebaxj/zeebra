import '../styles/globals.css';
import type { AppProps } from 'next/app';
import Head from 'next/head';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Zeebra</title>
        <meta name="description" content="Zeebra" />
        <link rel="icon" href="/zeebra.webp" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
