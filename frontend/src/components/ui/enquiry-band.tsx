import { EnquiryButton } from '@/components/ui/button-link';
import type { EnquiryLink } from '@/lib/enquiry';

export function EnquiryBand({ enquiry }: { enquiry: EnquiryLink }) {
  return (
    <section className="section-space bg-teal text-ivory">
      <div className="shell grid items-end gap-10 md:grid-cols-12">
        <div className="md:col-span-8">
          <h2 className="max-w-[13ch] type-heading">Tell us about your room</h2>
          <p className="mt-6 max-w-[34rem] text-lead">
            Send us the size of the space, the shape you like and a fabric, and ask what is possible.
          </p>
        </div>
        <div className="md:col-span-4 md:justify-self-end">
          <EnquiryButton link={enquiry} tone="champagne" />
        </div>
      </div>
    </section>
  );
}
