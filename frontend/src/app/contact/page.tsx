import type { Metadata } from 'next';
import { MeasuringGuide } from '@/components/contact/measuring-guide';
import { OpeningHours } from '@/components/contact/opening-hours';
import { EnquiryButton } from '@/components/ui/button-link';
import { business } from '@/content/business';
import { getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Call or WhatsApp Sri Kumaran Furn and Sofas, or visit us on Pannimadai Road, Kurudampalayam. Address, directions and opening hours.',
  alternates: { canonical: '/contact' },
};

const map = [
  { href: business.directions, label: 'Get directions' },
  { href: business.googleListing, label: 'See us on Google Maps' },
];

export default async function ContactPage() {
  const { contact, whatsappNumber } = await getSiteContent();
  const enquiry = getEnquiryLink(whatsappNumber);
  const link = 'inline-flex min-h-12 items-center underline decoration-1 underline-offset-8 hover:decoration-gold hover:decoration-2';

  return (
    <>
      <div className="shell pt-14 pb-24 md:pt-20">
        <h1 className="max-w-[14ch] type-page">Talk to us about a sofa</h1>
        <div className="mt-14 grid gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-12">
          <section aria-labelledby="reach" className="lg:col-span-4">
            <h2 id="reach" className="type-title">
              Call or write
            </h2>
            <div className="mt-4 grid justify-items-start gap-2 text-lead">
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={link}>
                {contact.phone}
              </a>
              {contact.email && (
                <a href={`mailto:${contact.email}`} className={`${link} wrap-anywhere`}>
                  {contact.email}
                </a>
              )}
              {enquiry.external && <EnquiryButton link={enquiry} tone="teal" />}
            </div>
          </section>
          <section aria-labelledby="visit" className="lg:col-span-4">
            <h2 id="visit" className="type-title">
              Visit us
            </h2>
            <address className="mt-5 text-lead not-italic">
              {contact.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <ul className="mt-3 flex flex-wrap gap-x-6">
              {map.map(({ href, label }) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
                    {label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="hours" className="md:col-span-2 lg:col-span-4">
            <h2 id="hours" className="mb-5 type-title">
              Opening hours
            </h2>
            {contact.openingHours ? <p className="text-lead whitespace-pre-line">{contact.openingHours}</p> : <OpeningHours />}
          </section>
        </div>
      </div>
      <MeasuringGuide />
    </>
  );
}
