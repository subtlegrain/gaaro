import { useEffect, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Chips, DimInput, NumInput } from './fields';
import { Icon } from './icons';
import { OPENING_PRESETS, presetMm } from '../core/presets';
import { estimateItem, estimatePlaster, estimateSlab, estimateWall, toOrder, costOrder, costJob, labourBasis, THICK_INCH } from '../core/estimate';
import { MoneyField } from './rates';
import { cancelEdit, currentJob, editItem, isDraftEmpty, plasterFromWall, removeItem, saveDraft, uid, updateJob } from '../core/state';
import type { Item, Kind, Opening, PlasterItem, SlabItem, WallItem, WallThick } from '../core/types';
import { fmtMoney, fmtNum } from '../core/format';
import { describeItem, fmtInch, fmtLen } from '../core/describe';
import { m2ToSqft } from '../core/units';
import type { Key } from '../core/i18n';

type Patch = Partial<Omit<WallItem, 'kind'>> & Partial<Omit<PlasterItem, 'kind' | 'openings'>> & Partial<Omit<SlabItem, 'kind'>>;
type SetDraft = (p: Patch | ((d: Item) => Patch)) => void;

export function EstimateScreen(props: { onPreview: (it: WallItem) => void; onQuote: () => void; goRates: () => void }) {
  const { s, set, t, lang, a } = useApp();
  const kind = s.kind;
  const draft = s.drafts[kind];
  const setDraft: SetDraft = (patch) =>
    set((st) => {
      const cur = st.drafts[st.kind];
      const p = typeof patch === 'function' ? patch(cur) : patch;
      return { ...st, drafts: { ...st.drafts, [st.kind]: { ...cur, ...p } } };
    });
  const kinds: { k: Kind; icon: string }[] = [
    { k: 'wall', icon: 'wall' },
    { k: 'plaster', icon: 'plaster' },
    { k: 'slab', icon: 'slab' }
  ];
  return (
    <div class="screen">
      <div class="kinds" role="tablist">
        {kinds.map(({ k, icon }) => (
          <button role="tab" aria-selected={kind === k} class={'kind' + (kind === k ? ' on' : '')} data-testid={'kind-' + k}
            onClick={() => set((st) => ({ ...st, kind: k, editingId: st.kind === k ? st.editingId : null }))}>
            <Icon n={icon} /> <span>{t(('kind_' + k) as Key)}</span>
          </button>
        ))}
      </div>

      <section class="card form">
        {s.editingId && <div class="editing-tag">{t('editing')}</div>}
        <UnitToggle />
        {kind === 'wall' && <WallForm d={draft as WallItem} setDraft={setDraft} />}
        {kind === 'plaster' && <PlasterForm d={draft as PlasterItem} setDraft={setDraft} />}
        {kind === 'slab' && <SlabForm d={draft as SlabItem} setDraft={setDraft} />}
      </section>

      <Result item={draft} onPreview={props.onPreview} goRates={props.goRates} />
      <LiveBar item={draft} />

      <div class="actions">
        <button class="btn primary big" data-testid="add" disabled={isDraftEmpty(draft)}
          onClick={() => set((st) => saveDraft(st, t('defaultSite', { n: fmtNum(st.jobs.length + 1, lang) })))}>
          <Icon n={s.editingId ? 'check' : 'plus'} /> {s.editingId ? t('updateItem') : t('addToSite')}
        </button>
        {s.editingId && (
          <button class="btn ghost" onClick={() => set(cancelEdit)}><Icon n="close" /> {t('cancelEdit')}</button>
        )}
      </div>

      <JobPanel onPreview={props.onPreview} onQuote={props.onQuote} goRates={props.goRates} />
    </div>
  );
}

function UnitToggle() {
  const { s, set, t } = useApp();
  return (
    <div class="unit-toggle">
      <Chips value={s.settings.unit} onChange={(u) => set((st) => ({ ...st, settings: { ...st.settings, unit: u } }))}
        options={[{ v: 'ftin', label: t('unitFtIn'), testid: 'unit-ftin' }, { v: 'm', label: t('unitM'), testid: 'unit-m' }]} />
    </div>
  );
}

