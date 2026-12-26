'use client';

import Image from 'next/image';
import { useState } from 'react';
import { SofaView } from '@/components/three/sofa-view';
import type { SofaDesign } from '@/lib/sofa/options';
import type { MediaAsset } from '@/types/domain';

interface GalleryProps {
  photos: MediaAsset[];
  /** Adds a view that can be turned around. */
  design?: SofaDesign;
  name: string;
}

export function Gallery({ photos, design, name }: GalleryProps) {
  const [shown, setShown] = useState<number | '3d'>(0);
  const photo = photos[shown === '3d' ? 0 : shown];
  if (!photo) {
    return (
      <p className="grid aspect-[4/3] place-items-center bg-linen px-8 text-center text-lead text-stone">
        We have not photographed this sofa yet. Ask us about it and we will describe it to you.
      </p>
    );
  }
  const tab = 'relative h-16 w-22 overflow-hidden border border-transparent transition-colors duration-200 hover:border-gold aria-pressed:border-teal sm:h-20 sm:w-28';
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden bg-linen">
        {shown === '3d' && design ? (
          <SofaView
            design={design}
            label={`${name} in 3D. Drag to turn it.`}
            poster={<Image src={photo.url} alt="" fill sizes="(min-width: 64rem) 58vw, 100vw" className="object-cover" />}
            className="h-full"
          />
        ) : (
          <Image key={photo.id} src={photo.url} alt={photo.altText} fill sizes="(min-width: 64rem) 58vw, 100vw" preload={shown === 0} className="object-cover" />
        )}
      </div>
      {(photos.length > 1 || design) && (
        <div role="group" aria-label={`Views of ${name}`} className="mt-3 flex flex-wrap gap-3 px-5 lg:px-0">
          {photos.map((picture, index) => (
            <button key={picture.id} type="button" aria-pressed={shown === index} aria-label={`Picture ${index + 1} of ${photos.length}`} onClick={() => setShown(index)} className={tab}>
              <Image src={picture.url} alt="" fill sizes="7rem" className="object-cover" />
            </button>
          ))}
          {design && (
            <button type="button" aria-pressed={shown === '3d'} onClick={() => setShown('3d')} className={`${tab} w-auto! bg-teal px-5 font-medium text-ivory aria-pressed:border-gold`}>
              Turn it in 3D
            </button>
          )}
        </div>
      )}
    </div>
  );
}
