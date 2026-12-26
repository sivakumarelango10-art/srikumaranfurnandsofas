import { ViewTransition } from 'react';
import { Photo } from '@/components/ui/photo';
import { SiteLink } from '@/components/ui/site-link';
import type { CustomerProject } from '@/types/domain';

/** For example "L-shaped, rust velvet". Leaves out anything the project does not record. */
export const describeCreation = ({ categoryName, materialName, colourName }: CustomerProject) =>
  [categoryName, [colourName, materialName].filter(Boolean).join(' ').toLowerCase()].filter(Boolean).join(', ');

export function CreationCard({ project, sizes }: { project: CustomerProject; sizes: string }) {
  return (
    <SiteLink href={`/creations/${project.slug}`} className="group block">
      <ViewTransition name={`creation-${project.slug}`} share="travel" default="none">
        <Photo image={project.coverImage} sizes={sizes} className="aspect-[4/3]" />
      </ViewTransition>
      <h3 className="mt-4 type-title link-title">{project.title}</h3>
      <p className="mt-1 text-stone">{describeCreation(project)}</p>
    </SiteLink>
  );
}
