import { Suspense } from 'react';
import { designs } from '@/content/designs';
import type { ShapeSlug } from '@/lib/sofa/options';
import type { SofaModelSummary } from '@/types/domain';
import { Catalogue } from './catalogue';
import { DesignCard } from './design-card';
import { ModelCard } from './model-card';

const SIZES = '(min-width: 86rem) 26rem, (min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 90vw';

interface CatalogueSectionProps {
  offered: ShapeSlug[];
  models: SofaModelSummary[];
  shape?: ShapeSlug;
}

/** Photographed models first, once there are any, then the designs to start from. */
export function CatalogueSection({ offered, models, shape }: CatalogueSectionProps) {
  const items = designs
    .filter(({ design }) => offered.includes(design.shape) && (!shape || design.shape === shape))
    .map((design, index) => ({
      slug: design.slug,
      shape: design.design.shape,
      fabric: design.design.fabric,
      card: <DesignCard design={design} sizes={SIZES} priority={index === 0 && models.length === 0} />,
    }));
  return (
    <>
      {models.length > 0 && (
        <section aria-labelledby="models" className="shell pb-20">
          <h2 id="models" className="type-title">
            Sofas we have photographed
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {models.map((model) => (
              <li key={model.id}>
                <ModelCard model={model} sizes={SIZES} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="designs" className="shell pb-28">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <h2 id="designs" className="type-title">
            Designs to start from
          </h2>
          <p className="max-w-[34rem] text-stone">Drawn in 3D, not photographed. Any of them can change size, shape and fabric.</p>
        </div>
        <Suspense fallback={<p className="min-h-svh text-stone">Loading the designs</p>}>
          <Catalogue items={items} offered={offered} shape={shape} />
        </Suspense>
      </section>
    </>
  );
}
