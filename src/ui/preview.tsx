import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Icon } from './icons';
import type { WallItem } from '../core/types';
import { layoutWall } from '../core/wallLayout';
import { elevationSvg, previewMode } from '../core/elevationSvg';
import { describeItem, fmtLen } from '../core/describe';
import { estimateWall } from '../core/estimate';
import { fmtNum } from '../core/format';

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function PreviewSheet({ item, onClose }: { item: WallItem; onClose: () => void }) {
  const { t, lang, unit, a } = useApp();
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'loading' | '3d' | 'svg'>(previewMode(hasWebGL()) === '3d' ? 'loading' : 'svg');
  const [course, setCourse] = useState<{ k: number; m: number } | null>(null);
  const view = useRef<{ highlight: (c: number | null) => number } | null>(null);
  const layout = useMemo(() => layoutWall(item, a), [item, a]);
  const d = describeItem(item, lang, unit);
  const lenTxt = fmtLen(item.L, lang, unit), hTxt = fmtLen(item.H, lang, unit);
  const nCourses = Math.ceil(item.H / (a.brickH + a.joint) - 1e-9);
  const nBricks = Math.round(estimateWall(item, a).bricks);
  useEffect(() => {
    if (mode !== 'loading') return;
    let dispose: (() => void) | null = null;
    let alive = true;
    import('../preview3d')
      .then((m) => {
        if (!alive || !host.current) return;
        const v = m.mountWall(host.current, layout, { length: lenTxt, height: hTxt }, (c) => {
          const front = v.highlight(c);
          setCourse(c === null ? null : { k: c + 1, m: front });
        });
        view.current = v;
        dispose = v.dispose;
        setMode('3d');
      })
      .catch(() => alive && setMode('svg'));
    return () => { alive = false; dispose?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div class="sheet" role="dialog" aria-modal="true" aria-label={t('previewTitle')} data-testid="preview">
      <div class="sheet-head">
        <div><b>{d.title}</b><small>{d.dims}</small></div>
        <button class="btn sm" onClick={onClose} data-testid="close-preview"><Icon n="close" size={18} /> {t('close')}</button>
      </div>
      <div class="stage-wrap">
      {mode === 'svg' ? (
        <div class="stage svg" data-mode="svg" data-testid="stage"
          dangerouslySetInnerHTML={{ __html: elevationSvg(layout, { length: fmtLen(item.L, lang, unit), height: fmtLen(item.H, lang, unit), title: d.title }) }} />
      ) : (
        <div class="stage" data-mode={mode} ref={host}>{mode === 'loading' && <p class="loading">{t('loading3d')}</p>}</div>
      )}
      <div class="stage-chips" aria-live="polite">
        <span class="schip" data-testid="chip-dims">{t('dimsChip', { l: lenTxt, h: hTxt })}</span>
        <span class="schip" data-testid="chip-courses">{t('coursesChip', { n: fmtNum(nCourses, lang) })}</span>
        <span class="schip strong" data-testid="chip-bricks">{t('bricksChip', { n: fmtNum(nBricks, lang) })}</span>
        {course && <span class="schip gold" data-testid="chip-course">{t('courseInfo', { k: fmtNum(course.k, lang), m: fmtNum(course.m, lang) })}</span>}
      </div>
      </div>
      <div class="sheet-foot">
        {mode === 'svg' ? <p>{t('svgFallback')}</p> : <p>{t('previewHint')}</p>}
        {mode === '3d' && <p class="muted">{t('tapCourse')}</p>}
        {layout.openings.length > 0 && <p class="muted">{t('previewNote')}</p>}
      </div>
    </div>
  );
}
