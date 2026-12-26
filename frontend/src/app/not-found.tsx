import { ButtonLink } from '@/components/ui/button-link';

export default function NotFound() {
  return (
    <section className="shell pt-16 pb-32 md:pt-24">
      <h1 className="max-w-[14ch] type-heading">We could not find that page</h1>
      <p className="mt-6 mb-10 max-w-[34rem] text-lead text-stone">
        The link may be old, or the sofa may no longer be made.
      </p>
      <ButtonLink href="/sofas" tone="teal">
        Explore sofas
      </ButtonLink>
    </section>
  );
}
