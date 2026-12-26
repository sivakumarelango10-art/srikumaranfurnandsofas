'use client';

import { useEffect } from 'react';
import { TextLink } from '@/components/ui/text-link';

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="shell pt-16 pb-32 md:pt-24">
      <h1 className="max-w-[14ch] type-heading">This page did not load</h1>
      <p className="mt-6 mb-10 max-w-[34rem] text-lead text-stone">
        Check your connection, then try again. If it keeps happening, come back in a few minutes.
      </p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <button type="button" onClick={retry} className="button button-teal">
          Try again
        </button>
        <TextLink href="/">Go to the home page</TextLink>
      </div>
    </section>
  );
}
