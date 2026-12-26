'use client';

import { usePathname } from 'next/navigation';
import { SiteLink } from '@/components/ui/site-link';

/** Knows when its page, or one beneath it, is open. */
export function NavLink({ href, className = '', onClick, children }: { href: string; className?: string; onClick?: () => void; children: React.ReactNode }) {
  const pathname = usePathname();
  const here = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <SiteLink href={href} onClick={onClick} aria-current={pathname === href ? 'page' : here ? 'true' : undefined} className={`nav-link ${className}`}>
      {children}
    </SiteLink>
  );
}
