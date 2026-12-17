const PATHS = {
  dashboard: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z',
  application: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  documents: 'M3 6h6l2 2h10v11H3zM3 11h18',
  offer: 'M12 3l2 2h3v3l2 3-2 3v3h-3l-2 3-2-3H7v-3l-2-3 2-3V5h3zM9 11l2 2 4-4',
  payment: 'M3 6h18v12H3zM12 9a3 3 0 100 6 3 3 0 000-6z',
  help: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9.5 9.5a2.5 2.5 0 113.5 2.3c-.7.4-1 1-1 1.7M12 17h.01',
  message: 'M4 4h16v13H8l-4 4z',
  upload: 'M6 3h8l4 4v14H6zM14 3v4h4M12 18v-7M9 13l3-3 3 3',
  warning: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  check: 'M5 12l5 5 9-10',
  'circle-check': 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6',
  'arrow-left': 'M19 12H5M11 6l-6 6 6 6',
  printer: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  bank: 'M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18',
  bell: 'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4',
}

export default function Icon({ name }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
      fill={name === 'dashboard' ? 'currentColor' : 'none'}
      stroke={name === 'dashboard' ? 'none' : 'currentColor'}
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  )
}
