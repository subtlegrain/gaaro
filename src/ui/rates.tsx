import { useApp } from './ctx';
import { Chips } from './fields';
import { Icon } from './icons';
import { useEffect, useState } from 'preact/hooks';
import { fmtNum, parseRupeesToPaisa } from '../core/format';
import type { BulkUnit, Prices } from '../core/types';
import type { Key } from '../core/i18n';

function MoneyField(props: { id: string; label: string; paisa: number; onChange: (p: number) => void }) {
  const { lang } = useApp();
  const show = (p: number) => (p ? fmtNum(p / 100, lang, 2).replace(/,/g, '') : '');
  const [txt, setTxt] = useState(show(props.paisa));
  useEffect(() => {
    if ((parseRupeesToPaisa(txt) ?? 0) !== props.paisa) setTxt(show(props.paisa));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.paisa, lang]);
  return (
    <label class="field money-field">
      <span>{props.label}</span>
      <span class="box"><em>{lang === 'ne' ? 'रु' : 'Rs'}</em>
        <input id={props.id} inputMode="decimal" value={txt} placeholder="०"
          onInput={(e) => { const v = (e.target as HTMLInputElement).value; setTxt(v); props.onChange(parseRupeesToPaisa(v) ?? 0); }} />
      </span>
    </label>
  );
}

export function RatesScreen() {
  const { s, set, t } = useApp();
  const p = s.prices;
  const setP = (patch: Partial<Prices>) => set((st) => ({ ...st, prices: { ...st.prices, ...patch } }));
  const unitOpts = [{ v: 'tipper' as BulkUnit, label: t('perTipper') }, { v: 'm3' as BulkUnit, label: t('perM3') }];
  const fields: { k: 'brick' | 'cement' | 'labourDay'; key: Key }[] = [
    { k: 'brick', key: 'rate_brick' },
    { k: 'cement', key: 'rate_cement' }
  ];
  return (
    <div class="screen">
      <section class="card">
        <h2><Icon n="rate" /> {t('ratesTitle')}</h2>
        <p class="muted">{t('ratesHint')}</p>
        {fields.map((f) => <MoneyField id={'rate-' + f.k} label={t(f.key)} paisa={p[f.k]} onChange={(v) => setP({ [f.k]: v })} />)}
        <MoneyField id="rate-sand" label={t('rate_sand')} paisa={p.sand} onChange={(v) => setP({ sand: v })} />
        <Chips value={p.sandUnit} onChange={(u) => setP({ sandUnit: u })} options={unitOpts} />
        <MoneyField id="rate-aggregate" label={t('rate_aggregate')} paisa={p.aggregate} onChange={(v) => setP({ aggregate: v })} />
        <Chips value={p.aggUnit} onChange={(u) => setP({ aggUnit: u })} options={unitOpts} />
        <MoneyField id="rate-labourDay" label={t('rate_labour')} paisa={p.labourDay} onChange={(v) => setP({ labourDay: v })} />
      </section>
      <section class="card">
        <h2><Icon n="text" /> {t('quoteDetails')}</h2>
        <label class="field"><span>{t('yourName')}</span>
          <input id="mistri-name" value={s.settings.mistriName} onInput={(e) => set((st) => ({ ...st, settings: { ...st.settings, mistriName: (e.target as HTMLInputElement).value } }))} /></label>
        <label class="field"><span>{t('yourPhone')}</span>
          <input id="mistri-phone" inputMode="tel" value={s.settings.mistriPhone} onInput={(e) => set((st) => ({ ...st, settings: { ...st.settings, mistriPhone: (e.target as HTMLInputElement).value } }))} /></label>
      </section>
    </div>
  );
}
