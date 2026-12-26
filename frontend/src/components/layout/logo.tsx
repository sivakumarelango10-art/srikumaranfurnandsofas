import Image from 'next/image';

const marks = {
  light: { src: '/brand/mark-simple-light.svg', name: 'text-teal' },
  dark: { src: '/brand/mark-dark.svg', name: 'text-ivory' },
} as const;

interface LogoProps {
  /** The background it sits on. */
  on: keyof typeof marks;
  size?: 'small' | 'large';
  foundedYear: number;
}

/** The horizontal logo. The "Since" line only appears large, where it can be read. */
export function Logo({ on, size = 'small', foundedYear }: LogoProps) {
  const large = size === 'large';
  return (
    <span className={`flex items-center ${large ? 'gap-4 sm:gap-6' : 'gap-3 sm:gap-4'} ${marks[on].name}`}>
      <Image
        src={marks[on].src}
        alt=""
        width={993}
        height={1422}
        unoptimized
        className={`w-auto ${large ? 'h-24 sm:h-32' : 'h-12 sm:h-14'}`}
      />
      <span className="flex flex-col whitespace-nowrap">
        <span
          className={`type-logo ${large ? 'text-[1.3125rem] sm:text-4xl' : 'text-lg sm:text-[1.375rem]'}`}
        >
          SRI KUMARAN
        </span>
        <span
          className={`leading-none tracking-[0.42em] ${large ? 'mt-2.5 text-[0.625rem] sm:mt-3 sm:text-sm' : 'mt-1.5 text-[0.5625rem] sm:mt-2 sm:text-[0.6875rem]'}`}
        >
          FURN AND SOFAS
        </span>
        {large && <span className={`mt-4 ${on === 'dark' ? 'text-champagne' : 'text-gold'}`}>Crafting comfort since {foundedYear}</span>}
      </span>
    </span>
  );
}
