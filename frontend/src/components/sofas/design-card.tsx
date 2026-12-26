import Image from 'next/image';
import { ViewTransition } from 'react';
import { SiteLink } from '@/components/ui/site-link';
import type { StartingDesign } from '@/content/designs';
import { designPicture } from '@/content/pictures';
import { fabrics, findColour, shapes } from '@/lib/sofa/options';

/** A design in a list. Pointing at it turns the sofa to face you. */
export function DesignCard({ design, sizes, priority = false }: { design: StartingDesign; sizes: string; priority?: boolean }) {
  const { slug, name, design: sofa } = design;
  const [corner, front] = [designPicture(design, 'corner'), designPicture(design, 'front')];
  return (
    <SiteLink href={`/sofas/${slug}`} className="group block">
      <ViewTransition name={`sofa-${slug}`} share="travel" default="none">
        <div className="relative aspect-[4/3] overflow-hidden bg-linen">
          <Image src={corner.url} alt={corner.altText} fill sizes={sizes} preload={priority} className="object-cover" />
          <Image
            src={front.url}
            alt=""
            fill
            sizes={sizes}
            className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:hover)]:block"
          />
        </div>
      </ViewTransition>
      <h3 className="mt-4 text-lead font-medium link-title">{name}</h3>
      <p className="text-stone">
        {shapes[sofa.shape].name}, {findColour(sofa.fabric, sofa.colour).name.toLowerCase()} {fabrics[sofa.fabric].name.toLowerCase()}
      </p>
    </SiteLink>
  );
}
