import { useApp } from './ctx';
import { NumInput } from './fields';
import { Icon } from './icons';
import { ASSUMPTION_META, DEFAULT_ASSUMPTIONS, bagVolumeM3, sanitizeAssumptions } from '../core/assumptions';
import { fmtNum } from '../core/format';
import type { Key } from '../core/i18n';

export function AssumptionsScreen() {
  const { s, set, t, lang } = useApp();
  const a = s.assumptions;
  const unitPer = (u: string) => (u === 'ratio' ? '' : t(('unit_' + u) as Key));
  const n = (x: number, d = 0) => fmtNum(x, lang, d);
  const unitVol = (a.brickL + a.joint) * (a.brickW + a.joint) * (a.brickH + a.joint) / 1e9;
  return (
    <div class="screen">
      <section class="card">
        <h2><Icon n="rules" /> {t('assumeTitle')}</h2>
        <p class="muted">{t('assumeHint')}</p>
        <ul class="assume">
          {ASSUMPTION_META.map((m) => {
            const invalid = sanitizeAssumptions({ [m.key]: a[m.key] })[m.key] !== a[m.key];
            return (
              <li key={m.key}>
                <div class="a-head">
                  <span>{t(('a_' + m.key) as Key)}</span>
                  <NumInput id={'a-' + m.key} class={invalid ? 'bad' : ''} value={a[m.key]} dec={3} suffix={unitPer(m.unit)} label={t(('a_' + m.key) as Key)}
                    onChange={(v) => set((st) => ({ ...st, assumptions: { ...st.assumptions, [m.key]: v } }))} />
                </div>
                <small class="src">{t(('src_' + m.source) as Key)}</small>
                {m.key === 'joint' && (
                  <small class="deriv">{t('brickUnitDerivation', { l: n(a.brickL), w: n(a.brickW), h: n(a.brickH), j: n(a.joint), n: n(1 / unitVol, 1) })}</small>
                )}
                {m.key === 'bagKg' && (
                  <div class="deriv-box">
                    <b>{t('bagVolume')}</b>
                    <span>{t('bagDerivation', { kg: n(a.bagKg, 1), d: n(a.cementBulkDensity), v: n(bagVolumeM3(a), 4) })}</span>
                    <small class="src">{t('src_srcDerived')}</small>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <button class="btn ghost wide" onClick={() => set((st) => ({ ...st, assumptions: { ...DEFAULT_ASSUMPTIONS } }))}>{t('resetDefaults')}</button>
      </section>
      <section class="card">
        <h2>{t('methodTitle')}</h2>
        <ol class="method"><li>{t('method1')}</li><li>{t('method2')}</li><li>{t('method3')}</li></ol>
      </section>
    </div>
  );
}
