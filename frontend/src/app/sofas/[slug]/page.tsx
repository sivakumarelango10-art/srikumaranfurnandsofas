import type { Metadata } from 'next';
import { ViewTransition } from 'react';
import { EnquiryDialog } from '@/components/enquiry/enquiry-dialog';
import { DesignCard } from '@/components/sofas/design-card';
import { Gallery } from '@/components/sofas/gallery';
import { BackLink } from '@/components/ui/back-link';
import { ButtonLink } from '@/components/ui/button-link';
import { SiteLink } from '@/components/ui/site-link';
import { designs, type StartingDesign } from '@/content/designs';
import { designPicture } from '@/content/pictures';
import { shapeStories } from '@/content/shapes';
import { getModel, getSiteContent } from '@/lib/api';
import { describeDesign, designToQuery, fabrics, fabricSlugs, shapes } from '@/lib/sofa/options';
import type { MediaAsset } from '@/types/domain';

type Props = PageProps<'/sofas/[slug]'>;
const findDesign = (slug: string) => designs.find((design) => design.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const design = findDesign(slug);
  const { name, description, image } = design
    ? { ...design, image: designPicture(design, 'corner') }
    : await getModel(slug).then((model) => ({ ...model, image: model.coverImage }));
  return {
    title: name,
    description: description ?? undefined,
    alternates: { canonical: `/sofas/${slug}` },
    openGraph: image ? { images: [{ url: image.url, alt: image.altText }] } : undefined,
  };
}

function Details({ rows }: { rows: { label: string; value: string }[] }) {
  if (rows.length === 0) return null;
  return (
    <dl className="mt-8">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-6 border-t border-teal/20 py-3">
          <dt className="text-stone">{label}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface LayoutProps {
  slug: string;
  name: string;
  description: string | null;
  crumb: { href: string; label: string };
  photos: MediaAsset[];
  design?: StartingDesign;
  children: React.ReactNode;
}

function SofaLayout({ slug, name, description, crumb, photos, design, children }: LayoutProps) {
  return (
    <>
      <div className="shell">
        <BackLink href={crumb.href} className="text-stone hover:text-teal">
          {crumb.label}
        </BackLink>
      </div>
      <div className="grid gap-y-10 pb-24 lg:shell lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-14 lg:pt-4">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ViewTransition name={`sofa-${slug}`} share="travel" default="none">
            <div>
              <Gallery photos={photos} design={design?.design} name={name} />
            </div>
          </ViewTransition>
        </div>
        <div className="max-lg:shell lg:pt-6">
          <h1 className="type-heading">{name}</h1>
          {description && <p className="mt-5 max-w-[34rem] text-lead whitespace-pre-line text-stone">{description}</p>}
          {children}
        </div>
      </div>
    </>
  );
}

function DesignPage({ design, whatsappNumber }: { design: StartingDesign; whatsappNumber: string }) {
  const { slug, name, description, design: sofa } = design;
  const shape = shapeStories.find((story) => story.slug === sofa.shape)!;
  const { width, side } = shapes[sofa.shape];
  const rows = describeDesign(sofa);
  const similar = [
    ...designs.filter((other) => other !== design && other.design.shape === sofa.shape),
    ...designs.filter((other) => other.design.shape !== sofa.shape),
  ].slice(0, 3);
  return (
    <>
      <SofaLayout
        slug={slug}
        name={name}
        description={description}
        crumb={{ href: `/sofas/category/${sofa.shape}`, label: shape.title }}
        photos={[designPicture(design, 'corner'), designPicture(design, 'front')]}
        design={design}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={`/visualiser?${designToQuery(sofa)}`} tone="teal">
            Change size and fabric
          </ButtonLink>
          <EnquiryDialog whatsappNumber={whatsappNumber} subject={name} choices={rows} path={`/sofas/${slug}`} tone="outline">
            Ask about this sofa
          </EnquiryDialog>
        </div>
        <h2 className="mt-14 type-title">As drawn</h2>
        <Details rows={rows} />
        <p className="mt-4 text-stone">
          You can try widths from {width.min} to {width.max} cm{side && `, and sides from ${side.min} to ${side.max} cm`}. If your room needs something else, ask us.
        </p>
        <h2 className="mt-14 type-title">See it in another fabric</h2>
        <ul className="mt-5 flex flex-wrap gap-x-6">
          {fabricSlugs.map((fabric) => (
            <li key={fabric}>
              <SiteLink
                href={`/visualiser?${designToQuery({ ...sofa, fabric, colour: fabrics[fabric].colours[0].slug })}`}
                className="inline-flex min-h-11 min-w-11 items-center underline decoration-1 underline-offset-8 hover:decoration-gold hover:decoration-2"
              >
                {fabrics[fabric].name}
              </SiteLink>
            </li>
          ))}
        </ul>
        <p className="mt-10 border-t border-teal/20 pt-5 text-stone">These pictures are 3D drawings, not photographs. Colours vary between screens.</p>
      </SofaLayout>
      <section aria-labelledby="similar" className="bg-linen section-space">
        <div className="shell">
          <h2 id="similar" className="type-heading">
            You may also like
          </h2>
          <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((other, index) => (
              <li key={other.slug} className={index === 2 ? 'sm:hidden lg:block' : ''}>
                <DesignCard design={other} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 90vw" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export default async function SofaPage({ params }: Props) {
  const { slug } = await params;
  const { whatsappNumber } = await getSiteContent();
  const design = findDesign(slug);
  if (design) return <DesignPage design={design} whatsappNumber={whatsappNumber} />;

  const model = await getModel(slug);
  const shape = shapeStories.find((story) => story.slug === model.categorySlug);
  const photos = model.photos.length > 0 ? model.photos : model.coverImage ? [model.coverImage] : [];
  return (
    <SofaLayout
      slug={slug}
      name={model.name}
      description={model.description}
      crumb={shape ? { href: `/sofas/category/${shape.slug}`, label: shape.title } : { href: '/sofas', label: 'All sofas' }}
      photos={photos}
    >
      <div className="mt-8">
        <EnquiryDialog
          whatsappNumber={whatsappNumber}
          subject={`${model.name} (${model.referenceCode})`}
          choices={[]}
          path={`/sofas/${slug}`}
          productId={model.id}
          referenceCode={model.referenceCode}
          tone="teal"
        >
          Ask about this sofa
        </EnquiryDialog>
      </div>
      <Details rows={[{ label: 'Reference', value: model.referenceCode }, ...model.details]} />
      {model.fabrics.length > 0 && (
        <>
          <h2 className="mt-14 type-title">Fabrics for this sofa</h2>
          <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">
            {model.fabrics.map(({ id, name, colour, hex }) => (
              <li key={id} className="flex min-h-14 items-center gap-4 border-t border-teal/20">
                {hex && <span aria-hidden="true" className="size-8 shrink-0" style={{ backgroundColor: hex }} />}
                {[name, colour?.toLowerCase()].filter(Boolean).join(', ')}
              </li>
            ))}
          </ul>
        </>
      )}
    </SofaLayout>
  );
}
