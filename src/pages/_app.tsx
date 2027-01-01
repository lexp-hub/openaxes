import { useEffect } from 'react';
import type { AppProps } from 'next/app';
import { Inter } from 'next/font/google';
import Head from 'next/head';
import { useThemeStore } from '@/engine/state/useTheme';
import { useLocaleStore } from '@/i18n/useLocale';
import '@/styles/globals.css';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function OpenAxesApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    useThemeStore.getState().hydrateTheme();
    useLocaleStore.getState().hydrateLocale();
    document.documentElement.classList.add(inter.variable);
  }, []);

  return (
    <div className={`${inter.variable} ${inter.className}`}>
      <Head>
        <title key="title">OpenAxes — Political Map</title>
        <meta
          key="description"
          name="description"
          content="Map your political ideas across six axes with branching questions, 130 thinkers, 48 forms of government, and 75 states."
        />
        <meta key="og:type" property="og:type" content="website" />
        <meta key="og:site_name" property="og:site_name" content="OpenAxes" />
        <meta key="og:title" property="og:title" content="OpenAxes — Political Map" />
        <meta
          key="og:description"
          property="og:description"
          content="Map your political ideas across six axes with branching questions, 130 thinkers, 48 forms of government, and 75 states."
        />
        <meta key="og:image" property="og:image" content={`${BASE_PATH}/logo.svg`} />
        <meta key="twitter:card" name="twitter:card" content="summary" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href={`${BASE_PATH}/logo.svg`} type="image/svg+xml" />
      </Head>
      <Component {...pageProps} />
    </div>
  );
}
