import { EnquiryButton } from '@/components/ui/button-link';
import { SiteLink } from '@/components/ui/site-link';
import { getSiteContent } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';
import { navigation } from '@/lib/navigation';
import { HeaderFrame } from './header-frame';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { NavLink } from './nav-link';

export async function SiteHeader() {
  const { whatsappNumber, contact, foundedYear } = await getSiteContent();
  const enquiry = getEnquiryLink(whatsappNumber);

  return (
    <HeaderFrame>
      <div className="shell flex h-20 items-center justify-between gap-8 lg:h-24">
        <SiteLink href="/">
          <Logo on="light" foundedYear={foundedYear} />
          <span className="sr-only">, home</span>
        </SiteLink>
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-7">
            {navigation.map(({ href, label }) => (
              <li key={href}>
                <NavLink href={href} className="inline-flex min-h-12 min-w-11 items-center">
                  {label}
                </NavLink>
              </li>
            ))}
            <li>
              <EnquiryButton link={enquiry} tone="teal" />
            </li>
          </ul>
        </nav>
        <MobileMenu
          logo={<Logo on="dark" foundedYear={foundedYear} />}
          enquiry={
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <EnquiryButton link={enquiry} tone="champagne" />
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-12 items-center">
                Call {contact.phone}
              </a>
            </div>
          }
        />
      </div>
    </HeaderFrame>
  );
}
