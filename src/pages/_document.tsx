import { Head, Html, Main, NextScript } from 'next/document';

const THEME_INIT_SCRIPT = `
try {
  if (window.localStorage.getItem('openaxes_theme_v1') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch (e) {}
`;

export default function Document() {
  return (
    <Html>
      <Head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
