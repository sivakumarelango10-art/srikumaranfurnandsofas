'use client';

import Image from 'next/image';
import * as m from 'motion/react-m';
import { useState } from 'react';

const SEEN_KEY = 'sk-logo-played';

/** The logo mark. It assembles itself the first time it is seen in a visit, then stays still. */
export function AnimatedMark({ className = '' }: { className?: string }) {
  const [play, setPlay] = useState(false);

  const playOncePerVisit = () => {
    if (sessionStorage.getItem(SEEN_KEY)) return;
    sessionStorage.setItem(SEEN_KEY, '1');
    setPlay(true);
  };

  return (
    <m.div className={className} onViewportEnter={playOncePerVisit} viewport={{ once: true, amount: 0.5 }}>
      <Image
        key={String(play)}
        src={play ? '/brand/mark-animated.svg' : '/brand/mark-light.svg'}
        alt=""
        width={993}
        height={1422}
        unoptimized
        className="h-full w-auto"
      />
    </m.div>
  );
}
