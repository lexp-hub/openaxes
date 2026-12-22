import { useState } from 'react';
import Link from 'next/link';
import { Code2, Cpu, ShieldCheck, Trash2, ServerOff } from 'lucide-react';
import { Shell } from '@/components/layout/Shell';
import { clearArchiveTestResults } from '@/engine/catalog/history';
import { CHECKPOINT_STORAGE_KEY, useOpenAxesStore } from '@/engine/state/store';
import { useLocaleStore } from '@/i18n/useLocale';

export default function LegalPage() {
  const locale = useLocaleStore((s) => s.locale);
  const resetSession = useOpenAxesStore((s) => s.resetSession);
  const isIt = locale === 'it';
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

  const badges = isIt
    ? [
        { Icon: ServerOff, title: 'Zero server', sub: 'Nessun database remoto' },
        { Icon: Cpu, title: '100% sul dispositivo', sub: 'Calcolato dal tuo browser' },
        { Icon: ShieldCheck, title: 'Zero cookie e tracking', sub: 'Nessun analytics o ads' },
        { Icon: Code2, title: 'Open Source MIT', sub: 'Codice pubblico verificabile' },
      ]
    : [
        { Icon: ServerOff, title: 'Zero servers', sub: 'No remote database' },
        { Icon: Cpu, title: '100% on-device', sub: 'Processed by your browser' },
        { Icon: ShieldCheck, title: 'Zero cookies & tracking', sub: 'No analytics or ads' },
        { Icon: Code2, title: 'Open Source MIT', sub: 'Auditable public code' },
      ];

  return (
    <Shell>
      <div style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Header */}
        <header>
          <span
            className="oa-mono"
            style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', color: '#1D4B3B' }}
          >
            {isIt ? '— TRASPARENZA & NOTE LEGALI' : '— TRANSPARENCY & LEGAL'}
          </span>
          <h1
            className="oa-serif"
            style={{ margin: '6px 0 10px', fontSize: 'clamp(30px, 4.2vw, 44px)', lineHeight: 1.08 }}
          >
            {isIt ? (
              <>
                Privacy, <em>zero dati</em> e termini.
              </>
            ) : (
              <>
                Privacy, <em>zero data</em> &amp; terms.
              </>
            )}
          </h1>
          <p className="oa-muted" style={{ margin: 0, fontSize: '15.5px', lineHeight: 1.55 }}>
            {isIt
              ? 'OpenAxes è progettato per funzionare interamente sul tuo dispositivo. Nessuna risposta, nessun risultato e nessun dato personale viene mai inviato o salvato su server esterni.'
              : 'OpenAxes is engineered to run entirely on your device. No answers, results, or personal data are ever sent to or stored on any external server.'}
          </p>
        </header>

        {/* Trust strip */}
        <div
          className="oa-mobile-2col"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '10px',
          }}
        >
          {badges.map(({ Icon, title, sub }) => (
            <div
              key={title}
              className="oa-card"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid var(--hair-strong)',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <Icon size={18} color="#1D4B3B" aria-hidden="true" />
              <strong style={{ fontSize: '14px', color: '#111827' }}>{title}</strong>
              <span className="oa-muted" style={{ fontSize: '12px' }}>
                {sub}
              </span>
            </div>
          ))}
        </div>

        {/* 1. Privacy & Zero Data Guarantee */}
        <section
          id="privacy"
          className="oa-card"
          style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', scrollMarginTop: '92px' }}
        >
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#1D4B3B', fontWeight: 700 }}>
            01 · {isIt ? 'PRIVACY & GARANZIA ZERO DATI' : 'PRIVACY & ZERO-DATA GUARANTEE'}
          </span>
          <h2 className="oa-serif" style={{ margin: '4px 0 10px', fontSize: '24px' }}>
            {isIt ? 'Nessuna raccolta dati, nessuna profilazione' : 'Zero data collection, zero profiling'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14.5px', lineHeight: 1.55, color: '#374151' }}>
            {isIt ? (
              <>
                <li><strong>Elaborazione 100% locale:</strong> tutte le risposte, i calcoli vettoriali, gli innesti di revisione, i poster PNG, i file JSON/Markdown e il report PDF vengono elaborati esclusivamente dalla CPU/GPU e dalla memoria del tuo browser.</li>
                <li><strong>Nessun server applicativo:</strong> OpenAxes è un’applicazione web statica. Non esiste alcun backend, API di salvataggio, database utenti o account richiesto.</li>
                <li><strong>Zero cookie di tracciamento e zero analytics:</strong> non usiamo Google Analytics, pixel pubblicitari, fingerprinting, session replay o script di terze parti per tracciare il comportamento.</li>
                <li><strong>Nessuna vendita o condivisione:</strong> non raccogliendo dati personali né risposte, è tecnicamente impossibile venderli, cederli o subirne la violazione sui nostri server.</li>
              </>
            ) : (
              <>
                <li><strong>100% local processing:</strong> all answers, vector math, revision grafts, PNG posters, JSON/Markdown exports, and PDF reports are computed strictly on your device hardware inside your browser.</li>
                <li><strong>No application server:</strong> OpenAxes is a purely static web app. There is no backend, no storage API, no user database, and no login required.</li>
                <li><strong>Zero tracking cookies &amp; zero analytics:</strong> we do not load analytics trackers, ad pixels, fingerprinting tools, session replay, or third-party behavioral scripts.</li>
                <li><strong>Nothing to sell or leak:</strong> because no personal data or test answers are ever collected, there is no server-side copy to sell, share, or breach.</li>
              </>
            )}
          </ul>
        </section>

        {/* 2. Local Browser Storage */}
        <section
          id="storage"
          className="oa-card"
          style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', scrollMarginTop: '92px' }}
        >
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#1D4B3B', fontWeight: 700 }}>
            02 · {isIt ? 'MEMORIA LOCALE DEL BROWSER' : 'LOCAL BROWSER STORAGE'}
          </span>
          <h2 className="oa-serif" style={{ margin: '4px 0 10px', fontSize: '24px' }}>
            {isIt ? 'Cosa resta sul tuo dispositivo' : 'What stays on your device'}
          </h2>
          <p style={{ margin: '0 0 12px', fontSize: '14.5px', lineHeight: 1.55, color: '#374151' }}>
            {isIt
              ? 'Per offrirti il salvataggio automatico (pausa/riprendi) e includere i sub-test completati nel report PDF, il sito usa esclusivamente la memoria locale del tuo browser (localStorage). Questi dati restano fisicamente sul tuo dispositivo e non vengono mai trasmessi in rete.'
              : 'To support automatic pause/resume checkpoints and include completed Archive sub-tests in your PDF report, the site uses only your browser’s localStorage. These entries remain strictly on your device and are never transmitted over the network.'}
          </p>
          <ul style={{ margin: '0 0 16px', paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13.5px', color: '#4B5563' }}>
            <li><code>openaxes_checkpoint_v1</code> — {isIt ? 'stato e risposte del test principale in corso o completato.' : 'current or completed main diagnostic checkpoint.'}</li>
            <li><code>openaxes_archive_results_v1</code> — {isIt ? 'ultimi risultati dei test dell’Archivio (max 20) per il report PDF.' : 'latest Archive sub-test results (max 20) for PDF export.'}</li>
          </ul>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="oa-btn oa-btn-secondary"
              onClick={handleClearAllLocalData}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', borderColor: '#B91C1C', color: '#B91C1C' }}
            >
              <Trash2 size={15} aria-hidden="true" />
              {isIt ? 'Cancella tutti i dati salvati in locale' : 'Clear all local browser data'}
            </button>
            {cleared && (
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1D4B3B' }}>
                {isIt ? '✓ Memoria locale azzerata con successo.' : '✓ Local browser data cleared.'}
              </span>
            )}
          </div>
        </section>

        {/* 3. Terms of Service */}
        <section
          id="terms"
          className="oa-card"
          style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', scrollMarginTop: '92px' }}
        >
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#1D4B3B', fontWeight: 700 }}>
            03 · {isIt ? 'TERMINI DI SERVIZIO' : 'TERMS OF SERVICE'}
          </span>
          <h2 className="oa-serif" style={{ margin: '4px 0 10px', fontSize: '24px' }}>
            {isIt ? 'Uso educativo, gratuito e senza garanzie' : 'Free educational tool, provided “as is”'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14.5px', lineHeight: 1.55, color: '#374151' }}>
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

        {/* 4. Open Source & Attributions */}
        <section
          id="opensource"
          className="oa-card"
          style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', scrollMarginTop: '92px' }}
        >
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#1D4B3B', fontWeight: 700 }}>
            04 · {isIt ? 'OPEN SOURCE & ATTRIBUZIONI' : 'OPEN SOURCE & ATTRIBUTIONS'}
          </span>
          <h2 className="oa-serif" style={{ margin: '4px 0 10px', fontSize: '24px' }}>
            {isIt ? 'Codice verificabile pubblicamente' : 'Publicly auditable source code'}
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '14.5px', lineHeight: 1.55, color: '#374151' }}>
            {isIt
              ? 'Il codice sorgente, i dataset dei 64 pensatori, i 39 sistemi storici/moderni, il motore matematico e il benchmark di accuratezza sono open source e consultabili liberamente su GitHub sotto licenza MIT. I ritratti storici provengono da archivi di pubblico dominio o licenze aperte (Wikimedia Commons).'
              : 'The source code, datasets of 64 thinkers and 39 modern/historical systems, scoring engine, and automated accuracy benchmark are open source and publicly auditable on GitHub under the MIT license. Historical portraits originate from public-domain or open-licensed archives (Wikimedia Commons).'}
          </p>
          <a
            href="https://github.com/lexp-hub/openaxes"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#1D4B3B', fontWeight: 700, fontSize: '14px' }}
          >
            github.com/lexp-hub/openaxes ↗
          </a>
        </section>

        {/* 5. Static Hosting Notice */}
        <section
          id="hosting"
          className="oa-card"
          style={{ background: 'rgba(255, 255, 255, 0.78)', border: '1px solid var(--hair-strong)', scrollMarginTop: '92px' }}
        >
          <span className="oa-mono" style={{ fontSize: '0.72rem', color: '#1D4B3B', fontWeight: 700 }}>
            05 · {isIt ? 'HOSTING STATICO' : 'STATIC HOSTING NOTICE'}
          </span>
          <h2 className="oa-serif" style={{ margin: '4px 0 10px', fontSize: '24px' }}>
            {isIt ? 'Distribuzione tramite GitHub Pages' : 'Served via GitHub Pages'}
          </h2>
          <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55, color: '#374151' }}>
            {isIt
              ? 'I file statici (HTML, CSS, JS e immagini) vengono distribuiti tramite GitHub Pages. Come per qualsiasi infrastruttura web, il provider di hosting può trattare temporaneamente dati tecnici di connessione (es. indirizzo IP) esclusivamente per la consegna sicura della pagina secondo la GitHub Privacy Statement. OpenAxes non ha accesso a tali log e non riceve mai il contenuto del tuo test.'
              : 'Static files (HTML, CSS, JS, and images) are delivered via GitHub Pages. As with any web host, the hosting provider may process standard HTTP connection metadata (such as IP address) strictly to serve the static files under the GitHub Privacy Statement. OpenAxes has no access to those logs and never receives your test answers.'}
          </p>
        </section>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingBottom: '12px' }}>
          <Link href="/" className="oa-btn oa-btn-primary" style={{ background: '#1D4B3B', borderColor: '#1D4B3B' }}>
            {isIt ? '← Torna alla Home' : '← Back to Home'}
          </Link>
          <Link href="/evaluate" className="oa-btn oa-btn-secondary">
            {isIt ? 'Inizia OpenAxes' : 'Start OpenAxes'}
          </Link>
        </div>
      </div>
    </Shell>
  );
}