function WallForm({ d, setDraft }: { d: WallItem; setDraft: SetDraft }) {
  const { t, lang, unit } = useApp();
  const thicks: WallThick[] = ['half', 'one', 'oneHalf'];
  return (
    <>
      <DimInput id="wall-L" label={t('length')} mm={d.L} unit={unit} onChange={(L) => setDraft({ L })} />
      <DimInput id="wall-H" label={t('height')} mm={d.H} unit={unit} onChange={(H) => setDraft({ H })} />
      <Chips label={t('thickness')} value={d.thick} onChange={(thick) => setDraft({ thick, mortarSand: thick === 'half' ? 4 : 6 })}
        options={thicks.map((k) => ({ v: k, label: fmtInch(THICK_INCH[k], lang), sub: t(('thick_' + k) as Key), testid: 'thick-' + k }))} />
      <Openings ops={d.openings} onChange={(fn) => setDraft((cur) => ({ openings: fn((cur as WallItem).openings ?? []) }))} />
      <RatioChips value={d.mortarSand} onChange={(mortarSand) => setDraft({ mortarSand })} />
    </>
  );
}

function RatioChips({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { t, lang } = useApp();
  const opts = [3, 4, 5, 6];
  if (!opts.includes(value)) opts.push(value);
  return (
    <Chips label={t('mortar')} value={value} onChange={onChange}
      options={opts.map((r) => ({ v: r, label: fmtNum(1, lang) + ':' + fmtNum(r, lang, 1) }))} />
  );
}

function PlasterForm({ d, setDraft }: { d: PlasterItem; setDraft: SetDraft }) {
  const { t, lang, unit } = useApp();
  return (
    <>
      <DimInput id="pl-L" label={t('length')} mm={d.L} unit={unit} onChange={(L) => setDraft({ L })} />
      <DimInput id="pl-H" label={t('height')} mm={d.H} unit={unit} onChange={(H) => setDraft({ H })} />
      <Chips label={t('sides')} value={d.sides} onChange={(sides) => setDraft({ sides })}
        options={[{ v: 1, label: t('side1') }, { v: 2, label: t('side2') }]} />
      <Chips label={t('plasterT')} value={d.t} onChange={(tt) => setDraft({ t: tt })}
        options={[12, 15, 20].map((mm) => ({ v: mm, label: fmtNum(mm, lang) + ' ' + t('u_mmShort'), sub: mm === 12 ? '½"' : mm === 20 ? '¾"' : '⅝"' }))} />
      <Openings ops={d.openings} onChange={(fn) => setDraft((cur) => ({ openings: fn((cur as WallItem).openings ?? []) }))} />
      <RatioChips value={d.mortarSand} onChange={(mortarSand) => setDraft({ mortarSand })} />
    </>
  );
}

function SlabForm({ d, setDraft }: { d: SlabItem; setDraft: SetDraft }) {
  const { t, lang, unit } = useApp();
  const mixes: [number, number, number][] = [[1, 3, 6], [1, 2, 4], [1, 1.5, 3]];
  const mixSub: Record<string, string | undefined> = { '1:3:6': t('mixSub_pcc'), '1:1.5:3': t('mixSub_roof') };
  const isStd = mixes.some((m) => m.join() === d.mix.join());
  const [custom, setCustom] = useState(!isStd);
  const thickOpts = [2, 3, 4, 4.5, 5, 6].map((i) => ({ v: Math.round(i * 25.4 * 10) / 10, label: fmtInch(i, lang), testid: 'slab-t-' + i }));
  const tIsStd = thickOpts.some((o) => Math.abs(o.v - d.t) < 0.5);
  return (
    <>
      <DimInput id="sl-L" label={t('length')} mm={d.L} unit={unit} onChange={(L) => setDraft({ L })} />
      <DimInput id="sl-W" label={t('width')} mm={d.W} unit={unit} onChange={(W) => setDraft({ W })} />
      {unit === 'ftin' ? (
        <Chips label={t('thickness')} value={tIsStd ? thickOpts.find((o) => Math.abs(o.v - d.t) < 0.5)!.v : -1}
          onChange={(v) => v > 0 && setDraft({ t: v })} options={thickOpts} />
      ) : (
        <DimInput id="sl-T" label={t('thickness')} mm={d.t} unit={unit} inchOnly onChange={(tt) => setDraft({ t: tt })} />
      )}
      <Chips label={t('mix')} value={custom ? 'c' : d.mix.join(':')}
        onChange={(v) => {
          if (v === 'c') { setCustom(true); return; }
          setCustom(false);
          setDraft({ mix: v.split(':').map(Number) as [number, number, number] });
        }}
        options={[...mixes.map((m) => ({ v: m.join(':'), label: m.map((x) => fmtNum(x, lang, 1)).join(':'), sub: mixSub[m.join(':')] })), { v: 'c', label: t('mixCustom') }]} />
      {custom && (
        <div class="mix-custom">
          {[0, 1, 2].map((i) => (
            <NumInput id={'mix' + i} value={d.mix[i]} label={[t('cement'), t('sand'), t('aggregate')][i]} suffix={[t('cement'), t('sand'), t('aggregate')][i]} dec={2}
              onChange={(n) => { const m = [...d.mix] as [number, number, number]; m[i] = n; setDraft({ mix: m }); }} />
          ))}
        </div>
      )}
    </>
  );
}

function Openings({ ops, onChange: change }: { ops: Opening[]; onChange: (fn: (o: Opening[]) => Opening[]) => void }) {
  const { t, lang, unit } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const add = (key: string) => change((ops) => {
    const p = OPENING_PRESETS.find((x) => x.key === key)!;
    const same = ops.find((o) => o.preset === key && Math.abs(o.w - presetMm(p).w) < 1 && Math.abs(o.h - presetMm(p).h) < 1);
    if (same) return ops.map((o) => (o === same ? { ...o, count: o.count + 1 } : o));
    return [...ops, { id: uid(), preset: key, ...presetMm(p), count: 1 }];
  });
  const patch = (id: string, p: Partial<Opening>) => change((ops) => ops.map((o) => (o.id === id ? { ...o, ...p } : o)));
  return (
    <div class="openings">
      <div class="dim-label">{t('openings')} <small>{t('openingsHint')}</small></div>
      <div class="presets">
        {OPENING_PRESETS.map((p) => (
          <button type="button" class="preset" data-testid={'op-' + p.key} onClick={() => add(p.key)}>
            <Icon n="minus" size={16} />
            <b>{t(('op_' + p.key) as Key)}</b>
            <small>{fmtNum(p.w[0], lang)}{p.w[1] ? '½' : ''}×{fmtNum(p.h[0], lang)}{p.h[1] ? '½' : ''}</small>
          </button>
        ))}
      </div>
      {ops.length > 0 && (
        <ul class="op-list">
          {ops.map((o) => (
            <li key={o.id}>
              <div class="op-row">
                <button type="button" class="op-name" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
                  <b>{t(('op_' + o.preset) as Key)}</b>
                  <span>{fmtLenShort(o.w)} × {fmtLenShort(o.h)}</span>
                  <Icon n="edit" size={16} />
                </button>
                <div class="stepper">
                  <button type="button" aria-label={t('less')} onClick={() => (o.count <= 1 ? change((ops) => ops.filter((x) => x.id !== o.id)) : patch(o.id, { count: o.count - 1 }))}>
                    <Icon n={o.count <= 1 ? 'trash' : 'minus'} size={18} />
                  </button>
                  <output data-testid={'opcount-' + o.preset}>{fmtNum(o.count, lang)}</output>
                  <button type="button" aria-label={t('more')} onClick={() => patch(o.id, { count: o.count + 1 })}><Icon n="plus" size={18} /></button>
                </div>
              </div>
              {open === o.id && (
                <div class="op-edit">
                  <DimInput id={'ow' + o.id} label={t('width')} mm={o.w} unit={unit} onChange={(w) => patch(o.id, { w })} />
                  <DimInput id={'oh' + o.id} label={t('height')} mm={o.h} unit={unit} onChange={(h) => patch(o.id, { h })} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  function fmtLenShort(mm: number) {
    return fmtLen(mm, lang, unit);
  }
}

function Result({ item, onPreview, goRates }: { item: Item; onPreview: (w: WallItem) => void; goRates: () => void }) {
  const { s, t, lang, unit, a } = useApp();
  if (isDraftEmpty(item)) {
    return <section class="card result empty" data-testid="result-empty"><p>{t(item.kind === 'slab' ? 'emptySlabHint' : 'emptyHint')}</p></section>;
  }
  const m = estimateItem(item, a);
  const o = toOrder(m, a);
  const c = costOrder(o, s.prices);
  const over = item.kind === 'wall' ? estimateWall(item, a).overOpen : item.kind === 'plaster' ? estimatePlaster(item, a).overOpen : false;
  let area = '';
  if (item.kind === 'wall') {
    const r = estimateWall(item, a);
    area = unit === 'm' ? fmtNum(r.netM2, lang, 2) + ' ' + t('u_m2') : fmtNum(m2ToSqft(r.netM2), lang, 1) + ' ' + t('u_sqft');
  } else if (item.kind === 'plaster') {
    const r = estimatePlaster(item, a);
    area = unit === 'm' ? fmtNum(r.areaM2, lang, 2) + ' ' + t('u_m2') : fmtNum(m2ToSqft(r.areaM2), lang, 1) + ' ' + t('u_sqft');
  } else {
    const r = estimateSlab(item, a);
    area = unit === 'm' ? fmtNum(r.wetM3, lang, 2) + ' ' + t('u_m3') : fmtNum(r.wetM3 * 35.3147, lang, 1) + ' ' + t('u_cft');
  }
  const areaLabel = item.kind === 'slab' ? t('concreteVol', { n: area }) : t('netArea', { n: area });
  return (
    <section class="card result" aria-live="polite" data-testid="result">
      {over && <p class="warn">{t('overOpen')}</p>}
      {item.kind === 'wall' && (
        <div class="hero">
          <div class="hero-num" data-testid="bricks">{fmtNum(o.bricks, lang)}</div>
          <div class="hero-unit">{t('bricks')} <small>{t('u_piece')}</small></div>
          <div class="hero-sub">{t('wasteIncl', { n: fmtNum(a.brickWastePct, lang, 1) })} · {t('withoutWaste', { n: fmtNum(Math.round(m.bricks), lang) })}</div>
        </div>
      )}
      <dl class="qty">
        <div><dt>{t('cement')}</dt><dd data-testid="bags"><b>{fmtNum(o.cementBags, lang)}</b> {t('u_bag')}</dd></div>
        <div><dt>{t('sand')}</dt><dd><b>{fmtNum(o.sandCft, lang, 1)}</b> {t('u_cft')} <small>{fmtNum(o.sandTipper, lang, 2)} {t('u_tipper')}</small></dd></div>
        {o.aggM3 > 0 && <div><dt>{t('aggregate')}</dt><dd><b>{fmtNum(o.aggCft, lang, 1)}</b> {t('u_cft')} <small>{fmtNum(o.aggTipper, lang, 2)} {t('u_tipper')}</small></dd></div>}
      </dl>
      <div class="result-foot">
        <span class="area">{areaLabel}</span>
        {c.missingRates.length === c.lines.length ? (
          <button class="link" onClick={goRates}>{t('noRates')}</button>
        ) : (
          <span class="money" data-testid="item-cost">{fmtMoney(c.total, lang)}</span>
        )}
      </div>
      {item.kind === 'wall' && !over && (
        <button class="btn ghost wide" data-testid="view3d" onClick={() => onPreview(item)}><Icon n="cube" /> {t('view3d')}</button>
      )}
    </section>
  );
}

function JobPanel({ onPreview, onQuote, goRates }: { onPreview: (w: WallItem) => void; onQuote: () => void; goRates: () => void }) {
  const { s, set, t, lang, unit, a } = useApp();
  const job = currentJob(s);
  const [confirm, setConfirm] = useState<string | null>(null);
  const items = job?.items ?? [];
  const jc = job ? costJob(job, s.prices, a) : null;
  return (
    <section class="card job" data-testid="job">
      <h2><Icon n="site" /> {t('siteItems')}{job && <span class="job-name"> — {job.name}</span>}</h2>
      {items.length === 0 ? (
        <p class="muted">{t('noItems')}</p>
      ) : (
        <ol class="items">
          {items.map((it) => {
            const d = describeItem(it, lang, unit);
            const o = toOrder(estimateItem(it, a), a);
            return (
              <li key={it.id} class={s.editingId === it.id ? 'editing' : ''}>
                <div class="it-main">
                  <b>{d.title}</b>
                  <span class="muted">{d.dims}</span>
                  <span class="it-qty">
                    {it.kind === 'wall' && <>{t('bricks')} {fmtNum(o.bricks, lang)} · </>}
                    {t('cement')} {fmtNum(o.cementBags, lang)} {t('u_bag')}
                  </span>
                </div>
                <div class="it-actions">
                  <button class="btn sm icon" aria-label={t('edit')} title={t('edit')} onClick={() => { set((st) => editItem(st, it.id)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon n="edit" size={20} /></button>
                  {it.kind === 'wall' && <button class="btn sm" data-testid="item-3d" onClick={() => onPreview(it)}><Icon n="cube" size={18} /> {t('short3d')}</button>}
                  {it.kind === 'wall' && <button class="btn sm" onClick={() => { set((st) => plasterFromWall(st, it.id)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon n="plaster" size={18} /> {t('plasterThis')}</button>}
                  {confirm === it.id ? (
                    <button class="btn sm danger" onClick={() => { set((st) => removeItem(st, it.id)); setConfirm(null); }}><Icon n="trash" size={18} /> {t('yesDelete')}</button>
                  ) : (
                    <button class="btn sm icon" aria-label={t('delete')} title={t('delete')} onClick={() => setConfirm(it.id)}><Icon n="trash" size={20} /></button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {job && jc && items.length > 0 && (
        <div class="totals">
          <Chips label={t('labourMode')} value={job.labourMode ?? 'days'}
            onChange={(m) => set((st) => updateJob(st, job.id, { labourMode: m }))}
            options={(['days', 'sqft', 'thousand'] as const).map((m) => ({ v: m, label: t(('lm_' + m) as Key), testid: 'lm-' + m }))} />
          {(job.labourMode ?? 'days') === 'days' ? (
            <div class="labour">
              <span>{t('labourDays')}</span>
              <NumInput id="labour-days" value={job.labourDays} dec={1} suffix={t('u_day')} label={t('labourDays')}
                onChange={(n) => set((st) => updateJob(st, job.id, { labourDays: n }))} />
            </div>
          ) : (
            <div class="contract">
              <MoneyField id="contract-rate" label={t(job.labourMode === 'sqft' ? 'contractRate_sqft' : 'contractRate_thousand')} paisa={job.contractRate ?? 0}
                onChange={(p) => set((st) => updateJob(st, job.id, { contractRate: p }))} />
              <p class="muted" data-testid="labour-basis">{job.labourMode === 'sqft'
                ? t('basisSqft', { n: fmtNum(labourBasis(job, a).sqft, lang, 1) })
                : t('basisBricks', { n: fmtNum(Math.round(labourBasis(job, a).bricks), lang) })}</p>
            </div>
          )}
          <table class="lines">
            <tbody>
              {jc.costing.lines.map((l) => (
                <tr>
                  <th>{t(l.key === 'bricks' ? 'bricks' : l.key)}</th>
                  <td>{fmtNum(l.qty, lang, l.unit === 'tipper' || l.unit === 'thousand' ? 2 : 1)} {t(('u_' + l.unit) as Key)}</td>
                  <td class="amt">{l.rate > 0 ? fmtMoney(l.amount, lang) : <button class="link" onClick={goRates}>{t('noRates')}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div class="subtot"><span>{t('materialTotal')}</span><b>{fmtMoney(jc.costing.materialTotal, lang)}</b></div>
          <div class="subtot"><span>{t('labourTotal')}</span><b data-testid="labour-total">{fmtMoney(jc.costing.labourTotal, lang)}</b></div>
          <div class="grand"><span>{t('jobTotal')}</span><b data-testid="job-total">{fmtMoney(jc.costing.total, lang)}</b></div>
          <button class="btn primary big" data-testid="make-quote" onClick={onQuote}><Icon n="share" /> {t('makeQuote')}</button>
        </div>
      )}
    </section>
  );
}

/** Thumb-height strip above the bottom bar: the answer stays in view while typing. */
function LiveBar({ item }: { item: Item }) {
  const { s, t, lang, a } = useApp();
  const [resultVisible, setResultVisible] = useState(false);
  const empty = isDraftEmpty(item);
  useEffect(() => {
    const el = document.querySelector('[data-testid=result]');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setResultVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [empty]);
  if (empty || resultVisible) return null;
  const o = toOrder(estimateItem(item, a), a);
  const c = costOrder(o, s.prices);
  return (
    <button class="livebar" data-testid="livebar" onClick={() => document.querySelector('[data-testid=result]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
      {item.kind === 'wall' && <span><b>{fmtNum(o.bricks, lang)}</b> {t('bricks')}</span>}
      <span><b>{fmtNum(o.cementBags, lang)}</b> {t('u_bag')}</span>
      {c.total > 0 && <span class="lb-money">{fmtMoney(c.total, lang)}</span>}
    </button>
  );
}
