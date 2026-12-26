'use client';

import { SiteLink } from './site-link';

interface BackLinkProps {
  href: string;
  /** Returns to the page the visitor came from. The address is then only used when they came from outside the site. */
  toPrevious?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** One step back up the site. */
export function BackLink({ href, toPrevious = false, className = '', children }: BackLinkProps) {
  return (
    <SiteLink
      href={href}
      onClick={(event) => {
        const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
        // Only counts pages of this site. A browser without it follows the address.
        if (!toPrevious || newTab || !('navigation' in window && window.navigation.canGoBack)) return;
        event.preventDefault();
        window.history.back();
      }}
      className={`group inline-flex min-h-12 items-center gap-2 ${className}`}
    >
      <svg viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="h-3.5">
        <path d="M8.5 1 1.5 8l7 7" />
      </svg>
      <span className="link-title">{children}</span>
    </SiteLink>
  );
}
