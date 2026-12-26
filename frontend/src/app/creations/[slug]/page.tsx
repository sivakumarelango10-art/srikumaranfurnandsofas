import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ViewTransition } from 'react';
import { describeCreation } from '@/components/creations/creation-card';
import { BackLink } from '@/components/ui/back-link';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { Photo } from '@/components/ui/photo';
import { getCreations, getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

type Props = PageProps<'/creations/[slug]'>;

const findCreation = async (params: Props['params']) => {
  const [{ slug }, projects] = await Promise.all([params, getCreations()]);
  return projects.find((project) => project.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findCreation(params);
  return {
    title: project.title,
    description: project.description ?? describeCreation(project),
    alternates: { canonical: `/creations/${project.slug}` },
    openGraph: { images: [{ url: project.coverImage.url, alt: project.coverImage.altText }] },
  };
}

export default async function CreationPage({ params }: Props) {
  const [project, { whatsappNumber }] = await Promise.all([findCreation(params), getSiteContent()]);
  const [first, ...others] = project.photos;
  return (
    <>
      <article className="pb-24">
        <header className="shell pt-2 pb-10 md:pt-8">
          <BackLink href="/creations" className="text-stone hover:text-teal">
            All creations
          </BackLink>
          <h1 className="mt-4 type-page">{project.title}</h1>
          <p className="mt-4 text-lead text-stone">{describeCreation(project)}</p>
        </header>
        {first && (
          <ViewTransition name={`creation-${project.slug}`} share="travel" default="none">
            <Photo image={first} sizes="100vw" className="aspect-[4/3] md:aspect-[21/10]" priority />
          </ViewTransition>
        )}
        {project.description && <p className="shell mt-12 text-lead whitespace-pre-line">{project.description}</p>}
        {others.length > 0 && (
          <ul className="shell mt-12 grid gap-8 md:grid-cols-2">
            {others.map((photo) => (
              <li key={photo.id}>
                <Photo image={photo} sizes="(min-width: 48rem) 45vw, 100vw" className="aspect-[4/3]" />
              </li>
            ))}
          </ul>
        )}
      </article>
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
