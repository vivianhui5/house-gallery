export function LockIcon({ size = 18, stroke = 1.6, open = false }: { size?: number; stroke?: number; open?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="square">
      <rect x="5" y="11" width="14" height="10" />
      <path d={open ? 'M8 11V7a4 4 0 0 1 8 0' : 'M8 11V7a4 4 0 0 1 8 0v4'} />
    </svg>
  )
}

export function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg aria-hidden="true" width="24" height="48" viewBox="0 0 14 28" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d={dir === 'left' ? 'M12 2 2 14l10 12' : 'M2 2l10 12L2 26'} />
    </svg>
  )
}

export function GripIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <rect x="2" y="3" width="10" height="1.5" />
      <rect x="2" y="6.25" width="10" height="1.5" />
      <rect x="2" y="9.5" width="10" height="1.5" />
    </svg>
  )
}
