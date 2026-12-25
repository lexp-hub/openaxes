import type { AppProps } from 'next/app';
import Head from 'next/head';
import '@/styles/globals.css';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function OpenAxesApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>OpenAxes — Political Map</title>
        <meta
          name="description"
          content="Map your political ideas across six axes with branching questions, 130 thinkers, 48 forms of government, and 75 states."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href={`${BASE_PATH}/logo.svg`} type="image/svg+xml" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
