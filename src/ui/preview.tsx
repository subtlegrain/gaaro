import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Icon } from './icons';
import type { WallItem } from '../core/types';
import { layoutWall } from '../core/wallLayout';
import { elevationSvg, previewMode } from '../core/elevationSvg';
import { describeItem, fmtLen } from '../core/describe';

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
  const layout = layoutWall(item, a);
  const d = describeItem(item, lang, unit);
  useEffect(() => {
    if (mode !== 'loading') return;
    let dispose: (() => void) | null = null;
    let alive = true;
    import('../preview3d')
      .then((m) => {
        if (!alive || !host.current) return;
        dispose = m.mountWall(host.current, layout);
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
      {mode === 'svg' ? (
        <div class="stage svg" data-mode="svg"
          dangerouslySetInnerHTML={{ __html: elevationSvg(layout, { length: fmtLen(item.L, lang, unit), height: fmtLen(item.H, lang, unit), title: d.title }) }} />
      ) : (
        <div class="stage" data-mode={mode} ref={host}>{mode === 'loading' && <p class="loading">{t('loading3d')}</p>}</div>
      )}
      <div class="sheet-foot">
        {mode === 'svg' ? <p>{t('svgFallback')}</p> : <p>{t('previewHint')}</p>}
        {layout.openings.length > 0 && <p class="muted">{t('previewNote')}</p>}
        {mode === '3d' && <p class="dims-3d"><b>{fmtLen(item.L, lang, unit)}</b> × <b>{fmtLen(item.H, lang, unit)}</b></p>}
      </div>
    </div>
  );
}
