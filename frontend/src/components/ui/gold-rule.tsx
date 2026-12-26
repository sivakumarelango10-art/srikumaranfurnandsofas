'use client';

import * as m from 'motion/react-m';

/** The fine gold line and diamond from the logo. Draws itself once when it comes into view. */
export function GoldRule({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <m.span
        className="h-px w-24 origin-left bg-linear-to-r from-transparent to-[#c08b3e] md:w-40"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '0px 0px -15% 0px' }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
      <span className="size-1.5 rotate-45 bg-[#c08b3e]" />
    </div>
  );
}
