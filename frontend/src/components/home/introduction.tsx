import { GoldRule } from '@/components/ui/gold-rule';
import { TextLink } from '@/components/ui/text-link';
import { services } from '@/content/business';
import { AnimatedMark } from './animated-mark';

export function Introduction({ foundedYear }: { foundedYear: number }) {
  return (
    <section className="shell section-space grid gap-12 md:grid-cols-12 md:gap-8">
      <AnimatedMark className="h-56 md:col-span-4 md:h-[26rem]" />
      <div className="md:col-span-8 lg:col-span-7">
        <GoldRule />
        <h2 className="mt-8 type-heading">We have been making sofas since {foundedYear}.</h2>
        <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {services.map(({ name, detail }) => (
            <div key={name}>
              <dt className="font-medium">{name}</dt>
              <dd className="mt-1 text-stone">{detail}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <TextLink href="/about">More about us</TextLink>
        </div>
      </div>
    </section>
  );
}
