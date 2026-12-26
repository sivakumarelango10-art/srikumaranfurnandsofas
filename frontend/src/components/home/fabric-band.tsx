'use client';

import Image from 'next/image';
import * as m from 'motion/react-m';
import { useState } from 'react';
import { TextLink } from '@/components/ui/text-link';
import type { Material, MediaAsset } from '@/types/domain';

/** The band is made of the photograph, so a fabric needs one to appear here. */
export type PicturedMaterial = Material & { texture: MediaAsset };

/** Choosing a fabric fills the full width of the page with it. */
export function FabricBand({ materials }: { materials: PicturedMaterial[] }) {
  const [first] = materials;
  const [selected, setSelected] = useState(first?.slug);
  // The old fabric stays visible until the new photograph has loaded.
  const [shown, setShown] = useState(first?.slug);
  const [requested, setRequested] = useState(() => new Set(first ? [first.slug] : []));

  const material = materials.find(({ slug }) => slug === selected);
  if (!material) return null;

  const prepare = (slug: string) => setRequested((slugs) => (slugs.has(slug) ? slugs : new Set(slugs).add(slug)));

  return (
    <section aria-labelledby="fabrics" className="relative isolate bg-teal md:flex md:min-h-[58rem] md:items-end">
      <div className="relative h-[24rem] overflow-hidden md:absolute md:inset-0 md:-z-10 md:h-auto">
        {materials
          .filter(({ slug }) => requested.has(slug))
          .map(({ slug, texture }) => (
            <m.div
              key={slug}
              className="absolute inset-0"
              aria-hidden={slug !== shown}
              initial={false}
              animate={{ opacity: slug === shown ? 1 : 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            >
              <Image
                src={texture.url}
                alt={texture.altText}
                fill
                sizes="100vw"
                className="object-cover"
                ref={(img) => {
                  if (img?.complete && slug === selected && slug !== shown) setShown(slug);
                }}
                onLoad={() => slug === selected && setShown(slug)}
              />
            </m.div>
          ))}
      </div>
      <div className="bg-ivory px-5 py-14 sm:px-12 md:ml-[max(0rem,(100vw-86rem)/2)] md:w-[27rem] md:py-16">
        <h2 id="fabrics" className="type-title">
          Then choose how it feels
        </h2>
        <fieldset className="mt-8">
          <legend className="sr-only">Fabric</legend>
          {materials.map(({ slug, name }) => (
            <label
              key={slug}
              onPointerEnter={() => prepare(slug)}
              className="flex min-h-12 cursor-pointer items-center type-option text-stone transition-colors duration-200 hover:text-teal has-checked:text-teal has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal"
            >
              <input
                type="radio"
                name="fabric"
                value={slug}
                checked={slug === selected}
                onChange={() => {
                  prepare(slug);
                  setSelected(slug);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="h-px w-0 bg-gold transition-[width,margin] duration-300 ease-settle peer-checked:mr-4 peer-checked:w-10"
              />
              {name}
            </label>
          ))}
        </fieldset>
        <div aria-live="polite" className="mt-8 min-h-36 text-stone">
          {material.description && <p>{material.description}</p>}
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {material.variants.map((variant) => (
              <li key={variant.id} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-6 border border-teal/20"
                  style={{ backgroundColor: variant.swatchHex }}
                />
                {variant.name}
              </li>
            ))}
          </ul>
        </div>
        <TextLink href="/materials">Compare the fabrics</TextLink>
      </div>
    </section>
  );
}
