import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { clearArchiveTestResults } from '@/engine/catalog/history';
import { CHECKPOINT_STORAGE_KEY, useOpenAxesStore } from '@/engine/state/store';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

export default function LegalPage() {
  const locale = useLocaleStore((s) => s.locale);
  const resetSession = useOpenAxesStore((s) => s.resetSession);
  const isIt = locale === 'it';
  const isPl = locale === 'pl';
  const [cleared, setCleared] = useState(false);

  const handleClearAllLocalData = () => {
    resetSession();
    clearArchiveTestResults();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(CHECKPOINT_STORAGE_KEY);
        window.localStorage.removeItem('openaxes_archive_results_v1');
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
    }
    setCleared(true);
  };

  return (
    <Shell>
      <Head>
        <title key="title">
          {L(locale, 'Privacy & Terms — OpenAxes', 'Privacy e Termini — OpenAxes', 'Prywatność i warunki — OpenAxes')}
        </title>
        <meta
          key="description"
          name="description"
          content={L(
            locale,
            'Privacy notice, terms of use, and browser-stored data controls for OpenAxes.',
            'Informativa sulla privacy, termini d’uso e gestione dei dati salvati nel browser per OpenAxes.',
            'Informacja o prywatności, warunkach korzystania i lokalnych danych przeglądarki OpenAxes.'
          )}
        />
        <meta
          key="og:title"
          property="og:title"
          content={L(locale, 'Privacy & Terms — OpenAxes', 'Privacy e Termini — OpenAxes', 'Prywatność i warunki — OpenAxes')}
        />
      </Head>
      <div style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Header */}
        <header style={{ paddingBottom: '18px', borderBottom: '1px solid var(--hair)' }}>
          <h1
            className="oa-serif"
            style={{ margin: '0 0 10px', fontSize: 'clamp(30px, 4.2vw, 44px)', lineHeight: 1.08 }}
          >
            {isIt ? (
              <>
                Privacy e <em>termini</em>.
              </>
            ) : isPl ? (
              <>
                Prywatność i <em>warunki</em>.
              </>
            ) : (
              <>
                Privacy &amp; <em>terms</em>.
              </>
            )}
          </h1>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.55 }}>
            {L(
              locale,
              'OpenAxes is engineered to run entirely on your device. No answers, results, or personal data are ever sent to or stored on any external server.',
              'OpenAxes è progettato per funzionare interamente sul tuo dispositivo. Nessuna risposta, nessun risultato e nessun dato personale viene mai inviato o salvato su server esterni.',
              'OpenAxes działa w całości na Twoim urządzeniu. Żadne odpowiedzi, wyniki ani dane osobowe nie są wysyłane ani zapisywane na zewnętrznych serwerach.'
            )}
          </p>
        </header>

        {/* 1. Privacy & Zero Data Guarantee */}
        <ScrollReveal>
        <section
          id="privacy"
          className="oa-card"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', scrollMarginTop: '92px' }}
        >
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: '24px' }}>
            {L(locale, 'Zero data collection, zero profiling', 'Nessuna raccolta dati, nessuna profilazione', 'Brak zbierania danych i profilowania')}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14.5px', lineHeight: 1.55, color: 'var(--quiet)' }}>
            {isIt ? (
              <>
                <li><strong>Elaborazione nel browser:</strong> tutte le risposte, i calcoli vettoriali, gli innesti di revisione, i poster PNG, i file JSON/Markdown e il report PDF vengono elaborati esclusivamente dalla CPU/GPU e dalla memoria del tuo browser.</li>
                <li><strong>Nessun server applicativo:</strong> OpenAxes è un’applicazione web statica. Non esiste alcun backend, API di salvataggio, database utenti o account richiesto.</li>
                <li><strong>Zero cookie di tracciamento e zero analytics:</strong> non usiamo Google Analytics, pixel pubblicitari, fingerprinting, session replay o script di terze parti per tracciare il comportamento.</li>
                <li><strong>Nessuna vendita o condivisione:</strong> non raccogliendo dati personali né risposte, è tecnicamente impossibile venderli, cederli o subirne la violazione sui nostri server.</li>
              </>
            ) : (
              <>
                <li><strong>Browser-side processing:</strong> all answers, vector math, revisions, PNG posters, JSON/Markdown exports, and PDF reports are computed strictly on your device hardware inside your browser.</li>
                <li><strong>No application server:</strong> OpenAxes is a purely static web app. There is no backend, no storage API, no user database, and no login required.</li>
                <li><strong>Zero tracking cookies &amp; zero analytics:</strong> we do not load analytics trackers, ad pixels, fingerprinting tools, session replay, or third-party behavioral scripts.</li>
                <li><strong>Nothing to sell or leak:</strong> because no personal data or test answers are ever collected, there is no server-side copy to sell, share, or breach.</li>
              </>
            )}
          </ul>
        </section>
        </ScrollReveal>

        {/* 2. Local Browser Storage */}
        <ScrollReveal>
        <section
          id="storage"
          className="oa-card"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', scrollMarginTop: '92px' }}
        >
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: '24px' }}>
            {L(locale, 'What stays on your device', 'Cosa resta sul tuo dispositivo', 'Co zostaje na Twoim urządzeniu')}
          </h2>
          <p style={{ margin: '0 0 12px', fontSize: '14.5px', lineHeight: 1.55, color: 'var(--quiet)' }}>
            {isIt
              ? 'Per offrirti il salvataggio automatico (pausa/riprendi) e includere i sub-test completati nel report PDF, il sito usa esclusivamente la memoria locale del tuo browser (localStorage). Questi dati restano fisicamente sul tuo dispositivo e non vengono mai trasmessi in rete.'
              : 'To support automatic pause/resume checkpoints and include completed Archive sub-tests in your PDF report, the site uses only your browser’s localStorage. These entries remain strictly on your device and are never transmitted over the network.'}
          </p>
          <ul style={{ margin: '0 0 16px', paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13.5px', color: 'var(--quiet)' }}>
            <li><code>openaxes_checkpoint_v1</code> — {isIt ? 'stato e risposte del test principale in corso o completato.' : 'current or completed main test checkpoint.'}</li>
            <li><code>openaxes_archive_results_v1</code> — {isIt ? 'ultimi risultati dei test dell’Archivio (max 20) per il report PDF.' : 'latest Archive sub-test results (max 20) for PDF export.'}</li>
          </ul>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={handleClearAllLocalData}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', borderColor: 'var(--accent-crimson)', color: 'var(--accent-crimson)' }}
            >
              <Trash2 size={15} aria-hidden="true" />
              {L(locale, 'Clear all local browser data', 'Cancella tutti i dati salvati in locale', 'Wyczyść wszystkie lokalne dane przeglądarki')}
            </button>
            {cleared && (
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--accent-em)' }}>
                {L(locale, '✓ Local browser data cleared.', '✓ Memoria locale azzerata con successo.', '✓ Wyczyszczono lokalne dane przeglądarki.')}
              </span>
            )}
          </div>
        </section>
        </ScrollReveal>

        {/* 3. Terms of Service */}
        <ScrollReveal>
        <section
          id="terms"
          className="oa-card"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', scrollMarginTop: '92px' }}
        >
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: '24px' }}>
            {isIt ? 'Uso educativo, gratuito e senza garanzie' : 'Free educational tool, provided “as is”'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14.5px', lineHeight: 1.55, color: 'var(--quiet)' }}>
            <p style={{ margin: 0 }}>
              {isIt
                ? 'OpenAxes è uno strumento gratuito, educativo e di auto-riflessione filosofico-politica. Viene fornito “così com’è” (“as is”), senza garanzie esplicite o implicite di idoneità a fini specifici.'
                : 'OpenAxes is a free educational tool for political and philosophical self-reflection. It is provided “as is,” without express or implied warranties of any kind.'}
            </p>
            <p style={{ margin: 0 }}>
              {isIt
                ? 'Nessun contenuto costituisce consulenza legale, medica, finanziaria o indicazione di voto. Le coordinate e le affinità storiche rappresentano modelli comparativi e non esprimono alcun sostegno o affiliazione verso partiti, movimenti o ideologie.'
                : 'Nothing on this site constitutes legal, medical, financial, or voting advice. Axis coordinates and historical comparisons are illustrative analytical models and do not imply endorsement of any party, movement, or ideology.'}
            </p>
            <p style={{ margin: 0 }}>
              {isIt
                ? 'Se scegli volontariamente di condividere un link di confronto (hash URL #compare=...) o un poster/PDF esportato, l’eventuale diffusione di quei dati avviene esclusivamente sotto la tua responsabilità e fuori da OpenAxes.'
                : 'If you voluntarily choose to share a comparison link (URL hash #compare=...) or an exported PNG/PDF/Markdown file, any sharing occurs solely under your own control outside OpenAxes.'}
            </p>
          </div>
        </section>
        </ScrollReveal>

        {/* 4. Open Source & Attributions */}
        <ScrollReveal>
        <section
          id="opensource"
          className="oa-card"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', scrollMarginTop: '92px' }}
        >
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: '24px' }}>
            {isIt ? 'Codice verificabile pubblicamente' : 'Publicly auditable source code'}
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '14.5px', lineHeight: 1.55, color: 'var(--quiet)' }}>
            {isIt
              ? 'Il codice sorgente, i dataset dei 130 pensatori, i 75 sistemi storici/moderni, il motore matematico e il benchmark di accuratezza sono open source e consultabili liberamente su GitHub sotto licenza MIT. I ritratti storici provengono da archivi di pubblico dominio o licenze aperte (Wikimedia Commons).'
              : 'The source code, datasets of 130 thinkers and 75 modern/historical systems, scoring engine, and automated accuracy benchmark are open source and publicly auditable on GitHub under the MIT license. Historical portraits originate from public-domain or open-licensed archives (Wikimedia Commons).'}
          </p>
          <a
            href="https://github.com/lexp-hub/openaxes"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent-em)', fontWeight: 700, fontSize: '14px' }}
          >
            github.com/lexp-hub/openaxes ↗
          </a>
        </section>
        </ScrollReveal>

        {/* 5. Static Hosting Notice */}
        <ScrollReveal>
        <section
          id="hosting"
          className="oa-card"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', scrollMarginTop: '92px' }}
        >
          <h2 className="oa-serif" style={{ margin: '0 0 10px', fontSize: '24px' }}>
            {isIt ? 'Distribuzione tramite GitHub Pages' : 'Served via GitHub Pages'}
          </h2>
          <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55, color: 'var(--quiet)' }}>
            {isIt
              ? 'I file statici (HTML, CSS, JS e immagini) vengono distribuiti tramite GitHub Pages. Come per qualsiasi infrastruttura web, il provider di hosting può trattare temporaneamente dati tecnici di connessione (es. indirizzo IP) esclusivamente per la consegna sicura della pagina secondo la GitHub Privacy Statement. OpenAxes non ha accesso a tali log e non riceve mai il contenuto del tuo test.'
              : 'Static files (HTML, CSS, JS, and images) are delivered via GitHub Pages. As with any web host, the hosting provider may process standard HTTP connection metadata (such as IP address) strictly to serve the static files under the GitHub Privacy Statement. OpenAxes has no access to those logs and never receives your test answers.'}
          </p>
        </section>
        </ScrollReveal>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingBottom: '12px' }}>
          <Link href="/" className="oa-btn oa-btn-primary">
            {L(locale, '← Back to Home', '← Torna alla Home', '← Wróć na stronę główną')}
          </Link>
          <Link href="/evaluate" className="oa-btn oa-btn-secondary">
            {L(locale, 'Start OpenAxes', 'Inizia OpenAxes', 'Rozpocznij OpenAxes')}
          </Link>
        </div>
      </div>
    </Shell>
  );
}
