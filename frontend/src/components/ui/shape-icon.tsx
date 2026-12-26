import type { ShapeSlug } from '@/lib/sofa/options';

/** The sofa seen from above, the way it would be drawn on a floor plan. Back edge at the top. */
const plans: Record<ShapeSlug, string> = {
  'two-seater': 'M10 9h28v15H10zM10 14h28M15 14v10M33 14v10M24 14v10',
  'three-seater': 'M4 9h40v15H4zM4 14h40M9 14v10M39 14v10M19 14v10M29 14v10',
  'l-shaped': 'M4 5h40v26H30V19H4zM4 10h35v21M9 10v9M19.5 10v9M30 10v9h9',
  'u-shaped': 'M3 4h42v27H32V18H16v13H3zM8 31V9h32v22M8 18h8V9M40 18h-8V9M24 9v9',
  recliner: 'M15 5h18v18H15zM15 10h18M19 10v13M29 10v13M19 23h10v8H19z',
  designer: 'M4 25C9 9 39 9 44 25L36 29C31 20 17 20 12 29zM7 26C13 13 35 13 41 26',
};

export function ShapeIcon({ shape, className = '' }: { shape: ShapeSlug; className?: string }) {
  return (
    <svg viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={plans[shape]} />
    </svg>
  );
}
