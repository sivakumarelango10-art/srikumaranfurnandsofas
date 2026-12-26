import { CreationCard } from '@/components/creations/creation-card';
import { GoldRule } from '@/components/ui/gold-rule';
import { TextLink } from '@/components/ui/text-link';
import type { CustomerProject } from '@/types/domain';

/** Appears once there are photographs of finished sofas. */
export function Creations({ projects }: { projects: CustomerProject[] }) {
  if (projects.length === 0) return null;
  return (
    <section aria-labelledby="creations" className="shell section-space">
      <GoldRule />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="creations" className="max-w-[16ch] type-heading">
          Sofas we have made for people
        </h2>
        <TextLink href="/creations">See our creations</TextLink>
      </div>
      <ul className="mt-12 grid gap-x-8 gap-y-12 md:mt-16 md:grid-cols-2">
        {projects.slice(0, 2).map((project) => (
          <li key={project.id}>
            <CreationCard project={project} sizes="(min-width: 48rem) 45vw, 100vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
