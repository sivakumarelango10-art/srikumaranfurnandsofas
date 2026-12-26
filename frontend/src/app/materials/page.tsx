import type { Metadata } from 'next';
import { FabricStudio } from '@/components/materials/fabric-studio';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { Photo } from '@/components/ui/photo';
import { SiteLink } from '@/components/ui/site-link';
import { getMaterials, getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';
import { designToQuery, fabrics, type FabricSlug, fabricSlugs, findColour, startingDesign } from '@/lib/sofa/options';
import type { Material, MaterialColour } from '@/types/domain';

export const metadata: Metadata = {
  title: 'Fabrics',
  description: 'Velvet, chenille, bouclé, linen, leather, leatherette and suede for sofas: how they feel, how to care for them, and how they look on a sofa in 3D.',
  alternates: { canonical: '/materials' },
};

const isDrawn = (slug: string): slug is FabricSlug => (fabricSlugs as string[]).includes(slug);

/** A link to the same cloth and colour in 3D, where the 3D view knows both. */
function inThreeD(material: Material, { name }: MaterialColour): string | null {
  if (!isDrawn(material.slug)) return null;
  const slug = name.toLowerCase().replaceAll(' ', '-');
  if (!fabrics[material.slug].colours.some((colour) => colour.slug === slug)) return null;
  return `/visualiser?${designToQuery(startingDesign('l-shaped', { fabric: material.slug, colour: findColour(material.slug, slug).slug }))}`;
}

function Swatch({ material, colour }: { material: Material; colour: MaterialColour }) {
  const href = inThreeD(material, colour);
  const inside = (
    <>
      <span aria-hidden="true" className="block h-16 transition-[height] duration-400 ease-settle group-hover:h-20" style={{ backgroundColor: colour.swatchHex }} />
      <span className="mt-2 block text-sm">{colour.name}</span>
    </>
  );
  return (
    <li className="flex min-h-28 w-20 items-end">
      {href ? (
        <SiteLink href={href} className="group block w-full">
          {inside}
          <span className="sr-only"> {material.name.toLowerCase()}, see it on a sofa in 3D</span>
        </SiteLink>
      ) : (
        <span className="group block w-full">{inside}</span>
      )}
    </li>
  );
}

export default async function MaterialsPage() {
  const [materials, { whatsappNumber }] = await Promise.all([getMaterials(), getSiteContent()]);
  return (
    <>
      <section className="shell pt-14 pb-14 md:pt-20">
        <h1 className="type-page">Fabrics</h1>
        <p className="mt-6 max-w-[36rem] text-lead text-stone">
          The cloth decides how a sofa feels and how it ages. Here is what each one is like to live with. Ask us which colours we can get now.
        </p>
      </section>
      <FabricStudio />
      <ul className="section-space">
        {materials.map((material, index) => (
          <li key={material.id} className="border-t border-teal/20 first:border-t-0">
            <article id={material.slug} className={`mx-auto grid max-w-[96rem] items-stretch md:grid-cols-2 ${index % 2 ? 'md:[&>:first-child]:order-2' : ''}`}>
              {material.texture ? (
                <Photo image={material.texture} sizes="(min-width: 96rem) 48rem, (min-width: 48rem) 50vw, 100vw" className="aspect-[4/3] md:aspect-auto md:min-h-[34rem]" />
              ) : (
                <div />
              )}
              <div className="flex flex-col justify-center px-5 py-12 sm:px-12 lg:px-20">
                <h2 className="type-heading">{material.name}</h2>
                {material.description && <p className="mt-4 max-w-[30rem] text-lead text-stone">{material.description}</p>}
                {material.care && (
                  <p className="mt-4 max-w-[30rem] text-stone">
                    <strong className="font-medium text-teal">Looking after it. </strong>
                    {material.care}
                  </p>
                )}
                {material.variants.length === 0 && <p className="mt-6">Ask us which colours we have now.</p>}
                <ul aria-label={`Colours in ${material.name.toLowerCase()}`} className="mt-6 flex flex-wrap gap-3">
                  {material.variants.map((colour) => (
                    <Swatch key={colour.id} material={material} colour={colour} />
                  ))}
                </ul>
              </div>
            </article>
          </li>
        ))}
      </ul>
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
