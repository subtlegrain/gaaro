import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { fmtNum, parseLooseNumber, type Lang } from '../core/format';
import { ftInToMm, mmToFtIn } from '../core/units';
import type { UnitMode } from '../core/state';
import { useApp } from './ctx';

function show(n: number, lang: Lang, dec: number) {
  return n ? fmtNum(n, lang, dec).replace(/,/g, '') : '';
}

/** Feet + inch boxes, or one metre box. Value is mm. */
export function DimInput(props: { id: string; label: string; mm: number; onChange: (mm: number) => void; unit: UnitMode; inchOnly?: boolean }) {
  const { lang, t } = useApp();
  const { mm, unit } = props;
  const init = () => {
    const fi = mmToFtIn(mm);
    return { ft: show(fi.ft, lang, 0), inch: show(fi.inch, lang, 1), m: show(+(mm / 1000).toFixed(3), lang, 3), ino: show(+(mm / 25.4).toFixed(1), lang, 1), mmv: show(Math.round(mm), lang, 0) };
  };
  const [v, setV] = useState(init);
  const parsed = (x: typeof v) => {
    if (props.inchOnly && unit === 'ftin') return ftInToMm(0, parseLooseNumber(x.ino) ?? 0);
    if (props.inchOnly) return parseLooseNumber(x.mmv) ?? 0;
    if (unit === 'm') return (parseLooseNumber(x.m) ?? 0) * 1000;
    return ftInToMm(parseLooseNumber(x.ft) ?? 0, parseLooseNumber(x.inch) ?? 0);
  };
  useEffect(() => {
    if (Math.abs(parsed(v) - mm) > 0.6) setV(init());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mm, unit, lang]);
  const upd = (k: keyof typeof v) => (e: Event) => {
    const nv = { ...v, [k]: (e.target as HTMLInputElement).value };
    setV(nv);
    props.onChange(Math.max(0, parsed(nv)));
  };
  return (
    <div class="dim" role="group" aria-labelledby={props.id + '-l'}>
      <div class="dim-label" id={props.id + '-l'}>{props.label}</div>
      {unit === 'm' && props.inchOnly ? (
        <label class="box"><input id={props.id} inputMode="decimal" value={v.mmv} onInput={upd('mmv')} placeholder="०" /><span>{t('u_mmShort')}</span></label>
      ) : unit === 'm' ? (
        <label class="box"><input id={props.id} inputMode="decimal" value={v.m} onInput={upd('m')} placeholder="०" /><span>{t('metre')}</span></label>
      ) : props.inchOnly ? (
        <label class="box"><input id={props.id} inputMode="decimal" value={v.ino} onInput={upd('ino')} placeholder="०" /><span>{t('inch')}</span></label>
      ) : (
        <>
          <label class="box"><input id={props.id} inputMode="numeric" value={v.ft} onInput={upd('ft')} placeholder="०" /><span>{t('ft')}</span></label>
          <label class="box small"><input id={props.id + '-in'} inputMode="decimal" value={v.inch} onInput={upd('inch')} placeholder="०" /><span>{t('inch')}</span></label>
        </>
      )}
    </div>
  );
}

export function NumInput(props: { id: string; value: number; onChange: (n: number) => void; suffix?: string; dec?: number; label?: string; class?: string }) {
  const { lang } = useApp();
  const [txt, setTxt] = useState(show(props.value, lang, props.dec ?? 2));
  useEffect(() => {
    if ((parseLooseNumber(txt) ?? 0) !== props.value) setTxt(show(props.value, lang, props.dec ?? 2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value, lang]);
  return (
    <label class={'box ' + (props.class ?? '')}>
      <input id={props.id} inputMode="decimal" aria-label={props.label} value={txt} placeholder="०"
        onInput={(e) => {
          const s = (e.target as HTMLInputElement).value;
          setTxt(s);
          const n = parseLooseNumber(s);
          props.onChange(n === null ? 0 : n);
        }} />
      {props.suffix && <span>{props.suffix}</span>}
    </label>
  );
}

export function Chips<T extends string | number>(props: { label?: string; value: T; options: { v: T; label: ComponentChildren; sub?: string; testid?: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="chips-wrap">
      {props.label && <div class="dim-label">{props.label}</div>}
      <div class="chips" role="radiogroup" aria-label={props.label}>
        {props.options.map((o) => (
          <button type="button" role="radio" aria-checked={o.v === props.value} data-testid={o.testid}
            class={'chip' + (o.v === props.value ? ' on' : '')} onClick={() => props.onChange(o.v)}>
            <b>{o.label}</b>{o.sub && <small>{o.sub}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
