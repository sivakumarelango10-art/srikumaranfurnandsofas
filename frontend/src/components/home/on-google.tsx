import { business } from '@/content/business';

/** Real reviews stay where people wrote them. This says what they add up to, when it was read, and links there. */
export function OnGoogle({ heading = 'What customers say' }: { heading?: string }) {
  const { rating, count, asOf } = business.googleReviews;
  return (
    <section aria-labelledby="google" className="shell section-space">
      <div className="grid items-end gap-x-8 gap-y-8 md:grid-cols-12">
        <div className="md:col-span-7">
          <h2 id="google" className="type-heading">
            {heading}
          </h2>
          <p className="mt-6 max-w-[34rem] text-lead text-stone">
            Customers have left {count} reviews on our Google page, with an average of {rating} out of 5. Read them there, in the customers’ own words.
          </p>
          <p className="mt-3 text-stone">Checked in {asOf}.</p>
        </div>
        <div className="md:col-span-5 md:justify-self-end">
          <a href={business.googleListing} target="_blank" rel="noopener noreferrer" className="button button-outline">
            Read our Google reviews
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
