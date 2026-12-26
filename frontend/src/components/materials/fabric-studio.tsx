'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import { SofaView } from '@/components/three/sofa-view';
import { ButtonLink } from '@/components/ui/button-link';
import { designToQuery, fabrics, type FabricSlug, fabricSlugs, findColour, startingDesign } from '@/lib/sofa/options';

/** One sofa, every cloth: the quickest way to feel the difference between them on a screen. */
export function FabricStudio() {
  const [fabric, setFabric] = useState<FabricSlug>('velvet');
  const [colour, setColour] = useState('teal');
  const name = useId();
  const chosen = findColour(fabric, colour);
  const design = startingDesign('three-seater', { fabric, colour: chosen.slug, leg: 'brass' });
  const focus = 'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal';

  return (
    <section aria-labelledby="try" className="bg-linen">
      <div className="mx-auto grid max-w-[96rem] items-center lg:grid-cols-[minmax(0,1fr)_26rem]">
        <SofaView
          design={design}
          label={`Three-seater sofa in ${chosen.name.toLowerCase()} ${fabrics[fabric].name.toLowerCase()}. Drag to turn it.`}
          poster={<Image src="/images/soft-arm-three-seater-corner.webp" alt="" fill sizes="(min-width: 64rem) 65vw, 100vw" className="object-cover" />}
          className="h-[20rem] sm:h-[30rem] lg:h-[40rem]"
        />
        <div className="px-5 pb-14 sm:px-12 lg:px-0 lg:pr-12 lg:pb-0">
          <h2 id="try" className="type-title">
            Try them on a sofa
          </h2>
          <fieldset className="mt-6">
            <legend className="sr-only">Fabric</legend>
            <div className="flex flex-wrap gap-x-5 lg:grid lg:gap-0">
              {fabricSlugs.map((slug) => (
                <label
                  key={slug}
                  className={`${focus} flex min-h-11 min-w-11 cursor-pointer items-center text-lead text-stone underline-offset-8 transition-colors duration-200 hover:text-teal has-checked:text-teal has-checked:underline has-checked:decoration-gold`}
                >
                  <input type="radio" name={`${name}-fabric`} checked={slug === fabric} onChange={() => setFabric(slug)} className="sr-only" />
                  {fabrics[slug].name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-6">
            <legend>Colour: {chosen.name}</legend>
            <div className="mt-2 -ml-1 flex flex-wrap gap-2">
              {fabrics[fabric].colours.map(({ slug, name: label, hex }) => (
                <label key={slug} className={`${focus} cursor-pointer border border-transparent p-1 hover:border-gold/60 has-checked:border-teal`}>
                  <input type="radio" name={`${name}-colour`} checked={slug === chosen.slug} onChange={() => setColour(slug)} className="sr-only" />
                  <span className="block size-10" style={{ backgroundColor: hex }} />
                  <span className="sr-only">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-8">
            <ButtonLink href={`/visualiser?${designToQuery(design)}`} tone="teal">
              Continue with this fabric
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
