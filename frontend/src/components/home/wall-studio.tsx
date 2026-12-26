'use client';

import * as m from 'motion/react-m';
import { animate, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import { useDeferredValue, useRef, useState } from 'react';
import { SofaView } from '@/components/three/sofa-view';
import { ButtonLink } from '@/components/ui/button-link';
import { Range } from '@/components/ui/range';
import { designToQuery, shapes } from '@/lib/sofa/options';
import { sofaForWall, wall } from '@/lib/sofa/wall';

/** The idea of the business in one control: say how much wall there is, and the sofa is built to fill it. */
export function WallStudio() {
  const [width, setWidth] = useState<number>(wall.start);
  // On a slow phone the slider stays quick and the sofa follows a moment later.
  const shown = useDeferredValue(width);
  const still = useReducedMotion();
  const intro = useRef<{ stop: () => void }>(null);
  const design = sofaForWall(width);
  const shape = shapes[design.shape].name;

  // Shows once what the slider does: the sofa grows from a two-seater into a corner sofa.
  const play = () => {
    if (still || intro.current) return;
    intro.current = animate(wall.min + 20, wall.start, { duration: 2.6, delay: 0.5, ease: [0.4, 0, 0.2, 1], onUpdate: (value) => setWidth(Math.round(value)) });
  };

  /** From the first touch on, the slider belongs to the visitor. */
  const takeOver = () => {
    if (intro.current) intro.current.stop();
    else intro.current = { stop: () => {} };
  };

  return (
    <section aria-labelledby="wall" className="bg-linen">
      {/* Everything fits on one screen, so the sofa is in sight while the slider moves. */}
      <div className="grid md:h-[clamp(42rem,100svh,60rem)] md:grid-rows-[auto_1fr_auto]">
        <div className="shell flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-20 md:pt-[clamp(3rem,8svh,6rem)]">
          <h2 id="wall" className="type-heading">
            How much wall do you have?
          </h2>
          <p className="max-w-[26rem] text-lead text-stone lg:max-w-[21rem] lg:pb-1">Move the marker. The sofa is redrawn to fill the space, which is how we build them too.</p>
        </div>
        <m.div className="md:min-h-0" onViewportEnter={play} viewport={{ once: true, amount: 0.6 }}>
          <SofaView
            design={sofaForWall(shown)}
            fixedSpan={4.5}
            label={`${shape} sofa in rust velvet, ${shown} centimetres wide. Drag to turn it.`}
            poster={<Image src="/images/rolled-arm-corner-sofa-corner.webp" alt="" fill sizes="100vw" className="object-contain mix-blend-multiply" />}
            className="h-[20rem] sm:h-[26rem] md:h-full"
          />
        </m.div>
        <div className="shell grid items-center gap-x-12 gap-y-6 pb-16 md:grid-cols-12 md:pb-[clamp(2rem,6svh,4rem)]">
          <div className="md:col-span-7" onPointerDown={takeOver}>
            <Range label="Your wall" value={width} min={wall.min} max={wall.max} onChange={(chosen) => {
                takeOver();
                setWidth(chosen);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:col-span-5 md:gap-x-6 md:justify-end">
            <p className="type-title">{shape}</p>
            <ButtonLink href={`/visualiser?${designToQuery(design)}`} tone="teal">
              Design this one
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
