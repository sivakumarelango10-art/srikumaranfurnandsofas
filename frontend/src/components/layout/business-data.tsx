import { business, openingTimes } from '@/content/business';
import { getSiteContent } from '@/lib/api';
import { siteUrl } from '@/lib/config';

/** Tells search engines who and where the business is. */
export async function BusinessData() {
  const { contact, foundedYear } = await getSiteContent();
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    url: siteUrl().href,
    image: new URL('/images/hero-wide.webp', siteUrl()).href,
    telephone: contact.phone,
    foundingDate: String(foundedYear),
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.town,
      addressRegion: business.address.state,
      postalCode: business.address.postcode,
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', ...business.position },
    hasMap: business.googleListing,
    openingHoursSpecification: openingTimes.map(({ day, opens, closes }) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: day, opens, closes })),
  };
  // "<" is escaped so that no text in the data can close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll('<', '\\u003c') }} />;
}
