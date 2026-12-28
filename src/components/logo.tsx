/** Three slabs, each shifted: a stack that also reads as an S. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
      <path d="M11 4h18v7H11zM3 12.5h26v7H3zM3 21h18v7H3z" />
    </svg>
  );
}
