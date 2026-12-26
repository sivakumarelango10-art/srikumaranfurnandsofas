import { Photo } from '@/components/ui/photo';
import { SiteLink } from '@/components/ui/site-link';
import { TextLink } from '@/components/ui/text-link';
import { designs } from '@/content/designs';
import { designPicture, pictures } from '@/content/pictures';
import type { shapeStories } from '@/content/shapes';

type Shape = (typeof shapeStories)[number];

function Tile({ shape, large = false }: { shape: Shape; large?: boolean }) {
  const design = designs.find(({ slug }) => slug === shape.pictured)!;
  return (
    <SiteLink href={`/sofas/category/${shape.slug}`} className="group block">
      <Photo
        image={large ? pictures.corner : designPicture(design, 'corner')}
        sizes={large ? '100vw' : '(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 90vw'}
        className={large ? 'aspect-[4/3] md:aspect-[2/1]' : 'aspect-[4/3]'}
      />
      <h3 className="mt-4 type-title link-title">{shape.name}</h3>
      <p className="mt-1 text-stone">{shape.description}</p>
    </SiteLink>
  );
}

export function Shapes({ shapes }: { shapes: Shape[] }) {
  const [first, ...others] = shapes;
  if (!first) return null;
  return (
    <section aria-labelledby="shapes" className="shell section-space">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="shapes" className="type-heading">
          Start with the shape
        </h2>
        <TextLink href="/sofas">See every design</TextLink>
      </div>
      <div className="mt-12">
        <Tile shape={first} large={first.slug === 'l-shaped'} />
      </div>
      <ul className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((shape, index) => (
          <li key={shape.slug} className={index === others.length - 1 && others.length % 3 === 2 ? 'lg:col-span-1' : ''}>
            <Tile shape={shape} />
          </li>
        ))}
        {others.length % 3 === 2 && (
          <li className="flex flex-col justify-between gap-8 bg-teal p-8 text-ivory sm:col-span-2 lg:col-span-1">
            <p className="type-title">Not one of these? Send us a photo or a sketch.</p>
            <SiteLink href="/contact" className="w-fit underline decoration-champagne decoration-1 underline-offset-8 hover:decoration-2">
              Talk to us
            </SiteLink>
          </li>
        )}
      </ul>
    </section>
  );
}
