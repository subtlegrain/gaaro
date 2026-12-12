import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Icon } from './icons';
import { costJob } from '../core/estimate';
import { deleteJob, newJob, updateJob } from '../core/state';
import { fmtMoney, fmtNum } from '../core/format';
import type { ComponentChildren } from 'preact';

export function SitesScreen(props: { onOpen: () => void; children?: ComponentChildren }) {
  const { s, set, t, lang, a } = useApp();
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <div class="screen">
      <section class="card">
        <h2><Icon n="plus" /> {t('newSite')}</h2>
        <label class="field"><span>{t('siteName')}</span><input id="site-name" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
        <label class="field"><span>{t('ownerName')}</span><input id="site-owner" value={owner} onInput={(e) => setOwner((e.target as HTMLInputElement).value)} /></label>
        <button class="btn primary big" data-testid="create-site"
          onClick={() => {
            set((st) => newJob(st, name.trim() || t('defaultSite', { n: fmtNum(st.jobs.length + 1, lang) }), owner));
            setName(''); setOwner('');
            props.onOpen();
          }}>
          <Icon n="plus" /> {t('create')}
        </button>
      </section>

      <h2 class="section-h"><Icon n="site" /> {t('sitesTitle')}</h2>
      {s.jobs.map((j) => {
        const cur = j.id === s.currentJobId;
        const total = costJob(j, s.prices, a).costing.total;
        return (
          <section class={'card site' + (cur ? ' current' : '')} key={j.id}>
            {cur && <div class="tag">{t('current')}</div>}
            <label class="field"><span>{t('siteName')}</span>
              <input value={j.name} onInput={(e) => set((st) => updateJob(st, j.id, { name: (e.target as HTMLInputElement).value }))} /></label>
            <label class="field"><span>{t('ownerName')}</span>
              <input value={j.owner} onInput={(e) => set((st) => updateJob(st, j.id, { owner: (e.target as HTMLInputElement).value }))} /></label>
            <p class="muted">{t('itemsCount', { n: fmtNum(j.items.length, lang) })} · {fmtMoney(total, lang)}</p>
            <div class="row">
              <button class="btn primary" onClick={() => { set((st) => ({ ...st, currentJobId: j.id, editingId: null })); props.onOpen(); }}>
                <Icon n="wall" /> {t('open')}
              </button>
              {confirm === j.id ? (
                <button class="btn danger" onClick={() => { set((st) => deleteJob(st, j.id)); setConfirm(null); }}><Icon n="trash" /> {t('yesDelete')}</button>
              ) : (
                <button class="btn ghost" onClick={() => setConfirm(j.id)}><Icon n="trash" /> {t('delete')}</button>
              )}
            </div>
          </section>
        );
      })}
      {props.children}
    </div>
  );
}
