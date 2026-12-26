import type { Metadata } from 'next';
import { CreationCard } from '@/components/creations/creation-card';
import { OnGoogle } from '@/components/home/on-google';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { Photo } from '@/components/ui/photo';
import { TextLink } from '@/components/ui/text-link';
import { business } from '@/content/business';
import { pictures } from '@/content/pictures';
import { getCreations, getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

export const metadata: Metadata = {
  title: 'Our creations',
  description: 'Sofas made and remade for customers around Coimbatore.',
  alternates: { canonical: '/creations' },
};

export default async function CreationsPage() {
  const [projects, { whatsappNumber }] = await Promise.all([getCreations(), getSiteContent()]);
  return (
    <>
      <section className="shell pt-14 pb-14 md:pt-20">
        <h1 className="type-page">Our creations</h1>
        <p className="mt-6 max-w-[36rem] text-lead text-stone">
          {projects.length > 0
            ? 'Photographs of sofas we have finished and delivered.'
            : 'We keep this page for real photographs of sofas we have finished. For now, you can find photos on our Google page.'}
        </p>
        {projects.length === 0 && (
          <a href={business.googleListing} target="_blank" rel="noopener noreferrer" className="button button-teal mt-8">
            See the photos on Google
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </section>
      {projects.length > 0 ? (
        <ul className="shell grid gap-x-8 gap-y-16 pb-20 md:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id}>
              <CreationCard project={project} sizes="(min-width: 48rem) 45vw, 100vw" />
            </li>
          ))}
        </ul>
      ) : (
        <section aria-labelledby="two-ways" className="bg-linen section-space">
          <div className="shell">
            <h2 id="two-ways" className="type-heading">
              Two ways to begin
            </h2>
            <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
              <div>
                <Photo image={pictures.seat} sizes="(min-width: 48rem) 45vw, 100vw" className="aspect-[4/3]" />
                <h3 className="mt-5 type-title">A new sofa</h3>
                <p className="mt-2 max-w-[30rem] text-stone">Draw it here in 3D, or send us a picture of one you like and the size of your room.</p>
                <TextLink href="/visualiser">Design your sofa</TextLink>
              </div>
              <div>
                <Photo image={pictures.arm} sizes="(min-width: 48rem) 45vw, 100vw" className="aspect-[4/3]" />
                <h3 className="mt-5 type-title">A sofa you already have</h3>
                <p className="mt-2 max-w-[30rem] text-stone">Send us a photo of it. We can change the fabric, the filling or the shape.</p>
                <TextLink href="/contact">Ask about your sofa</TextLink>
              </div>
            </div>
          </div>
        </section>
      )}
      <OnGoogle />
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
