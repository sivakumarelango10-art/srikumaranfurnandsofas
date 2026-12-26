import Image from 'next/image';
import type { MediaAsset } from '@/types/domain';

interface PhotoProps {
  image: MediaAsset;
  sizes: string;
  /** Sets the shape of the frame, for example aspect-[4/3]. */
  className: string;
  priority?: boolean;
}

export function Photo({ image, sizes, className, priority = false }: PhotoProps) {
  return (
    <div className={`relative overflow-hidden bg-linen ${className}`}>
      <Image src={image.url} alt={image.altText} fill sizes={sizes} preload={priority} className="object-cover" />
    </div>
  );
}
