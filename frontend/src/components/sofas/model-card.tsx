import { Photo } from '@/components/ui/photo';
import { SiteLink } from '@/components/ui/site-link';
import type { SofaModelSummary } from '@/types/domain';

/** A finished model from the backend, with its photograph. */
export function ModelCard({ model, sizes }: { model: SofaModelSummary; sizes: string }) {
  return (
    <SiteLink href={`/sofas/${model.slug}`} className="group block">
      {model.coverImage ? (
        <Photo image={model.coverImage} sizes={sizes} className="aspect-[4/3]" />
      ) : (
        <p className="grid aspect-[4/3] place-items-center bg-linen text-stone">Photo to follow</p>
      )}
      <h3 className="mt-4 text-lead font-medium link-title">{model.name}</h3>
      <p className="text-stone">
        {[model.categoryName, `reference ${model.referenceCode}`].filter(Boolean).join(', ')}
      </p>
    </SiteLink>
  );
}
