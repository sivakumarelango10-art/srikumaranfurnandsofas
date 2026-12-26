import { business } from '@/content/business';
import { getSiteContent } from '@/lib/api';
import { navigation } from '@/lib/navigation';
import { Logo } from './logo';
import { NavLink } from './nav-link';

export async function SiteFooter() {
  const { contact, foundedYear } = await getSiteContent();
  const link = 'inline-flex min-h-11 items-center underline-offset-8 hover:underline';

  return (
    <footer className="bg-teal-deep text-ivory">
      <div className="shell grid gap-14 py-20 md:grid-cols-12">
        <div className="md:col-span-12 lg:col-span-6">
          <Logo on="dark" size="large" foundedYear={foundedYear} />
        </div>
        <nav aria-label="Footer" className="md:col-span-5 lg:col-span-2">
          <ul>
            {navigation.map(({ href, label }) => (
              <li key={href}>
                <NavLink href={href} className="inline-flex min-h-11 min-w-11 items-center">
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <address className="not-italic md:col-span-7 lg:col-span-4">
          {contact.addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
          <div className="mt-4 grid justify-items-start">
            <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={link}>
              {contact.phone}
            </a>
            {contact.email && (
              <a href={`mailto:${contact.email}`} className={link}>
                {contact.email}
              </a>
            )}
            <a href={business.directions} target="_blank" rel="noopener noreferrer" className={link}>
              Get directions
              <span className="sr-only"> (opens Google Maps in a new tab)</span>
            </a>
          </div>
        </address>
      </div>
      <div className="shell pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-ivory/80">
        <p className="max-w-[46rem]">
          The sofas pictured on this site are 3D drawings of designs, unless they are marked as photographs. Colours vary between screens, so please see a
          real fabric sample before you decide.
        </p>
      </div>
    </footer>
  );
}
