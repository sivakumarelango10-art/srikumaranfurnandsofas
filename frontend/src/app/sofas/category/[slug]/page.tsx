import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogueSection } from '@/components/sofas/catalogue-section';
import { BackLink } from '@/components/ui/back-link';
import { ButtonLink } from '@/components/ui/button-link';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { ShapeIcon } from '@/components/ui/shape-icon';
import { SiteLink } from '@/components/ui/site-link';
import { getModels, getShapes, getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';
import { designToQuery, shapes as options, startingDesign } from '@/lib/sofa/options';

type Props = PageProps<'/sofas/category/[slug]'>;

const findShape = async ({ params }: Pick<Props, 'params'>) => {
  const [{ slug }, shapes] = await Promise.all([params, getShapes()]);
  const shape = shapes.find((s) => s.slug === slug);
  if (!shape) notFound();
  return { shape, others: shapes.filter((s) => s.slug !== slug) };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { shape } = await findShape(props);
  return { title: shape.title, description: `${shape.description} Made to your size and fabric.`, alternates: { canonical: `/sofas/category/${shape.slug}` } };
}

export default async function CategoryPage(props: Props) {
  const { shape, others } = await findShape(props);
  const [models, { whatsappNumber }] = await Promise.all([getModels(shape.slug), getSiteContent()]);
  const { width, side } = options[shape.slug];
  return (
    <>
      <section className="shell grid items-end gap-10 pt-2 pb-16 md:grid-cols-12 md:pt-8">
        <div className="md:col-span-8">
          <BackLink href="/sofas" className="mb-6 text-stone hover:text-teal">
            All sofas
          </BackLink>
          <h1 className="type-page">{shape.title}</h1>
          <p className="mt-6 max-w-[36rem] text-lead text-stone">
            {shape.description} The design tool draws them from {width.min} to {width.max} cm wide
            {side && `, with sides from ${side.min} to ${side.max} cm`}.
          </p>
        </div>
        <div className="md:col-span-4 md:justify-self-end">
          <ButtonLink href={`/visualiser?${designToQuery(startingDesign(shape.slug))}`} tone="teal">
            Design one in 3D
          </ButtonLink>
        </div>
      </section>
      <CatalogueSection offered={[shape.slug]} models={models} shape={shape.slug} />
      <nav aria-label="Other shapes" className="shell pb-28">
        <h2 className="type-title">Other shapes</h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-5">
          {others.map(({ slug, name }) => (
            <li key={slug} className="border-t border-teal/25">
              <SiteLink href={`/sofas/category/${slug}`} className="group flex min-h-20 items-center gap-4 py-4">
                <ShapeIcon shape={slug} className="h-8 text-gold" />
                <span className="link-title">{name}</span>
              </SiteLink>
            </li>
          ))}
        </ul>
      </nav>
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
