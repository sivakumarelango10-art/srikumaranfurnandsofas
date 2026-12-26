'use client';

import * as m from 'motion/react-m';
import { AnimatePresence } from 'motion/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useId } from 'react';
import { ShapeIcon } from '@/components/ui/shape-icon';
import { TextLink } from '@/components/ui/text-link';
import { fabrics, type FabricSlug, shapes, type ShapeSlug } from '@/lib/sofa/options';

interface CatalogueProps {
  /** Every design, already drawn, with what it can be filtered by. */
  items: { slug: string; shape: ShapeSlug; fabric: FabricSlug; card: React.ReactNode }[];
  offered: ShapeSlug[];
  /** Set where the page is about one shape. */
  shape?: ShapeSlug;
}

const EveryShape = () => (
  <svg viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="h-8">
    <path d="M12 6h10v10H12zM26 6h10v10H26zM12 20h10v10H12zM26 20h10v10H26z" />
  </svg>
);

export function Catalogue({ items, offered, shape: fixedShape }: CatalogueProps) {
  const name = useId();
  const pathname = usePathname();
  const query = useSearchParams();
  const shape = fixedShape ?? offered.find((slug) => slug === query.get('shape')) ?? null;
  const inFabrics = [...new Set(items.filter((item) => !shape || item.shape === shape).map(({ fabric }) => fabric))];
  const fabric = inFabrics.find((slug) => slug === query.get('fabric')) ?? null;
  const shown = items.filter((item) => (!shape || item.shape === shape) && (!fabric || item.fabric === fabric));

  const set = (key: 'shape' | 'fabric', value: string | null) => {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value);
    else next.delete(key);
    // Changing the shape may leave a fabric that none of its designs use.
    if (key === 'shape' && fabric && value && !items.some((item) => item.shape === value && item.fabric === fabric)) next.delete('fabric');
    window.history.replaceState(null, '', next.size ? `${pathname}?${next}` : pathname);
  };
  const option =
    'cursor-pointer transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal';

  return (
    <>
      <div className="grid gap-8 border-y border-teal/25 py-6">
        {!fixedShape && (
          <fieldset>
            <legend className="sr-only">Shape</legend>
            <div className="-mx-1 grid grid-cols-4 gap-1 sm:flex sm:flex-wrap">
              {[null, ...offered].map((slug) => (
                <label
                  key={slug ?? 'all'}
                  className={`${option} flex min-h-20 flex-col items-center justify-end gap-1 px-1 pb-2 text-center text-sm text-stone sm:px-3 sm:text-base hover:text-teal has-checked:bg-teal has-checked:text-ivory sm:min-w-28`}
                >
                  <input type="radio" name={`${name}-shape`} checked={shape === slug} onChange={() => set('shape', slug)} className="sr-only" />
                  {slug ? <ShapeIcon shape={slug} className="h-8" /> : <EveryShape />}
                  {slug ? shapes[slug].name : 'Every shape'}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <fieldset>
            <legend className="sr-only">Fabric</legend>
            <div className="flex flex-wrap gap-x-6">
              {[null, ...inFabrics].map((slug) => (
                <label
                  key={slug ?? 'all'}
                  className={`${option} flex min-h-11 min-w-11 items-center underline-offset-8 hover:underline has-checked:underline has-checked:decoration-gold`}
                >
                  <input type="radio" name={`${name}-fabric`} checked={fabric === slug} onChange={() => set('fabric', slug)} className="sr-only" />
                  {slug ? fabrics[slug].name : 'Any fabric'}
                </label>
              ))}
            </div>
          </fieldset>
          <p role="status" className="text-stone tabular-nums">
            {shown.length === 1 ? '1 design' : `${shown.length} designs`}
          </p>
        </div>
      </div>
      {shown.length === 0 && (
        <p className="mt-10 max-w-[34rem] text-lead text-stone">
          We have not drawn a design like this yet. <TextLink href="/visualiser">Draw your own in 3D</TextLink>
        </p>
      )}
      <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map(({ slug, card }) => (
            <m.li key={slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {card}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
