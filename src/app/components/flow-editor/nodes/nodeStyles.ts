export const nodeColors = {
  start: {
    bg: '#1f2937',
    border: '#374151',
    text: '#ffffff',
    handle: '#6b7280',
    badge: 'START',
  },
  greeting: {
    bg: '#f0fdf4',
    border: '#16a34a',
    text: '#15803d',
    handle: '#16a34a',
    badge: 'SALUTARE',
  },
  question: {
    bg: '#eff6ff',
    border: '#2563eb',
    text: '#1d4ed8',
    handle: '#2563eb',
    badge: 'INTREBARE',
  },
  message: {
    bg: '#fffbeb',
    border: '#d97706',
    text: '#b45309',
    handle: '#d97706',
    badge: 'MESAJ',
  },
  condition: {
    bg: '#faf5ff',
    border: '#7c3aed',
    text: '#6d28d9',
    handle: '#7c3aed',
    badge: 'CONDITIE',
  },
  end: {
    bg: '#f9fafb',
    border: '#6b7280',
    text: '#374151',
    handle: '#6b7280',
    badge: 'SFARSIT',
  },
} as const;

export const baseNodeStyle: React.CSSProperties = {
  borderRadius: 8,
  borderWidth: 2,
  borderStyle: 'solid',
  padding: '8px 12px',
  minWidth: 180,
  fontSize: 13,
  fontFamily: 'inherit',
};
