import type { Metadata } from 'next';
import { OnGoogle } from '@/components/home/on-google';
import { ButtonLink } from '@/components/ui/button-link';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { GoldRule } from '@/components/ui/gold-rule';
import { Photo } from '@/components/ui/photo';
import { business, services } from '@/content/business';
import { pictures } from '@/content/pictures';
import { getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

export const metadata: Metadata = {
  title: 'About us',
  description: `Sri Kumaran Furn and Sofas is a family business in Kurudampalayam, near Coimbatore. We have made and remade sofas since ${business.foundedYear}.`,
  alternates: { canonical: '/about' },
};

const choices = [
  { name: 'Shape', detail: 'From a two-seater to a sofa that wraps around the room.' },
  { name: 'Size', detail: 'Built to the space you measure, not to a fixed list.' },
  { name: 'Fabric', detail: 'Woven, looped, brushed or leather. Touch a real sample before you decide.' },
  { name: 'Colour', detail: 'Picked to sit with your walls, floor and light.' },
];

export default async function AboutPage() {
  const { foundedYear, whatsappNumber } = await getSiteContent();
  return (
    <>
      <section className="shell pt-14 pb-16 md:pt-20 md:pb-20">
        <h1 className="max-w-[13ch] type-page">Making sofas since {foundedYear}</h1>
        <p className="mt-8 max-w-[38rem] text-lead text-stone">
          Sri Kumaran Furn and Sofas is a family business in Kurudampalayam, near Coimbatore. We make sofas from scratch for people who need a
          particular size, shape or fabric, and we make old sofas good again.
        </p>
      </section>
      <Photo image={pictures.leather} sizes="100vw" className="aspect-[4/3] md:aspect-[21/9]" priority />
      <section className="shell section-space grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <GoldRule />
          <h2 className="mt-8 type-heading">What we do</h2>
        </div>
        <dl className="md:col-span-7">
          {services.map(({ name, detail }) => (
            <div key={name} className="grid gap-x-8 gap-y-1 border-t border-teal/25 py-7 sm:grid-cols-[13rem_1fr] sm:items-baseline">
              <dt className="type-title">{name}</dt>
              <dd className="text-lead text-stone">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="decide" className="bg-linen">
        <div className="mx-auto grid max-w-[96rem] md:grid-cols-2">
          <Photo image={pictures.curved} sizes="(min-width: 96rem) 48rem, (min-width: 48rem) 50vw, 100vw" className="aspect-[4/5] md:aspect-auto md:min-h-[48rem]" />
          <div className="flex flex-col justify-center px-5 py-16 sm:px-12 lg:px-20">
            <h2 id="decide" className="type-heading">
              Four things you decide
            </h2>
            <dl className="mt-8 grid gap-6">
              {choices.map(({ name, detail }) => (
                <div key={name}>
                  <dt className="font-medium">{name}</dt>
                  <dd className="text-stone">{detail}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10">
              <ButtonLink href="/visualiser" tone="teal">
                Design your sofa
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
      <OnGoogle />
      <EnquiryBand enquiry={getEnquiryLink(whatsappNumber)} />
    </>
  );
}
