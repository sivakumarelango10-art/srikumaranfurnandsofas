import type { Testimonial } from '@/types/domain';

export function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  if (testimonials.length === 0) return null;
  return (
    <section aria-labelledby="testimonials" className="section-space bg-linen">
      <div className="shell">
        <h2 id="testimonials" className="type-heading">
          What customers told us
        </h2>
        <ul className="mt-12 grid gap-12 md:grid-cols-2">
          {testimonials.map(({ id, quote, customerDisplayName }) => (
            <li key={id}>
              <figure>
                <blockquote className="type-title">{quote}</blockquote>
                {customerDisplayName && <figcaption className="mt-4 text-stone">{customerDisplayName}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
