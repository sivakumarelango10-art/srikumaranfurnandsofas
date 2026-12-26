'use client';

import { useRef } from 'react';
import { navigation } from '@/lib/navigation';
import { NavLink } from './nav-link';

// The browser's own dialog traps focus, closes on Escape and returns focus to the button.
export function MobileMenu({ logo, enquiry }: { logo: React.ReactNode; enquiry: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className="-mr-3 inline-flex min-h-12 items-center px-3 font-medium"
      >
        Menu
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        className="drawer m-0 h-dvh max-h-none w-full max-w-none bg-teal text-ivory"
      >
        <div className="flex min-h-full flex-col">
          <div className="shell flex h-20 shrink-0 items-center justify-between">
            {logo}
            <button
              type="button"
              onClick={close}
              className="-mr-3 inline-flex min-h-12 items-center px-3 font-medium"
            >
              Close
            </button>
          </div>
          <nav aria-label="Main" className="shell flex flex-1 flex-col justify-center py-8">
            <ul className="short:columns-2">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <NavLink href={href} onClick={close} className="inline-block py-2 type-option">
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="shell pb-[calc(2.5rem+env(safe-area-inset-bottom))]" onClick={close}>
            {enquiry}
          </div>
        </div>
      </dialog>
    </div>
  );
}
