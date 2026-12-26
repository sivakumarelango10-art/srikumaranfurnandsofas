'use client';

import { useEffect } from 'react';
import { business } from '@/content/business';
import './globals.css';

/** Takes the place of the whole site, header included, when that is what failed. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-IN">
      <body className="shell pt-24">
        <title>{`This page did not load | ${business.name}`}</title>
        <h1 className="max-w-[14ch] type-heading">This page did not load</h1>
        <p className="mt-6 mb-10 max-w-[34rem] text-lead text-stone">
          Try again in a moment, or call us on{' '}
          <a href={`tel:${business.phone.replaceAll(' ', '')}`} className="underline">
            {business.phone}
          </a>
          .
        </p>
        <button type="button" onClick={retry} className="button button-teal">
          Try again
        </button>
      </body>
    </html>
  );
}
