import { useEffect, useRef, useState } from 'preact/hooks';
import { AppCtx, useApp } from './ctx';
import { hydrate, currentJob, type AppState } from '../core/state';
import { load, save, storageOk } from '../store';
import { EstimateScreen } from './estimate';
import { SitesScreen } from './sites';
import { RatesScreen } from './rates';
import { AssumptionsScreen } from './assumptions';
import { Icon } from './icons';
import { PreviewSheet } from './preview';
import { QuoteSheet } from './quote';
import { BackupCard } from './backup';
import type { WallItem } from '../core/types';
import { initialLang, rememberLang, type Key } from '../core/i18n';

type Tab = 'calc' | 'sites' | 'rates' | 'assume';

export function App() {
  const [s, setS] = useState<AppState | null>(null);
  const [msg, setMsg] = useState('');
  const timer = useRef<number>(0);
  useEffect(() => {
    const first = (raw: unknown) => {
      const st = hydrate(raw);
      return raw ? st : { ...st, settings: { ...st.settings, lang: initialLang() } };
    };
    load<unknown>('state').then((raw) => setS(first(raw))).catch(() => setS(first(null)));
  }, []);
  useEffect(() => {
    if (!s) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => save('state', s), 250);
    document.documentElement.lang = s.settings.lang;
    rememberLang(s.settings.lang);
    document.documentElement.classList.toggle('big', s.settings.big);
  }, [s]);
  if (!s) return <div class="boot" />;
  const set = (fn: (st: AppState) => AppState) => setS((prev) => (prev ? fn(prev) : prev));
  const toast = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(''), 2500); };
  return (
    <AppCtx.Provider value={{ s, set, toast }}>
      <Shell />
      {msg && <div class="toast" role="status">{msg}</div>}
    </AppCtx.Provider>
  );
}

function Shell() {
  const { s, set, t } = useApp();
  const [tab, setTab] = useState<Tab>('calc');
  const [preview, setPreview] = useState<WallItem | null>(null);
  const [quote, setQuote] = useState(false);
  const job = currentJob(s);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const go = (tb: Tab) => { setTab(tb); window.scrollTo(0, 0); };
  const tabs: { k: Tab; icon: string; key: Key }[] = [
    { k: 'calc', icon: 'wall', key: 'nav_calc' },
    { k: 'sites', icon: 'site', key: 'nav_sites' },
    { k: 'rates', icon: 'rate', key: 'nav_rates' },
    { k: 'assume', icon: 'rules', key: 'nav_assume' }
  ];
  return (
    <>
      <header class="top">
        <button class="site-pill" data-testid="site-pill" onClick={() => go('sites')}>
          <Icon n="site" size={20} />
          <span>{job ? job.name : t('noSite')}</span>
        </button>
        <div class="top-actions">
          <button class="tbtn" data-testid="lang" lang={s.settings.lang === 'ne' ? 'en' : 'ne'}
            onClick={() => set((st) => ({ ...st, settings: { ...st.settings, lang: st.settings.lang === 'ne' ? 'en' : 'ne' } }))}>
            <Icon n="lang" size={20} /> <span>{t('langToggle')}</span>
          </button>
          <button class={'tbtn' + (s.settings.big ? ' on' : '')} aria-pressed={s.settings.big} data-testid="big-text"
            onClick={() => set((st) => ({ ...st, settings: { ...st.settings, big: !st.settings.big } }))}>
            <b>{t('bigTextShort')}</b><span class="sr">{t('bigText')}</span>
          </button>
        </div>
      </header>
      {!online && <p class="offline-pill" data-testid="offline">{t('offline')}</p>}
      {!storageOk && <p class="warn banner">{t('storageWarn')}</p>}
      <main>
        {tab === 'calc' && <EstimateScreen onPreview={setPreview} onQuote={() => setQuote(true)} goRates={() => go('rates')} />}
        {tab === 'sites' && <SitesScreen onOpen={() => go('calc')}><BackupCard /><p class="muted install">{t('installHint')}</p></SitesScreen>}
        {tab === 'rates' && <RatesScreen />}
        {tab === 'assume' && <AssumptionsScreen />}
        <footer class="disclaimer">{t('disclaimer')}</footer>
      </main>
      {quote && <QuoteSheet onClose={() => setQuote(false)} />}
      {preview && <PreviewSheet item={preview} onClose={() => setPreview(null)} />}
      <nav class="bottom">
        {tabs.map((x) => (
          <button class={tab === x.k ? 'on' : ''} aria-current={tab === x.k ? 'page' : undefined} data-testid={'nav-' + x.k} onClick={() => go(x.k)}>
            <Icon n={x.icon} /> <span>{t(x.key)}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
