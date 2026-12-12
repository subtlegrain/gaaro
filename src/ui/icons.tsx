// Small stroke icons, drawn for this app. Each sits beside a word, never alone.
const P: Record<string, string> = {
  wall: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19',
  plaster: 'M4 15l9-9 5 5-9 9H4zM13 6l2-2 5 5-2 2',
  slab: 'M2 15l10-5 10 5-10 5zM2 15v2l10 5 10-5v-2',
  site: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  rate: 'M7 4h10M7 8h10M7 4c5 0 5 8 0 8l8 8',
  rules: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  share: 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7',
  print: 'M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  download: 'M12 3v12M7 10l5 5 5-5M5 19h14',
  upload: 'M12 15V3M7 8l5-5 5 5M5 19h14',
  text: 'M5 5h14M12 5v14',
  lang: 'M4 5h9M8.5 3v2M6 5c0 5 3 8 7 9M11 5c-1 4-3 7-7 9M13 21l4-9 4 9M14.5 18h5'
};

export function Icon(props: { n: keyof typeof P | string; size?: number }) {
  const s = props.size ?? 22;
  return (
    <svg class="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={P[props.n] ?? ''} />
    </svg>
  );
}
