import type { AppProps } from 'next/app';
import Head from 'next/head';
import '@/styles/globals.css';

export default function OpenAxesApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>OpenAxes — Epistemic Political Diagnostic Framework</title>
        <meta
          name="description"
          content="Open-source, client-side, dynamically branching DAG epistemic framework for multidimensional political and philosophical mapping."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
