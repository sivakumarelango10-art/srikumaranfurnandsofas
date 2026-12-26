'use client';

import Link, { useLinkStatus } from 'next/link';
import { createPortal } from 'react-dom';

/** A thin line across the top of the screen while the next page is fetched. Quick pages arrive before it shows. */
function OnItsWay() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<div aria-hidden="true" data-testid="on-its-way" className="on-its-way" />, document.body) : null;
}

/** A link to another page of this site. */
export function SiteLink({ children, ...link }: React.ComponentProps<typeof Link>) {
  return (
    <Link {...link}>
      {children}
      <OnItsWay />
    </Link>
  );
}
