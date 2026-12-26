'use client';

import { useMotionValueEvent, useScroll } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';

/** Slides away while reading down the page and returns as soon as the visitor heads back up. */
export function HeaderFrame({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const turn = useRef(0);
  const pathname = usePathname();
  // The design tool uses the full height of the screen, so the header scrolls off with the page there.
  const sticks = pathname !== '/visualiser';

  useMotionValueEvent(scrollY, 'change', (now) => {
    const before = scrollY.getPrevious() ?? 0;
    if (now > before === hidden || now < 120) turn.current = now; // still going the way that is already shown
    if (now < 120) setHidden(false);
    else if (Math.abs(now - turn.current) > 24) setHidden(now > turn.current);
  });

  return (
    <header
      className={`z-5 bg-ivory transition-[translate] duration-400 ease-settle focus-within:translate-y-0 ${sticks ? 'sticky top-0' : 'relative'} ${sticks && hidden ? '-translate-y-full' : ''}`}
    >
      {children}
    </header>
  );
}
