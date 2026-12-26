import type { Metadata } from 'next';
import { CatalogueSection } from '@/components/sofas/catalogue-section';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { getModels, getShapes, getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

export const metadata: Metadata = {
  title: 'Sofas',
  description: 'L-shaped, U-shaped, curved, two and three-seater sofas and recliners, made to your size and fabric in Coimbatore.',
  alternates: { canonical: '/sofas' },
};

export default async function SofasPage() {
  const [shapes, models, { whatsappNumber }] = await Promise.all([getShapes(), getModels(), getSiteContent()]);
  return (
    <>
      <section className="shell pt-14 pb-14 md:pt-20">
        <h1 className="type-page">Sofas</h1>
        <p className="mt-6 max-w-[36rem] text-lead text-stone">Pick one that is close to what you have in mind. We make it to fit your room.</p>
      </section>
      <CatalogueSection offered={shapes.map(({ slug }) => slug)} models={models} />
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
